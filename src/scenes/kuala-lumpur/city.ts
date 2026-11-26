/**
 * Kuala Lumpur city geometry (Phase 5 Steps 5.1–5.2): the village houses, trees, ground
 * and lanes, and the modern towers beyond them, as one indexed geometry with RGBA vertex
 * colours, built once per visit and per quality tier. Nothing here runs while scrolling.
 *
 * Every form is procedural and deterministic (no randomness), so each tier and each
 * visit produce the same city; tiers only add or drop secondary geometry. Vertex alpha
 * lets the village ground and the tower feet dissolve into the night instead of ending
 * at hard edges. See content/kualaLumpur.ts for the layout and references.
 *
 * Step 5.2 gives every wall, roof plane and tower face its own vertices with a surface
 * description (see `SURFACE`), which cityMaterial.ts turns into boards, openings, roof
 * courses and façade rhythm in the colour pass:
 * - `aSurface` (vec4): kind, variant, s, v. `s` runs across the face (world units from
 *   its centre; along the ridge on a roof slope) and `v` up it (0 at its foot, 1 at its
 *   top; eave to ridge on a roof). The variant is a house's weathering (0 to 1) or a
 *   tower's façade type.
 * - `aFace` (vec2): the face's half-width (so openings keep clear of its corners), and a
 *   role: which walls carry windows and the door, or a tower's bay width.
 *
 * Phase 6I.3 adds the river between the kampung and the city (water, grassy banks and,
 * from the standard tier, low embankments), coconut palms among the houses, the city's
 * paved ground and a podium under every tower, and refines the houses (deeper eaves,
 * ridge caps and front steps on every tier; veranda posts and an eave fascia from the
 * standard tier).
 *
 * Phase 8C.3C moves the houses (houses.ts: five architectural families) and the trees,
 * palms and banana clumps (vegetation.ts) into their own modules, and the builder into
 * cityBuilder.ts; the skyline, grounds, river and lanes here are unchanged. `buildCity`
 * also reports every house's and plant's extent and triangles as built.
 */
import { type BufferGeometry, CatmullRomCurve3, type Color, Vector3 } from 'three';
import { KL_CITY, type BlockSpec, type TowerSpec } from '../../content/kualaLumpur.ts';
import {
  box,
  Builder,
  CONCRETE,
  type Detail,
  frame,
  type Frame,
  G,
  type Point,
  smooth,
  SURFACE,
  type Surface,
  T,
} from './cityBuilder.ts';
import { house } from './houses.ts';
import { banana, palm, tree } from './vegetation.ts';

export { ROLE, SURFACE, type SurfaceKind } from './cityBuilder.ts';

const C = KL_CITY;

const FACADE = { curtain: 0, banded: 1, ribbed: 2 } as const;

const WATER: Surface = { kind: SURFACE.plain, variant: 8 };

/**
 * The village ground: a round patch, slightly irregular at its edge, that fades into
 * the night, so the houses stand on ground without a visible boundary.
 */
function ground(b: Builder, detail: Detail) {
  const { centre, radius } = C.village;
  const rings = Math.ceil(detail.groundSegments / 2);
  const sectors = detail.groundSegments * 2;
  const centreIndex = b.vertex([centre[0], G, centre[1]], T.ground);
  let previous: number[] = [];
  for (let ring = 1; ring <= rings; ring += 1) {
    const k = ring / rings;
    const current = Array.from({ length: sectors }, (_, j) => {
      const angle = (j / sectors) * Math.PI * 2;
      const edge = 1 + 0.14 * Math.sin(angle * 3 + 0.8) + 0.07 * Math.sin(angle * 7 + 2.1);
      return b.vertex(
        [
          centre[0] + Math.cos(angle) * radius[0] * k * edge,
          G,
          centre[1] + Math.sin(angle) * radius[1] * k * edge,
        ],
        T.ground,
        1 - smooth(0.5, 1, k),
      );
    });
    for (let j = 0; j < sectors; j += 1) {
      const next = (j + 1) % sectors;
      if (ring === 1) b.tri(centreIndex, current[j] as number, current[next] as number);
      else
        b.quad(
          previous[j] as number,
          current[j] as number,
          current[next] as number,
          previous[next] as number,
        );
    }
    previous = current;
  }
}

/**
 * The city's paved ground (Phase 6I.3): a broad patch, slightly irregular at its edge,
 * that fades into the night, so the towers stand on ground without a visible boundary.
 */
