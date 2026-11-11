/**
 * Kuala Lumpur city geometry (Phase 5 Step 5.1): the village houses, trees, ground and
 * lanes, and the modern towers beyond them, as one indexed geometry with RGBA vertex
 * colours, built once per visit and per quality tier. Nothing here runs while scrolling.
 *
 * Every form is procedural and deterministic (no randomness), so each tier and each
 * visit produce the same city; tiers only add or drop secondary geometry. Vertex alpha
 * lets the village ground and the tower feet dissolve into the night instead of ending
 * at hard edges. See content/kualaLumpur.ts for the layout and references.
 */
import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Vector3 } from 'three';
import {
  KL_CITY,
  type HouseSpec,
  type TowerSpec,
  type TreeSpec,
} from '../../content/kualaLumpur.ts';
import type { ToneMix } from '../../content/perak.ts';
import type { QualitySettings } from '../../engine/quality.ts';
import { colors } from '../../styles/tokens.ts';

type Detail = QualitySettings['kualaLumpur'];
type Point = readonly [number, number, number];

const C = KL_CITY;
const G = C.groundY;

const tone = ({ base, toward, amount }: ToneMix) =>
  new Color(colors[base]).lerp(new Color(colors[toward]), amount);

const T = {
  timber: tone(C.tones.timber),
  posts: tone(C.tones.posts),
  roof: tone(C.tones.roof),
  plaster: tone(C.tones.plaster),
  ground: tone(C.tones.ground),
  lane: tone(C.tones.lane),
  trees: tone(C.tones.trees),
  towerFoot: tone(C.tones.towerFoot),
  towerTop: tone(C.tones.towerTop),
  crown: tone(C.tones.crown),
};

const smooth = (edge0: number, edge1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/** Collects vertices (position, RGBA colour) and triangles for one merged geometry. */
class Builder {
  positions: number[] = [];
  colours: number[] = [];
  indices: number[] = [];

  vertex([x, y, z]: Point, colour: Color, alpha = 1) {
    this.positions.push(x, y, z);
    this.colours.push(colour.r, colour.g, colour.b, alpha);
    return this.positions.length / 3 - 1;
  }

  tri(a: number, b: number, c: number) {
    this.indices.push(a, b, c);
  }

  quad(a: number, b: number, c: number, d: number) {
    this.indices.push(a, b, c, a, c, d);
  }

  /**
   * A closed six-sided solid from eight corners (bottom ring then top ring, in order
   * around), without its underside, which is never seen.
   */
  solid(corners: readonly Point[], colour: Color, alpha = 1) {
    const v = corners.map((corner) => this.vertex(corner, colour, alpha));
    const [b0, b1, b2, b3, t0, t1, t2, t3] = v as [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    this.quad(b0, b1, t1, t0);
    this.quad(b1, b2, t2, t1);
    this.quad(b2, b3, t3, t2);
    this.quad(b3, b0, t0, t3);
    this.quad(t0, t1, t2, t3);
  }

  geometry() {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.colours, 4));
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
  );
}

/**
 * A pitched roof over a rectangle (half-widths `hu` across and `hw` along the ridge),
 * from the eaves at `eave` to the ridge at `ridge`. A long gable roof keeps its ridge to
 * the ends and shows timber gable panels; a hipped (limas) roof slopes on all four sides.
 */
function roof(
  b: Builder,
  at: Frame,
  form: 'long' | 'limas',
  hu: number,
  hw: number,
  eave: number,
  ridge: number,
  w0 = 0,
) {
  const ridgeHalf = form === 'long' ? hw : Math.max(0.04, hw - hu * 0.85);
  const e = [
    at(-hu, eave, w0 - hw),
    at(hu, eave, w0 - hw),
    at(hu, eave, w0 + hw),
    at(-hu, eave, w0 + hw),
  ];
  const [e0, e1, e2, e3] = e.map((p) => b.vertex(p, T.roof)) as [number, number, number, number];
  const r0 = b.vertex(at(0, ridge, w0 - ridgeHalf), T.roof);
  const r1 = b.vertex(at(0, ridge, w0 + ridgeHalf), T.roof);
  b.quad(e0, r0, r1, e3); // slope towards -u
  b.quad(e1, e2, r1, r0); // slope towards +u
  if (form === 'limas') {
    b.tri(e0, e1, r0);
    b.tri(e2, e3, r1);
  } else {
    // Timber gable panels at both ends, just inside the roof edge.
    for (const end of [-1, 1]) {
      const w = w0 + end * (hw - 0.015);
      b.tri(
        b.vertex(at(-hu * 0.92, eave, w), T.timber),
        b.vertex(at(hu * 0.92, eave, w), T.timber),
        b.vertex(at(0, ridge - 0.02, w), T.timber),
      );
    }
  }
  return ridgeHalf;
}

