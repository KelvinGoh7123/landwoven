/**
 * The Kuala Lumpur city's geometry builder (moved out of city.ts in Phase 8C.3C, unchanged,
 * so the houses, the vegetation and the skyline can live in their own modules): one
 * indexed geometry with RGBA vertex colours and the surface description the procedural
 * materials read (cityMaterial.ts):
 * - `aSurface` (vec4): kind, variant, s, v. `s` runs across the face (world units from
 *   its centre; along the ridge on a roof slope) and `v` up it (0 at its foot, 1 at its
 *   top; eave to ridge on a roof). The variant is a house's weathering (0 to 1) or a
 *   tower's façade type.
 * - `aFace` (vec2): the face's half-width (so openings keep clear of its corners), and a
 *   role: which walls carry windows and the door, or a tower's bay width.
 */
import { BufferGeometry, Color, Float32BufferAttribute } from 'three';
import { KL_CITY } from '../../content/kualaLumpur.ts';
import type { ToneMix } from '../../content/perak.ts';
import type { QualitySettings } from '../../engine/quality.ts';
import { colors } from '../../styles/tokens.ts';

export type Detail = Omit<QualitySettings['kualaLumpur'], 'surfaceDetail'>;
export type Point = readonly [number, number, number];

const C = KL_CITY;
/** Ground level of the whole city. */
export const G = C.groundY;

export const tone = ({ base, toward, amount }: ToneMix) =>
  new Color(colors[base]).lerp(new Color(colors[toward]), amount);

/** The city's base tones (content/kualaLumpur.ts `tones`). */
export const T = {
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

export interface Surface {
  kind: SurfaceKind;
  variant?: number;
  /** Role for each side face, in order (the third is the front, towards +w). */
  roles?: readonly [number, number, number, number];
}

export const PLAIN: Surface = { kind: SURFACE.plain };
export const TIMBER: Surface = { kind: SURFACE.timber };
export const CONCRETE: Surface = { kind: SURFACE.concrete };

export const smooth = (edge0: number, edge1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

export const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Collects vertices (position, RGBA colour, surface) and triangles for one geometry. */
export class Builder {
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
   * `capped` false also leaves out its top (Phase 8C.3C: posts hidden under a floor).
   */
  solid(
    corners: readonly Point[],
    colour: Color,
    alpha = 1,
    surface: Surface = PLAIN,
    capped = true,
  ) {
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
    if (!capped) return;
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
export function frame(x: number, z: number, facing: number) {
  const cos = Math.cos(facing);
  const sin = Math.sin(facing);
  return (u: number, y: number, w: number): Point => [
    x + u * cos + w * sin,
    G + y,
    z - u * sin + w * cos,
  ];
}

export type Frame = ReturnType<typeof frame>;

/** An axis-aligned box in a building's local frame (without its top when not `capped`). */
export function box(
  b: Builder,
  at: Frame,
  [u0, u1]: readonly [number, number],
  [y0, y1]: readonly [number, number],
  [w0, w1]: readonly [number, number],
  colour: Color,
  alpha = 1,
  surface: Surface = PLAIN,
  capped = true,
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
    capped,
  );
}