function pavement(b: Builder, detail: Detail) {
  const { centre, radius } = C.cityGround;
  const rings = Math.ceil(detail.groundSegments / 2);
  const sectors = detail.groundSegments * 2;
  const y = G - 0.003;
  const centreIndex = b.vertex([centre[0], y, centre[1]], T.pavement);
  let previous: number[] = [];
  for (let ring = 1; ring <= rings; ring += 1) {
    const k = ring / rings;
    const current = Array.from({ length: sectors }, (_, j) => {
      const angle = (j / sectors) * Math.PI * 2;
      const edge = 1 + 0.1 * Math.sin(angle * 2 + 1.7) + 0.06 * Math.sin(angle * 5 + 0.4);
      return b.vertex(
        [
          centre[0] + Math.cos(angle) * radius[0] * k * edge,
          y,
          centre[1] + Math.sin(angle) * radius[1] * k * edge,
        ],
        T.pavement,
        1 - smooth(0.45, 1, k),
      );
    });
    for (let j = 0; j < sectors; j += 1) {
      const next = (j + 1) % sectors;
      if (ring === 1) b.tri(centreIndex, current[j] as number, current[next] as number);
      else
        b.quad(
          previous[j] as number,
          current[j] as number,
          current[next] as number,
          previous[next] as number,
        );
    }
    previous = current;
  }
}

/**
 * The river (Phase 6I.3): a band of water across the ground, lighter along its centre,
 * between grassy banks that fade into the grounds on either side, so it lies in the
 * landscape rather than on it. It fades out at both ends; from the standard tier, low
 * concrete embankments line the channel.
 */
function river(b: Builder, detail: Detail) {
  const { path, width, bank } = C.river;
  const curve = new CatmullRomCurve3(
    path.map(([x, z]) => new Vector3(x, G, z)),
    false,
    'centripetal',
  );
  const samples = detail.groundSegments * 3;
  const half = width / 2;
  // Across the river, bank to bank: [offset from the centre line, colour, alpha, lift].
  // The water's edges wander a little along its course; the banks fade to nothing.
  const across: readonly (readonly [number, Color, number, number])[] = [
    [-half - bank, T.bank, 0, 0.004],
    [-half - 0.04, T.bank, 0.9, 0.004],
    [-half, T.water, 0.95, 0.002],
    [-half * 0.3, T.waterLight, 0.95, 0.002],
    [half * 0.3, T.waterLight, 0.95, 0.002],
    [half, T.water, 0.95, 0.002],
    [half + 0.04, T.bank, 0.9, 0.004],
    [half + bank, T.bank, 0, 0.004],
  ];
  const point = new Vector3();
  const tangent = new Vector3();
  const sample = (s: number) => {
    curve.getPointAt(s, point);
    curve.getTangentAt(s, tangent);
    const norm = Math.hypot(tangent.x, tangent.z) || 1;
    return {
      x: point.x,
      z: point.z,
      nx: -tangent.z / norm,
      nz: tangent.x / norm,
      fade: smooth(0, 0.16, s) * (1 - smooth(0.84, 1, s)),
      wobble: 0.9 + 0.1 * Math.sin(s * 9),
    };
  };
  let previous: number[] | null = null;
  for (let i = 0; i <= samples; i += 1) {
    const { x, z, nx, nz, fade, wobble } = sample(i / samples);
    const row = across.map(([offset, colour, alpha, lift]) => {
      const o = Math.abs(offset) <= half ? offset * wobble : offset;
      return b.vertex([x + nx * o, G + lift, z + nz * o], colour, alpha * fade, WATER);
    });
    if (previous) {
      for (let k = 0; k < across.length - 1; k += 1) {
        b.quad(
          previous[k] as number,
          row[k] as number,
          row[k + 1] as number,
          previous[k + 1] as number,
        );
      }
    }
    previous = row;
  }
  if (detail.towerDetail < 2) return;
  // Embankments: a low concrete lip along each edge of the water.
  for (const side of [-1, 1]) {
    let last: [number, number] | null = null;
    for (let i = 0; i <= samples; i += 1) {
      const { x, z, nx, nz, fade, wobble } = sample(i / samples);
      const o = side * (half * wobble + 0.01);
      const pair: [number, number] = [
        b.vertex([x + nx * o, G - 0.02, z + nz * o], T.pavement, fade, CONCRETE, 0, 0),
        b.vertex([x + nx * o, G + 0.05, z + nz * o], T.pavement, fade, CONCRETE, 0, 1),
      ];
      if (last) {
        if (side < 0) b.quad(last[0], pair[0], pair[1], last[1]);
        else b.quad(last[1], pair[1], pair[0], last[0]);
      }
      last = pair;
    }
  }
}

