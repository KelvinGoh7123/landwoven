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
 */
import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Vector3 } from 'three';
import {
  KL_CITY,
  type HouseSpec,
  type PalmSpec,
  type TowerSpec,
  type TreeSpec,
} from '../../content/kualaLumpur.ts';
import type { ToneMix } from '../../content/perak.ts';
import type { QualitySettings } from '../../engine/quality.ts';
import { colors } from '../../styles/tokens.ts';

type Detail = Omit<QualitySettings['kualaLumpur'], 'surfaceDetail'>;
type Point = readonly [number, number, number];

const C = KL_CITY;
const G = C.groundY;

const tone = ({ base, toward, amount }: ToneMix) =>
  new Color(colors[base]).lerp(new Color(colors[toward]), amount);

const T = {
  timber: tone(C.tones.timber),
  posts: tone(C.tones.posts),
  roof: tone(C.tones.roof),
  sheet: tone(C.tones.sheet),
  plaster: tone(C.tones.plaster),
  ground: tone(C.tones.ground),
  lane: tone(C.tones.lane),
  trees: tone(C.tones.trees),
  towerFoot: tone(C.tones.towerFoot),
  towerTop: tone(C.tones.towerTop),
  crown: tone(C.tones.crown),
  pavement: tone(C.tones.pavement),
  water: tone(C.tones.water),
  waterLight: tone(C.tones.waterLight),
  bank: tone(C.tones.bank),
  palmTrunk: tone(C.tones.palmTrunk),
  palmFrond: tone(C.tones.palmFrond),
};

/** Surface kinds, the first component of `aSurface` (see cityMaterial.ts). */
export const SURFACE = {
  plain: 0,
  boardsHorizontal: 1,
  boardsVertical: 2,
  plaster: 3,
  tile: 4,
  sheet: 5,
  timber: 6,
  rail: 7,
  glass: 8,
  concrete: 9,
} as const;
export type SurfaceKind = (typeof SURFACE)[keyof typeof SURFACE];

/** Wall roles, the second component of `aFace` on house walls. */
export const ROLE = { none: 0, windows: 1, door: 2, footing: 3 } as const;

const FACADE = { curtain: 0, banded: 1, ribbed: 2 } as const;

interface Surface {
  kind: SurfaceKind;
  variant?: number;
  /** Role for each side face, in order (the third is the front, towards +w). */
  roles?: readonly [number, number, number, number];
}

const PLAIN: Surface = { kind: SURFACE.plain };

const smooth = (edge0: number, edge1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Collects vertices (position, RGBA colour, surface) and triangles for one geometry. */
class Builder {
  positions: number[] = [];
  colours: number[] = [];
  surfaces: number[] = [];
  faces: number[] = [];
  indices: number[] = [];

  vertex(
    [x, y, z]: Point,
    colour: Color,
    alpha = 1,
    surface: Surface = PLAIN,
    s = 0,
    v = 0,
    span = 0,
    role = 0,
  ) {
    this.positions.push(x, y, z);
    this.colours.push(colour.r, colour.g, colour.b, alpha);
    this.surfaces.push(surface.kind, surface.variant ?? 0, s, v);
    this.faces.push(span, role);
    return this.positions.length / 3 - 1;
  }

  tri(a: number, b: number, c: number) {
    this.indices.push(a, b, c);
  }

  quad(a: number, b: number, c: number, d: number) {
    this.indices.push(a, b, c, a, c, d);
  }

  /**
   * One upright face with its own vertices, from its bottom edge (b0 → b1) to its top
   * edge (t0 above b0, t1 above b1): `s` runs across it from its centre, `v` up it.
   */
  face(
    [b0, b1, t1, t0]: readonly [Point, Point, Point, Point],
    [bottom, top]: readonly [Color, Color],
    [bottomAlpha, topAlpha]: readonly [number, number],
    surface: Surface,
    role = 0,
  ) {
    const half = distance(b0, b1) / 2;
    this.quad(
      this.vertex(b0, bottom, bottomAlpha, surface, -half, 0, half, role),
      this.vertex(b1, bottom, bottomAlpha, surface, half, 0, half, role),
      this.vertex(t1, top, topAlpha, surface, half, 1, half, role),
      this.vertex(t0, top, topAlpha, surface, -half, 1, half, role),
    );
  }

  /**
   * A closed six-sided solid from eight corners (bottom ring then top ring, in order
   * around), without its underside, which is never seen. Each face has its own vertices.
   */
  solid(corners: readonly Point[], colour: Color, alpha = 1, surface: Surface = PLAIN) {
    const [b0, b1, b2, b3, t0, t1, t2, t3] = corners as [
      Point,
      Point,
      Point,
      Point,
      Point,
      Point,
      Point,
      Point,
    ];
    const ring: readonly [Point, Point, Point, Point][] = [
      [b0, b1, t1, t0],
      [b1, b2, t2, t1],
      [b2, b3, t3, t2],
      [b3, b0, t0, t3],
    ];
    ring.forEach((corners4, index) =>
      this.face(corners4, [colour, colour], [alpha, alpha], surface, surface.roles?.[index] ?? 0),
    );
    const top = [t0, t1, t2, t3].map((p) => this.vertex(p, colour, alpha, surface, 0, 1));
    this.quad(top[0] as number, top[1] as number, top[2] as number, top[3] as number);
  }

  geometry() {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.colours, 4));
    geometry.setAttribute('aSurface', new Float32BufferAttribute(this.surfaces, 4));
    geometry.setAttribute('aFace', new Float32BufferAttribute(this.faces, 2));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
  }
}

