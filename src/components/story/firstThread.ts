/**
 * Geometry for "The First Thread", the static hero artwork: three fine strands, one under
 * each destination name, gather at a knot and twist into one three-ply thread that leaves
 * towards the lower right, where the 3D thread enters the Stage.
 *
 * Pure and deterministic: the paths are computed once, at module load, in the SVG's own
 * user units (VIEW_W × VIEW_H). Nothing animates.
 */

export const VIEW_W = 640;
export const VIEW_H = 220;

type Point = readonly [number, number];

/** Where each strand starts: under the centre of its label (thirds of the width). */
export const STRAND_X = [VIEW_W / 6, VIEW_W / 2, (VIEW_W * 5) / 6] as const;

/** The knot where the three strands gather. */
export const KNOT: Point = [VIEW_W / 2, 92];

/** Centre line of the woven thread, from the knot to the lower-right edge. */
const WEAVE: readonly [Point, Point, Point, Point] = [
  KNOT,
  [VIEW_W / 2, 150],
  [VIEW_W * 0.58, 196],
  [VIEW_W, 222],
];

const TWISTS = 4.5;
/** Ply offset from the centre line, growing slightly as the thread comes closer. */
const PLY_NEAR = 5.5;
const PLY_FAR = 8.5;

function cubic([p0, p1, p2, p3]: readonly [Point, Point, Point, Point], t: number): Point {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [
    a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0],
    a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1],
  ];
}

function cubicTangent([p0, p1, p2, p3]: readonly [Point, Point, Point, Point], t: number): Point {
  const u = 1 - t;
  return [
    3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]),
    3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]),
  ];
}

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

const fmt = (n: number) => String(Math.round(n * 10) / 10);

/** Smooth path through the points (Catmull-Rom, written as cubic Béziers). */
export function smoothPath(points: readonly Point[]): string {
  const first = points[0];
  if (!first) return '';
  let d = `M${fmt(first[0])} ${fmt(first[1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[i + 2] ?? p2;
    const c1: Point = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Point = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${fmt(c1[0])} ${fmt(c1[1])} ${fmt(c2[0])} ${fmt(c2[1])} ${fmt(p2[0])} ${fmt(p2[1])}`;
  }
  return d;
}

/** One strand's approach: from under its label down to the knot. */
function approach(x: number): string {
  const [kx, ky] = KNOT;
  return (
    `M${fmt(x)} 0` +
    `C${fmt(x)} ${fmt(ky * 0.55)} ${fmt(kx + (x - kx) * 0.2)} ${fmt(ky * 0.8)} ${fmt(kx)} ${fmt(ky)}`
  );
}

/** One ply of the woven thread: a helix around the centre line, seen from the side. */
function ply(index: number, samples = 96): string {
  const phase = (index * 2 * Math.PI) / 3;
  const points: Point[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const [cx, cy] = cubic(WEAVE, t);
    const [tx, ty] = cubicTangent(WEAVE, t);
    const length = Math.hypot(tx, ty) || 1;
    const [nx, ny] = [-ty / length, tx / length];
    // The plies leave the knot together and open out into the twist.
    const amplitude = smoothstep(0, 0.16, t) * (PLY_NEAR + (PLY_FAR - PLY_NEAR) * t);
    const offset = amplitude * Math.sin(2 * Math.PI * TWISTS * t + phase);
    points.push([cx + nx * offset, cy + ny * offset]);
  }
  return smoothPath(points);
}

export interface FirstThreadPaths {
  /** One per destination, left to right. */
  strands: readonly string[];
  /** The three plies of the woven thread. */
  plies: readonly string[];
  /** The woven thread's centre line (a soft, wide underlay for depth). */
  core: string;
}

export const FIRST_THREAD: FirstThreadPaths = {
  strands: STRAND_X.map(approach),
  plies: [0, 1, 2].map((index) => ply(index)),
  core: smoothPath(Array.from({ length: 33 }, (_, i) => cubic(WEAVE, i / 32))),
};