/** Lanes: narrow strips just above the ground, fading out at both ends. */
function lanes(b: Builder, detail: Detail) {
  const half = C.village.laneWidth / 2;
  for (const lane of C.village.lanes) {
    const curve = new CatmullRomCurve3(
      lane.map(([x, z]) => new Vector3(x, G + 0.008, z)),
      false,
      'centripetal',
    );
    const samples = detail.groundSegments * 2;
    const point = new Vector3();
    const tangent = new Vector3();
    let previous: [number, number] | null = null;
    for (let i = 0; i <= samples; i += 1) {
      const s = i / samples;
      curve.getPointAt(s, point);
      curve.getTangentAt(s, tangent);
      const nx = -tangent.z;
      const nz = tangent.x;
      const norm = Math.hypot(nx, nz) || 1;
      const alpha = smooth(0, 0.2, s) * (1 - smooth(0.8, 1, s));
      const pair: [number, number] = [
        b.vertex(
          [point.x + (nx / norm) * half, point.y, point.z + (nz / norm) * half],
          T.lane,
          alpha,
        ),
        b.vertex(
          [point.x - (nx / norm) * half, point.y, point.z - (nz / norm) * half],
          T.lane,
          alpha,
        ),
      ];
      if (previous) b.quad(previous[0], pair[0], pair[1], previous[1]);
      previous = pair;
    }
  }
}

/** A building plan: corners around its centre in its local frame (u across, w along). */
type Plan = readonly (readonly [number, number])[];

const rectangle = (hu: number, hw: number): Plan => [
  [-hu, -hw],
  [hu, -hw],
  [hu, hw],
  [-hu, hw],
];

/** A rectangle with its corners cut (by `cut` of its smaller half-size). */
const chamfered = (hu: number, hw: number, cut: number): Plan => {
  const c = Math.min(hu, hw) * cut;
  return [
    [-hu + c, -hw],
    [hu - c, -hw],
    [hu, -hw + c],
    [hu, hw - c],
    [hu - c, hw],
    [-hu + c, hw],
    [-hu, hw - c],
    [-hu, -hw + c],
  ];
};

/** A regular polygon (a faceted round plan), with a flat face to the front. */
const polygon = (r: number, sides: number): Plan =>
  Array.from({ length: sides }, (_, i) => {
    const a = ((i + 0.5) / sides) * Math.PI * 2;
    return [Math.cos(a) * r, Math.sin(a) * r] as const;
  });

/** A rectangle recessed at the middle of its long (±w) faces, by `depth` over `half`. */
const recessed = (hu: number, hw: number, depth: number, half: number): Plan => [
  [-hu, -hw],
  [-half, -hw],
  [-half, -hw + depth],
  [half, -hw + depth],
  [half, -hw],
  [hu, -hw],
  [hu, hw],
  [half, hw],
  [half, hw - depth],
  [-half, hw - depth],
  [-half, hw],
  [-hu, hw],
];

/** Height over which tower glass brightens from its foot tone to its upper tone. */
const TOWER_TONE_HEIGHT = 5;
/** Opacity at a tower's foot, so it rises out of the night yet stands on its ground. */
const FOOT_ALPHA = C.towerFootAlpha;

// Glass brightens with height in absolute terms (the same at the same height on every
// tower), so even the lower floors seen from the chapter's high viewpoint read as glass.
const glassTone = (y: number) =>
  T.towerFoot.clone().lerp(T.towerTop, Math.pow(Math.min(1, y / TOWER_TONE_HEIGHT), 0.8));
const footFade = (y: number) => FOOT_ALPHA + (1 - FOOT_ALPHA) * smooth(0, 1.2, y);

/**
 * One shaft of a building, from height y0 to y1, its plan scaled from s0 at its foot to
 * s1 at its top (a taper when they differ), with a fan over its top: a setback ledge or
 * roof. `lift` raises points of the top ring (a sloping or sheared top).
 */