/** Maps local coordinates (u across, y up, w along) of a building into the world. */
function frame(x: number, z: number, facing: number) {
  const cos = Math.cos(facing);
  const sin = Math.sin(facing);
  return (u: number, y: number, w: number): Point => [
    x + u * cos + w * sin,
    G + y,
    z - u * sin + w * cos,
  ];
}

type Frame = ReturnType<typeof frame>;

/** An axis-aligned box in a building's local frame. */
function box(
  b: Builder,
  at: Frame,
  [u0, u1]: readonly [number, number],
  [y0, y1]: readonly [number, number],
  [w0, w1]: readonly [number, number],
  colour: Color,
  alpha = 1,
  surface: Surface = PLAIN,
) {
  b.solid(
    [
      at(u0, y0, w0),
      at(u1, y0, w0),
      at(u1, y0, w1),
      at(u0, y0, w1),
      at(u0, y1, w0),
      at(u1, y1, w0),
      at(u1, y1, w1),
      at(u0, y1, w1),
    ],
    colour,
    alpha,
    surface,
  );
}

/**
 * A pitched roof over a rectangle (half-widths `hu` across and `hw` along the ridge),
 * from the eaves at `eave` to the ridge at `ridge`. A long gable roof keeps its ridge to
 * the ends and shows timber gable panels; a hipped (limas) roof slopes on all four sides.
 * Each roof plane has its own vertices: `s` runs along the eave, `v` from eave to ridge.
 */
function roof(
  b: Builder,
  at: Frame,
  spec: HouseSpec,
  form: 'long' | 'limas',
  hu: number,
  hw: number,
  eave: number,
  ridge: number,
  w0 = 0,
) {
  const ridgeHalf = form === 'long' ? hw : Math.max(0.04, hw - hu * 0.85);
  const surface: Surface = {
    kind: spec.roofing === 'sheet' ? SURFACE.sheet : SURFACE.tile,
    variant: spec.weathering,
  };
  const colour = spec.roofing === 'sheet' ? T.sheet : T.roof;
  const V = (u: number, y: number, w: number, s: number, v: number, span: number) =>
    b.vertex(at(u, y, w0 + w), colour, 1, surface, s, v, span);
  // The two long slopes (towards -u and +u): `s` along the ridge.
  for (const side of [-1, 1]) {
    const e0 = V(side * hu, eave, -hw, -hw, 0, hw);
    const e1 = V(side * hu, eave, hw, hw, 0, hw);
    const r1 = V(0, ridge, ridgeHalf, ridgeHalf, 1, hw);
    const r0 = V(0, ridge, -ridgeHalf, -ridgeHalf, 1, hw);
    if (side < 0) b.quad(e0, r0, r1, e1);
    else b.quad(e1, r1, r0, e0);
  }
  if (form === 'limas') {
    // Hipped ends: `s` across the end.
    for (const end of [-1, 1]) {
      b.tri(
        V(-hu, eave, end * hw, -hu, 0, hu),
        V(hu, eave, end * hw, hu, 0, hu),
        V(0, ridge, end * ridgeHalf, 0, 1, hu),
      );
    }
  } else {
    // Timber gable panels at both ends, just inside the roof edge (boards, no openings).
    const boards: Surface = {
      kind: spec.cladding === 'vertical' ? SURFACE.boardsVertical : SURFACE.boardsHorizontal,
      variant: spec.weathering,
    };
    for (const end of [-1, 1]) {
      const w = w0 + end * (hw - 0.015);
      const u = hu * 0.92;
      b.tri(
        b.vertex(at(-u, eave, w), T.timber, 1, boards, -u, 0, u),
        b.vertex(at(u, eave, w), T.timber, 1, boards, u, 0, u),
        b.vertex(at(0, ridge - 0.02, w), T.timber, 1, boards, 0, 0, u),
      );
    }
  }
  return ridgeHalf;
}