const POST = 0.026;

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
      box(b, at, [u - POST, u + POST], [0, top], [w - POST, w + POST], T.posts);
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
  const overhang = 0.07;
  const level = detail.houseDetail;

  // Ground floor: open posts (more of them on higher tiers), or enclosed and plastered.
  if (spec.ground === 'posts') {
    const inset = hu - POST;
    const [columns, rows] = level === 1 ? [2, 2] : level === 2 ? [2, 3] : [3, 3];
    posts(b, at, inset, [-hw + POST, hw - POST], floor, columns, rows);
  } else {
    box(b, at, [-hu, hu], [0, floor], [-hw, hw], T.plaster);
  }

  // Main floor: timber walls under the roof.
  box(b, at, [-hu, hu], [floor, eave], [-hw, hw], T.timber);
  const ridgeHalf = roof(
    b,
    at,
    spec.roof,
    hu + overhang,
    hw + overhang,
    eave,
    eave + spec.roofHeight,
  );
  if (level === 3) {
    // Ridge cap along the top of the roof.
    const y = eave + spec.roofHeight;
    box(
      b,
      at,
      [-0.018, 0.018],
      [y - 0.012, y + 0.02],
      [-ridgeHalf - 0.01, ridgeHalf + 0.01],
      T.posts,
    );
  }

  // Front veranda (serambi): a slightly lower floor under its own, lower roof.
  const front = hw;
  if (spec.veranda) {
    const depth = Math.min(0.34, spec.length * 0.38);
    const vu = hu * 0.82;
    const vFloor = Math.max(0.06, floor - 0.05);
    const vEave = vFloor + spec.wall * 0.78;
    const vRidge = vEave + spec.roofHeight * 0.55;
    box(b, at, [-vu, vu], [vFloor - 0.03, vFloor], [front, front + depth], T.timber);
    if (spec.ground === 'posts') {
      posts(b, at, vu - POST, [front + depth - POST, front + depth - POST], vFloor - 0.03, 2, 1);
    }
    roof(b, at, 'long', vu + 0.05, (depth + 0.1) / 2, vEave, vRidge, front + depth / 2 + 0.02);
    if (level === 3) {
      // Low balustrade around the open sides of the veranda.
      const rail: readonly [number, number] = [vFloor, vFloor + 0.08];
      box(b, at, [-vu, vu], rail, [front + depth - 0.02, front + depth], T.timber);
      box(b, at, [-vu, -vu + 0.02], rail, [front, front + depth], T.timber);
      box(b, at, [vu - 0.02, vu], rail, [front, front + depth], T.timber);
    }
  }

  // Front steps up to the raised floor (standard and high).
  if (level >= 2 && spec.ground === 'posts') {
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
/** Opacity at a tower's foot, so it rises out of the night rather than standing on it. */
const FOOT_ALPHA = 0.3;

/**
 * A modern tower: straight shafts stepping in at its setbacks, darker and fading into
 * the night at its foot, with a flat roof or (on the high tier) a simple crown and a
 * podium at its base.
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

  for (let s = 0; s < scales.length; s += 1) {
    const y0 = stops[s] as number;
    const y1 = stops[s + 1] as number;
    const scale = scales[s] as number;
    const last = s === scales.length - 1;
    // A slanted crown lifts one side of the top ring.
    const lift = (u: number) =>
      last && slant ? (u / (spec.width / 2) + 1) * spec.width * 0.35 : 0;
    const bottom = outline.map(([u, w]) =>
      b.vertex(at(u * scale, y0, w * scale), colourAt(y0), alphaAt(y0)),
    );
    const top = outline.map(([u, w]) =>
      b.vertex(at(u * scale, y1 + lift(u * scale), w * scale), colourAt(y1), alphaAt(y1)),
    );
    for (let j = 0; j < n; j += 1) {
      const next = (j + 1) % n;
      b.quad(bottom[j] as number, bottom[next] as number, top[next] as number, top[j] as number);
    }
    // Roof or setback ledge: a fan over the top of this shaft.
    for (let j = 1; j < n - 1; j += 1)
      b.tri(top[0] as number, top[j] as number, top[j + 1] as number);
  }

  if (detail.towerDetail < 3) return;
  const lastScale = scales.at(-1) as number;
  const hu = (spec.width / 2) * lastScale;
  const hw = (spec.depth / 2) * lastScale;
  const H = spec.height;
  // Podium: a low, wider base that grounds the tower in the street, faded like its foot.
  box(
    b,
    at,
    [-spec.width * 0.62, spec.width * 0.62],
    [0, 0.26],
    [-spec.depth * 0.62, spec.depth * 0.62],
    T.towerFoot,
    FOOT_ALPHA + 0.15,
  );
  if (spec.crown === 'step') {
    box(b, at, [-hu * 0.62, hu * 0.62], [H, H + 0.32], [-hw * 0.62, hw * 0.62], T.crown);
    box(b, at, [-hu * 0.32, hu * 0.32], [H + 0.32, H + 0.58], [-hw * 0.32, hw * 0.32], T.crown);
  } else if (spec.crown === 'fin') {
    box(b, at, [-0.035, 0.035], [H, H + 0.9], [-hw * 0.55, hw * 0.55], T.crown);
  } else if (spec.crown === 'flat') {
    box(b, at, [-hu * 0.45, hu * 0.45], [H, H + 0.14], [-hw * 0.45, hw * 0.45], T.crown);
  }
}

export interface CityParts {
  houses: number;
  trees: number;
  towers: number;
  lanes: number;
}

/** Builds the merged city geometry for one tier. */
export function buildCity(detail: Detail): { geometry: BufferGeometry; parts: CityParts } {
  const builder = new Builder();
  ground(builder, detail);
  lanes(builder, detail);
  C.houses.forEach((spec) => house(builder, spec, detail));
  C.trees.forEach((spec) => tree(builder, spec, detail));
  C.towers.forEach((spec) => tower(builder, spec, detail));
  return {
    geometry: builder.geometry(),
    parts: {
      houses: C.houses.length,
      trees: C.trees.length,
      towers: C.towers.length,
      lanes: C.village.lanes.length,
    },
  };
}