function shaft(
  b: Builder,
  at: Frame,
  outline: Plan,
  [y0, y1]: readonly [number, number],
  [s0, s1]: readonly [number, number],
  surface: Surface,
  bay: number,
  {
    top = CONCRETE,
    lift = () => 0,
    tone = glassTone,
  }: { top?: Surface; lift?: (u: number) => number; tone?: (y: number) => Color } = {},
) {
  const n = outline.length;
  const bottom = outline.map(([u, w]) => at(u * s0, y0, w * s0));
  const upper = outline.map(([u, w]) => at(u * s1, y1 + lift(u * s1), w * s1));
  const shade: readonly [Color, Color] = [tone(y0), tone(y1)];
  const fade: readonly [number, number] = [footFade(y0), footFade(y1)];
  for (let j = 0; j < n; j += 1) {
    const next = (j + 1) % n;
    b.face(
      [bottom[j] as Point, bottom[next] as Point, upper[next] as Point, upper[j] as Point],
      shade,
      fade,
      surface,
      bay,
    );
  }
  const ledge = upper.map((p) => b.vertex(p, shade[1], fade[1], top, 0, 1));
  for (let j = 1; j < n - 1; j += 1)
    b.tri(ledge[0] as number, ledge[j] as number, ledge[j + 1] as number);
}

/** A thin concrete band around a plan at height y (a setback's slab edge). */
function band(b: Builder, at: Frame, outline: Plan, y: number, scale: number, colour: Color) {
  shaft(b, at, outline, [y - 0.035, y + 0.012], [scale * 1.05, scale * 1.05], CONCRETE, 0, {
    tone: () => colour,
  });
}

/** A slender mast: a square spike from y0 to y1, `r` wide at its foot. */
function mast(b: Builder, at: Frame, y0: number, y1: number, r: number) {
  const foot = rectangle(r, r).map(([u, w]) => at(u, y0, w));
  const tip = at(0, y1, 0);
  for (let j = 0; j < 4; j += 1) {
    b.tri(
      b.vertex(foot[j] as Point, T.crown, 1, CONCRETE, 0, 0),
      b.vertex(foot[(j + 1) % 4] as Point, T.crown, 1, CONCRETE, 0, 0),
      b.vertex(tip, T.crown, 1, CONCRETE, 0, 1),
    );
  }
}

/** A podium: a low, wider base that grounds a tower in the street (every tier). */
function podium(b: Builder, at: Frame, hu: number, hw: number, height = 0.26) {
  box(
    b,
    at,
    [-hu, hu],
    [0, height],
    [-hw, hw],
    T.towerFoot,
    Math.min(1, FOOT_ALPHA + 0.15),
    CONCRETE,
  );
}

/**
 * The principal pair (L1): a faceted round plan (twelve faces, eight on Low) that steps
 * in through tiers, each setback edged by a slab band, and tapers to a slender crown and
 * mast. The two towers share the language but not the design: variant 0 rises in four
 * tiers to a tapered cone; variant 1 rises in three to a glazed lantern under a shallow
 * cap. Deliberately generic: no star-shaped plan, no skybridge, no pinnacle rings.
 */
function pairTower(b: Builder, spec: TowerSpec, detail: Detail, glass: Surface) {
  const at = frame(spec.x, spec.z, spec.facing);
  const outline = polygon(spec.width / 2, detail.towerDetail >= 2 ? 12 : 8);
  const H = spec.height;
  const tiers: readonly (readonly [number, number, number, number])[] =
    spec.variant === 1
      ? [
          [0, 0.6, 1, 1],
          [0.6, 0.76, 0.88, 0.88],
          [0.76, 0.9, 0.76, 0.68],
        ]
      : [
          [0, 0.56, 1, 1],
          [0.56, 0.7, 0.9, 0.9],
          [0.7, 0.82, 0.8, 0.8],
          [0.82, 0.92, 0.7, 0.6],
        ];
  podium(b, at, spec.width * 0.62, spec.depth * 0.62, 0.22);
  for (const [a, c, s0, s1] of tiers)
    shaft(b, at, outline, [a * H, c * H], [s0, s1], glass, spec.bay);
  if (detail.towerDetail >= 2) {
    for (const [, c, , s1] of tiers.slice(0, -1)) band(b, at, outline, c * H, s1, T.crown);
  }
  const top = (tiers.at(-1) as readonly number[])[1] as number;
  const last = (tiers.at(-1) as readonly number[])[3] as number;
  const crownTone = () => T.crown;
  if (spec.variant === 1) {
    // A glazed lantern, a shallow cap and a short mast.
    shaft(b, at, outline, [top * H, H], [last * 0.8, last * 0.8], glass, spec.bay * 0.7, {
      tone: crownTone,
    });
    shaft(b, at, outline, [H, H + 0.12], [last * 0.86, last * 0.3], CONCRETE, 0, {
      tone: crownTone,
    });
    mast(b, at, H + 0.12, H + 1.02, 0.03);
  } else {
    // A tapered crown cone and a slender mast.
    shaft(b, at, outline, [top * H, H + 0.3], [last, last * 0.22], CONCRETE, 0, {
      tone: crownTone,
    });
    mast(b, at, H + 0.3, H + 1.1, 0.035);
  }
}