const POST = 0.026;
const POSTS: Surface = {
  kind: SURFACE.timber,
  roles: [ROLE.footing, ROLE.footing, ROLE.footing, ROLE.footing],
};
const TIMBER: Surface = { kind: SURFACE.timber };
// Environmental motion markers (environmentalMotion.ts) on plain surfaces; the fragment
// shader ignores a plain variant, so they draw exactly as before.
const TURN = Math.PI * 2;
const FROND: Surface = { kind: SURFACE.plain, variant: 7 };
const WATER: Surface = { kind: SURFACE.plain, variant: 8 };
const CONCRETE: Surface = { kind: SURFACE.concrete };

/** Posts under a raised floor, on a grid of `columns` across by `rows` along. */
function posts(
  b: Builder,
  at: Frame,
  hu: number,
  [w0, w1]: readonly [number, number],
  top: number,
  columns: number,
  rows: number,
) {
  for (let i = 0; i < columns; i += 1) {
    const u = columns === 1 ? 0 : -hu + (2 * hu * i) / (columns - 1);
    for (let j = 0; j < rows; j += 1) {
      const w = rows === 1 ? (w0 + w1) / 2 : w0 + ((w1 - w0) * j) / (rows - 1);
      box(b, at, [u - POST, u + POST], [0, top], [w - POST, w + POST], T.posts, 1, POSTS);
    }
  }
}

/**
 * A Malay house: posts or an enclosed ground floor, timber walls, a steep roof with
 * overhanging eaves and, on some, a lower front veranda under its own smaller roof.
 */