/** A stepped tower: chamfered shafts stepping in, and a glazed lantern between fins. */
function steppedTower(b: Builder, spec: TowerSpec, detail: Detail, glass: Surface) {
  const at = frame(spec.x, spec.z, spec.facing);
  const hu = spec.width / 2;
  const hw = spec.depth / 2;
  const outline = detail.towerDetail >= 2 ? chamfered(hu, hw, 0.36) : rectangle(hu, hw);
  const H = spec.height;
  const stops = [0, ...spec.setbacks.map(([share]) => share * H), H];
  const scales = [1, ...spec.setbacks.map(([, scale]) => scale)];
  podium(b, at, spec.width * 0.62, spec.depth * 0.62);
  scales.forEach((scale, s) =>
    shaft(
      b,
      at,
      outline,
      [stops[s] as number, stops[s + 1] as number],
      [scale, scale],
      glass,
      spec.bay,
    ),
  );
  if (detail.towerDetail >= 2) {
    stops.slice(1, -1).forEach((y, s) => band(b, at, outline, y, scales[s + 1] as number, T.crown));
  }
  const k = scales.at(-1) as number;
  // The lantern: a recessed glazed storey under a flat concrete cap.
  shaft(
    b,
    at,
    rectangle(hu * k * 0.55, hw * k * 0.55),
    [H, H + 0.26],
    [1, 1],
    glass,
    spec.bay * 0.7,
    {
      tone: () => T.crown,
    },
  );
  if (detail.towerDetail < 3) return;
  for (const [su, sw] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const) {
    const u = su * hu * k * 0.78;
    const w = sw * hw * k * 0.78;
    box(
      b,
      at,
      [u - 0.03, u + 0.03],
      [H - 0.1, H + 0.46],
      [w - 0.03, w + 0.03],
      T.crown,
      1,
      CONCRETE,
    );
  }
}

/** A tapered tower: a chamfered shaft narrowing as it rises, with a frame or a slope. */
function taperedTower(b: Builder, spec: TowerSpec, detail: Detail, glass: Surface) {
  const at = frame(spec.x, spec.z, spec.facing);
  const hu = spec.width / 2;
  const hw = spec.depth / 2;
  const outline = detail.towerDetail >= 2 ? chamfered(hu, hw, 0.5) : rectangle(hu, hw);
  const H = spec.height;
  const k = 0.84;
  podium(b, at, spec.width * 0.62, spec.depth * 0.62);
  if (spec.variant === 1) {
    // A sloping cap: the top ring rises towards one side.
    shaft(b, at, outline, [0, H * 0.9], [1, k * 1.02], glass, spec.bay);
    shaft(b, at, outline, [H * 0.9, H], [k * 1.02, k], glass, spec.bay, {
      lift: (u) => (u / (hu * k) + 1) * hu * 0.42,
    });
    return;
  }
  shaft(b, at, outline, [0, H], [1, k], glass, spec.bay);
  if (detail.towerDetail < 2) return;
  // An open crown frame: four corner posts carrying a ring beam.
  const fu = hu * k * 0.8;
  const fw = hw * k * 0.8;
  for (const [su, sw] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const) {
    box(
      b,
      at,
      [su * fu - 0.025, su * fu + 0.025],
      [H, H + 0.34],
      [sw * fw - 0.025, sw * fw + 0.025],
      T.crown,
      1,
      CONCRETE,
    );
  }
  if (detail.towerDetail < 3) return;
  for (const side of [-1, 1] as const) {
    box(
      b,
      at,
      [-fu - 0.025, fu + 0.025],
      [H + 0.3, H + 0.36],
      [side * fw - 0.025, side * fw + 0.025],
      T.crown,
      1,
      CONCRETE,
    );
    box(
      b,
      at,
      [side * fu - 0.025, side * fu + 0.025],
      [H + 0.3, H + 0.36],
      [-fw, fw],
      T.crown,
      1,
      CONCRETE,
    );
  }
}

/** A slender glass tower: recessed long faces, a sheared top and a blade fin. */
function glassTower(b: Builder, spec: TowerSpec, detail: Detail, glass: Surface) {
  const at = frame(spec.x, spec.z, spec.facing);
  const hu = spec.width / 2;
  const hw = spec.depth / 2;
  const outline =
    detail.towerDetail >= 2 ? recessed(hu, hw, hw * 0.16, hu * 0.24) : rectangle(hu, hw);
  const H = spec.height;
  const shear = spec.width * 0.55;
  podium(b, at, spec.width * 0.62, spec.depth * 0.62);
  shaft(b, at, outline, [0, H - shear], [1, 1], glass, spec.bay);
  shaft(b, at, outline, [H - shear, H - shear], [1, 1], glass, spec.bay, {
    lift: (u) => ((u / hu + 1) / 2) * shear,
  });
  if (detail.towerDetail < 2) return;
  // A blade fin rising past the sheared top on its high side.
  box(b, at, [hu - 0.01, hu + 0.04], [H * 0.3, H + 0.3], [-0.045, 0.045], T.crown, 1, CONCRETE);
}

/** A residential slab: balconies on its long faces and plant on its roof. */
function residentialTower(b: Builder, spec: TowerSpec, detail: Detail, glass: Surface) {
  const at = frame(spec.x, spec.z, spec.facing);
  const hu = spec.width / 2;
  const hw = spec.depth / 2;
  const H = spec.height;
  podium(b, at, spec.width * 0.6, spec.depth * 0.66, 0.3);
  shaft(b, at, rectangle(hu, hw), [0.3, H], [1, 1], glass, spec.bay);
  // Balcony slabs every second floor (High) or fourth (Standard) along the long faces,
  // one strip per floor and face (a silhouette in the oblique views), never on Low.
  if (detail.towerDetail >= 2) {
    const step = C.surface.floor * (detail.towerDetail >= 3 ? 2 : 4);
    for (let y = 0.3 + step; y < H - 0.15; y += step) {
      for (const side of [-1, 1] as const) {
        const w = side * hw;
        box(
          b,
          at,
          [-hu + 0.05, hu - 0.05],
          [y - 0.022, y],
          side < 0 ? [w - 0.06, w] : [w, w + 0.06],
          T.crown,
          1,
          CONCRETE,
        );
      }
    }
    // Plant room and a water tank on the roof.
    box(b, at, [-hu * 0.45, hu * 0.1], [H, H + 0.16], [-hw * 0.4, hw * 0.4], T.crown, 1, CONCRETE);
    shaft(
      b,
      (u, y, w) => at(u + hu * 0.5, y, w),
      polygon(0.07, 6),
      [H, H + 0.14],
      [1, 1],
      CONCRETE,
      0,
      {
        tone: () => T.crown,
      },
    );
  }
}

/** A mid-rise block or a distant mass: one shaft, an optional setback, and roof plant. */
function block(b: Builder, spec: BlockSpec, detail: Detail, distant: boolean) {
  const at = frame(spec.x, spec.z, spec.facing);
  const glass: Surface = { kind: SURFACE.glass, variant: FACADE[spec.facade] };
  const outline = rectangle(spec.width / 2, spec.depth / 2);
  const H = spec.height;
  const [share, scale] = spec.setback ?? [1, 1];
  shaft(b, at, outline, [0, H * share], [1, 1], glass, spec.bay);
  if (share < 1) shaft(b, at, outline, [H * share, H], [scale, scale], glass, spec.bay);
  if (distant || detail.towerDetail < 2) return;
  box(
    b,
    at,
    [-spec.width * 0.18, spec.width * 0.12],
    [H, H + 0.1],
    [-spec.depth * 0.2, spec.depth * 0.2],
    T.crown,
    1,
    CONCRETE,
  );
}

const TOWER_BUILDERS = {
  pair: pairTower,
  stepped: steppedTower,
  tapered: taperedTower,
  glass: glassTower,
  residential: residentialTower,
} as const;