function house(b: Builder, spec: HouseSpec, detail: Detail) {
  const at = frame(spec.x, spec.z, spec.facing);
  const hu = spec.width / 2;
  const hw = spec.length / 2;
  const floor = spec.raise;
  const eave = floor + spec.wall;
  const overhang = C.eaves;
  const level = detail.houseDetail;
  const { windows, door } = ROLE;

  // Ground floor: open posts (more of them on higher tiers), or enclosed and plastered,
  // with its own windows and the front door.
  if (spec.ground === 'posts') {
    const inset = hu - POST;
    const [columns, rows] = level === 1 ? [2, 2] : level === 2 ? [2, 3] : [3, 3];
    posts(b, at, inset, [-hw + POST, hw - POST], floor, columns, rows);
  } else {
    box(b, at, [-hu, hu], [0, floor], [-hw, hw], T.plaster, 1, {
      kind: SURFACE.plaster,
      variant: spec.weathering,
      roles: [windows, windows, door, windows],
    });
  }

  // Main floor: timber walls under the roof, with windows; a raised house's front wall
  // has its door (up the steps or from the veranda).
  box(b, at, [-hu, hu], [floor, eave], [-hw, hw], T.timber, 1, {
    kind: spec.cladding === 'vertical' ? SURFACE.boardsVertical : SURFACE.boardsHorizontal,
    variant: spec.weathering,
    roles: [windows, windows, spec.ground === 'posts' ? door : windows, windows],
  });
  const ridgeHalf = roof(
    b,
    at,
    spec,
    spec.roof,
    hu + overhang,
    hw + overhang,
    eave,
    eave + spec.roofHeight,
  );
  {
    // Ridge cap along the top of the roof.
    const y = eave + spec.roofHeight;
    box(
      b,
      at,
      [-0.018, 0.018],
      [y - 0.012, y + 0.02],
      [-ridgeHalf - 0.01, ridgeHalf + 0.01],
      T.posts,
      1,
      TIMBER,
    );
  }
  if (level >= 2) {
    // A fascia board along the long eaves.
    for (const side of [-1, 1]) {
      const u = side * (hu + overhang);
      box(
        b,
        at,
        [u - 0.012, u + 0.012],
        [eave - 0.03, eave],
        [-hw - overhang, hw + overhang],
        T.posts,
        1,
        TIMBER,
      );
    }
  }

  // Front veranda (serambi): a slightly lower floor under its own, lower roof.
  const front = hw;
  if (spec.veranda) {
    const depth = Math.min(0.34, spec.length * 0.38);
    const vu = hu * 0.82;
    const vFloor = Math.max(0.06, floor - 0.05);
    const vEave = vFloor + spec.wall * 0.78;
    const vRidge = vEave + spec.roofHeight * 0.55;
    box(b, at, [-vu, vu], [vFloor - 0.03, vFloor], [front, front + depth], T.timber, 1, TIMBER);
    if (spec.ground === 'posts') {
      posts(b, at, vu - POST, [front + depth - POST, front + depth - POST], vFloor - 0.03, 2, 1);
    }
    if (level >= 2) {
      // Slim posts carrying the veranda roof at its front corners.
      for (const u of [-vu + 0.02, vu - 0.02]) {
        box(
          b,
          at,
          [u - 0.012, u + 0.012],
          [vFloor, vEave],
          [front + depth - 0.03, front + depth - 0.006],
          T.posts,
          1,
          TIMBER,
        );
      }
    }
    roof(
      b,
      at,
      spec,
      'long',
      vu + 0.05,
      (depth + 0.1) / 2,
      vEave,
      vRidge,
      front + depth / 2 + 0.02,
    );
    if (level >= 2) {
      // Low balustrade around the open sides of the veranda.
      const rail: readonly [number, number] = [vFloor, vFloor + 0.08];
      const RAIL: Surface = { kind: SURFACE.rail };
      box(b, at, [-vu, vu], rail, [front + depth - 0.02, front + depth], T.timber, 1, RAIL);
      box(b, at, [-vu, -vu + 0.02], rail, [front, front + depth], T.timber, 1, RAIL);
      box(b, at, [vu - 0.02, vu], rail, [front, front + depth], T.timber, 1, RAIL);
    }
  }

  // Front steps up to the raised floor (every tier since Phase 6I.3).
  if (spec.ground === 'posts') {
    const start = spec.veranda ? front + Math.min(0.34, spec.length * 0.38) : front;
    const top = spec.veranda ? Math.max(0.06, floor - 0.05) - 0.03 : floor;
    const run = 0.22;
    b.solid(
      [
        at(-0.07, 0, start + run),
        at(0.07, 0, start + run),
        at(0.07, top - 0.02, start),
        at(-0.07, top - 0.02, start),
        at(-0.07, 0.03, start + run),
        at(0.07, 0.03, start + run),
        at(0.07, top, start),
        at(-0.07, top, start),
      ],
      T.posts,
      1,
      TIMBER,
    );
  }
}

/** A village tree: a faceted canopy, wider below and closing to a rounded top. */
function tree(b: Builder, spec: TreeSpec, detail: Detail) {
  const sides = detail.treeSides;
  const base = b.vertex([spec.x, G + spec.height * 0.12, spec.z], T.trees);
  const top = b.vertex([spec.x, G + spec.height, spec.z], T.trees);
  const rings = [
    { y: 0.42, r: 1 },
    { y: 0.74, r: 0.72 },
  ].map(({ y, r }, ring) =>
    Array.from({ length: sides }, (_, j) => {
      const angle = (j / sides) * Math.PI * 2 + ring * (Math.PI / sides);
      const lump = 1 + 0.12 * Math.sin(angle * 3 + spec.x);
      return b.vertex(
        [
          spec.x + Math.cos(angle) * spec.radius * r * lump,
          G + spec.height * y,
          spec.z + Math.sin(angle) * spec.radius * r * lump,
        ],
        T.trees,
      );
    }),
  ) as [number[], number[]];
  const [lower, upper] = rings;
  for (let j = 0; j < sides; j += 1) {
    const next = (j + 1) % sides;
    b.tri(base, lower[next] as number, lower[j] as number);
    b.quad(lower[j] as number, lower[next] as number, upper[next] as number, upper[j] as number);
    b.tri(upper[j] as number, upper[next] as number, top);
  }
}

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