/** The extent of one skyline building as built: its plan radius and top, world units. */
export interface SkylineBounds {
  kind: 'tower' | 'midrise' | 'distant';
  family: TowerSpec['family'] | 'block';
  x: number;
  z: number;
  /** Largest horizontal distance of any of its vertices from (x, z). */
  radius: number;
  /** Highest point above the ground. */
  height: number;
}

/** Records what one building added to the builder, as built. */
function measure(
  b: Builder,
  from: number,
  kind: SkylineBounds['kind'],
  family: SkylineBounds['family'],
  { x, z }: { x: number; z: number },
): SkylineBounds {
  let radius = 0;
  let height = 0;
  for (let i = from; i < b.positions.length; i += 3) {
    const px = b.positions[i] as number;
    const py = b.positions[i + 1] as number;
    const pz = b.positions[i + 2] as number;
    radius = Math.max(radius, Math.hypot(px - x, pz - z));
    height = Math.max(height, py - G);
  }
  return { kind, family, x, z, radius, height };
}

/**
 * The skyline (Phase 8C.3B): the towers in their families, the mid-rise fringe on the far
 * riverbank and the distant masses, all in the merged geometry and the same materials.
 */
function skyline(b: Builder, detail: Detail): SkylineBounds[] {
  const bounds: SkylineBounds[] = [];
  for (const spec of C.towers) {
    const from = b.positions.length;
    const glass: Surface = { kind: SURFACE.glass, variant: FACADE[spec.facade] };
    TOWER_BUILDERS[spec.family](b, spec, detail, glass);
    bounds.push(measure(b, from, 'tower', spec.family, spec));
  }
  for (const [kind, list] of [
    ['midrise', C.midrise],
    ['distant', C.distant],
  ] as const) {
    for (const spec of list) {
      const from = b.positions.length;
      block(b, spec, detail, kind === 'distant');
      bounds.push(measure(b, from, kind, 'block', spec));
    }
  }
  return bounds;
}

export interface CityParts {
  houses: number;
  trees: number;
  towers: number;
  lanes: number;
  palms: number;
  bananas: number;
}

/**
 * One house or plant as built (Phase 8C.3C): its family (a house's archetype or a tree's
 * form), its plan radius and top around its position, and its triangles in the index
 * (`from` to `to`, index positions), so its clearances can be measured on the real faces.
 */
export interface VillagePart {
  kind: 'house' | 'tree' | 'palm' | 'banana';
  index: number;
  family: string | null;
  x: number;
  z: number;
  radius: number;
  height: number;
  from: number;
  to: number;
}

/** Builds the merged city geometry for one tier, with the skyline's measured extents. */
export function buildCity(detail: Detail): {
  geometry: BufferGeometry;
  parts: CityParts;
  skyline: SkylineBounds[];
  village: VillagePart[];
  /** Index ranges of the skyline's triangles (towers, mid-rise and distant layers). */
  ranges: { skyline: readonly [number, number] };
} {
  const builder = new Builder();
  pavement(builder, detail);
  ground(builder, detail);
  river(builder, detail);
  lanes(builder, detail);
  const village: VillagePart[] = [];
  const track = (
    kind: VillagePart['kind'],
    index: number,
    family: string | null,
    spec: { x: number; z: number },
    build: () => void,
  ) => {
    const from = builder.indices.length;
    const first = builder.positions.length;
    build();
    const { radius, height } = measure(builder, first, 'tower', 'block', spec);
    village.push({
      kind,
      index,
      family,
      x: spec.x,
      z: spec.z,
      radius,
      height,
      from,
      to: builder.indices.length,
    });
  };
  C.houses.forEach((spec, i) =>
    track('house', i, spec.archetype, spec, () => house(builder, spec, detail)),
  );
  C.trees.forEach((spec, i) =>
    track('tree', i, spec.form, spec, () => tree(builder, spec, detail)),
  );
  C.palms.forEach((spec, i) => track('palm', i, null, spec, () => palm(builder, spec, detail)));
  C.bananas.forEach((spec, i) =>
    track('banana', i, null, spec, () => banana(builder, spec, detail)),
  );
  const skylineFrom = builder.indices.length;
  const bounds = skyline(builder, detail);
  return {
    geometry: builder.geometry(),
    parts: {
      houses: C.houses.length,
      trees: C.trees.length,
      towers: C.towers.length,
      lanes: C.village.lanes.length,
      palms: C.palms.length,
      bananas: C.bananas.length,
    },
    skyline: bounds,
    village,
    ranges: { skyline: [skylineFrom, builder.indices.length] },
  };
}