/**
 * A coconut palm (Phase 6I.3): a slender leaning trunk and a crown of fronds that rise a
 * little from the top and droop to their tips.
 */
function palm(b: Builder, spec: PalmSpec, detail: Detail) {
  // Each palm stirs out of step with the others: its x position (× 2.3 rad), as a turn.
  const seed = ((((spec.x * 2.3) % TURN) + TURN) % TURN) / TURN;
  const [lx, lz] = spec.lean;
  const top: Point = [spec.x + lx, G + spec.height, spec.z + lz];
  const r0 = 0.028;
  const r1 = 0.017;
  b.solid(
    [
      [spec.x - r0, G, spec.z - r0],
      [spec.x + r0, G, spec.z - r0],
      [spec.x + r0, G, spec.z + r0],
      [spec.x - r0, G, spec.z + r0],
      [top[0] - r1, top[1], top[2] - r1],
      [top[0] + r1, top[1], top[2] - r1],
      [top[0] + r1, top[1], top[2] + r1],
      [top[0] - r1, top[1], top[2] + r1],
    ],
    T.palmTrunk,
    1,
    TIMBER,
  );
  const fronds = detail.treeSides >= 7 ? 8 : 6;
  for (let i = 0; i < fronds; i += 1) {
    const angle = (i / fronds) * Math.PI * 2 + spec.x * 1.7;
    const length = 0.4 + 0.06 * Math.sin(i * 2.3 + spec.z);
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    const mid: Point = [top[0] + dx * length * 0.55, top[1] + 0.06, top[2] + dz * length * 0.55];
    const tip: Point = [top[0] + dx * length, top[1] - 0.2, top[2] + dz * length];
    const wx = -dz * 0.065;
    const wz = dx * 0.065;
    // Fronds are marked (variant 7) with a stir weight (s: 0 at the crown, 1 at the tip,
    // within a span of 1) and the palm's phase as a fraction of a turn (v, 0..1). They
    // drove Phase 6I.4's palm stir, retired with the city awakening in Phase 7C; the marks
    // are kept so the geometry is unchanged.
    const frond = (p: Point, weight: number) => b.vertex(p, T.palmFrond, 1, FROND, weight, seed, 1);
    const base = frond(top, 0);
    const left = frond([mid[0] + wx, mid[1], mid[2] + wz], 0.55);
    const right = frond([mid[0] - wx, mid[1], mid[2] - wz], 0.55);
    const end = frond(tip, 1);
    b.tri(base, left, right);
    b.tri(left, end, right);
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

/** A tower's plan: a rectangle, or (from the standard tier) one with cut corners. */
function plan(spec: TowerSpec, detail: Detail): [number, number][] {
  const hu = spec.width / 2;
  const hw = spec.depth / 2;
  if (!spec.chamfer || detail.towerDetail < 2) {
    return [
      [-hu, -hw],
      [hu, -hw],
      [hu, hw],
      [-hu, hw],
    ];
  }
  const c = Math.min(hu, hw) * 0.36;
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
}

/** Height over which tower glass brightens from its foot tone to its upper tone. */
const TOWER_TONE_HEIGHT = 5;
/** Opacity at a tower's foot, so it rises out of the night yet stands on its ground. */
const FOOT_ALPHA = C.towerFootAlpha;

/**
 * A modern tower: straight shafts stepping in at its setbacks, darker and fading into
 * the night at its foot, with a flat roof or (on the high tier) a simple crown and a
 * podium at its base. Each façade face carries the tower's façade type and bay width;
 * setback ledges, crowns and the podium are concrete.
 */
function tower(b: Builder, spec: TowerSpec, detail: Detail) {
  const at = frame(spec.x, spec.z, spec.facing);
  const outline = plan(spec, detail);
  const n = outline.length;
  // Glass brightens with height in absolute terms (the same at the same height on every
  // tower), so even the lower floors seen from the chapter's high viewpoint read as glass.
  const colourAt = (y: number) =>
    T.towerFoot.clone().lerp(T.towerTop, Math.pow(Math.min(1, y / TOWER_TONE_HEIGHT), 0.8));
  const alphaAt = (y: number) => FOOT_ALPHA + (1 - FOOT_ALPHA) * smooth(0, 1.2, y);
  const stops = [0, ...spec.setbacks.map(([share]) => share * spec.height), spec.height];
  const scales = [1, ...spec.setbacks.map(([, scale]) => scale)];
  const slant = detail.towerDetail === 3 && spec.crown === 'slant';
  const glass: Surface = { kind: SURFACE.glass, variant: FACADE[spec.facade] };

  for (let s = 0; s < scales.length; s += 1) {
    const y0 = stops[s] as number;
    const y1 = stops[s + 1] as number;
    const scale = scales[s] as number;
    const last = s === scales.length - 1;
    // A slanted crown lifts one side of the top ring.
    const lift = (u: number) =>
      last && slant ? (u / (spec.width / 2) + 1) * spec.width * 0.35 : 0;
    const bottom = outline.map(([u, w]) => at(u * scale, y0, w * scale));
    const top = outline.map(([u, w]) => at(u * scale, y1 + lift(u * scale), w * scale));
    const shade: readonly [Color, Color] = [colourAt(y0), colourAt(y1)];
    const fade: readonly [number, number] = [alphaAt(y0), alphaAt(y1)];
    for (let j = 0; j < n; j += 1) {
      const next = (j + 1) % n;
      b.face(
        [bottom[j] as Point, bottom[next] as Point, top[next] as Point, top[j] as Point],
        shade,
        fade,
        glass,
        spec.bay,
      );
    }
    // Roof or setback ledge: a concrete fan over the top of this shaft.
    const ledge = top.map((p) => b.vertex(p, shade[1], fade[1], CONCRETE, 0, 1));
    for (let j = 1; j < n - 1; j += 1)
      b.tri(ledge[0] as number, ledge[j] as number, ledge[j + 1] as number);
  }

  // Podium: a low, wider base that grounds the tower in the street (every tier since
  // Phase 6I.3).
  box(
    b,
    at,
    [-spec.width * 0.62, spec.width * 0.62],
    [0, 0.26],
    [-spec.depth * 0.62, spec.depth * 0.62],
    T.towerFoot,
    Math.min(1, FOOT_ALPHA + 0.15),
    CONCRETE,
  );
  if (detail.towerDetail < 3) return;
  const lastScale = scales.at(-1) as number;
  const hu = (spec.width / 2) * lastScale;
  const hw = (spec.depth / 2) * lastScale;
  const H = spec.height;
  if (spec.crown === 'step') {
    box(
      b,
      at,
      [-hu * 0.62, hu * 0.62],
      [H, H + 0.32],
      [-hw * 0.62, hw * 0.62],
      T.crown,
      1,
      CONCRETE,
    );
    box(
      b,
      at,
      [-hu * 0.32, hu * 0.32],
      [H + 0.32, H + 0.58],
      [-hw * 0.32, hw * 0.32],
      T.crown,
      1,
      CONCRETE,
    );
  } else if (spec.crown === 'fin') {
    box(b, at, [-0.035, 0.035], [H, H + 0.9], [-hw * 0.55, hw * 0.55], T.crown, 1, CONCRETE);
  } else if (spec.crown === 'flat') {
    box(
      b,
      at,
      [-hu * 0.45, hu * 0.45],
      [H, H + 0.14],
      [-hw * 0.45, hw * 0.45],
      T.crown,
      1,
      CONCRETE,
    );
  }
}

export interface CityParts {
  houses: number;
  trees: number;
  towers: number;
  lanes: number;
  palms: number;
}

/** Builds the merged city geometry for one tier. */
export function buildCity(detail: Detail): { geometry: BufferGeometry; parts: CityParts } {
  const builder = new Builder();
  pavement(builder, detail);
  ground(builder, detail);
  river(builder, detail);
  lanes(builder, detail);
  C.houses.forEach((spec) => house(builder, spec, detail));
  C.trees.forEach((spec) => tree(builder, spec, detail));
  C.palms.forEach((spec) => palm(builder, spec, detail));
  C.towers.forEach((spec) => tower(builder, spec, detail));
  return {
    geometry: builder.geometry(),
    parts: {
      houses: C.houses.length,
      trees: C.trees.length,
      towers: C.towers.length,
      lanes: C.village.lanes.length,
      palms: C.palms.length,
    },
  };
}
