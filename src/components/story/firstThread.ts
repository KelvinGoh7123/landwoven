/**
 * Geometry for "The First Thread", the static hero artwork: three fine strands, one under
 * each destination name, gather at a knot and twist into one three-ply thread that leaves
 * towards the lower right, where the 3D thread enters the Stage.
 *
 * Pure and deterministic: the paths are computed once, at module load, in the SVG's own
 * user units (VIEW_W × VIEW_H). Nothing animates.
 *
 * The handoff to the 3D thread (Phase 6): on wide screens the Stage's thread enters
 * beyond the lower-right corner of this artwork, rising away to the right at a slope of
 * about −0.45 (measured from 1024 × 768 to 1440 × 1000: its faint near end lies at about
 * x 620–760, y 230–275 in these units, before Phase 8D.1B). So the woven thread runs low
 * across the artwork and turns upwards along that line past its lower-right corner (the
 * SVG overflows visibly there), fading out short of it. Where
 * scroll-driven animations are supported, the 3D thread is hidden on the first screen and
 * emerges there as the hero scrolls away (layout.css), so this is the only thread at first
 * and the eye carries it across; otherwise both show, the woven thread stopping short. The
 * two layers share no coordinate system (the artwork follows the layout, the 3D thread the
 * camera's framing), so the handoff is an optical one, never a crossing.
 */

export const VIEW_W = 640;
/**
 * Phase 8D.1B ("The Woven Gateway"): 120 (220 before). The artwork now spans the whole
 * photographic triptych, so it is about half as tall for its width: the strands sweep in
 * from under each portal to a higher knot, and the braid runs lower and flatter to the
 * lower right, inside the artwork, above the call to begin.
 */
export const VIEW_H = 120;

type Point = readonly [number, number];

/** Where each strand starts: under the centre of its label (thirds of the width). */
export const STRAND_X = [VIEW_W / 6, VIEW_W / 2, (VIEW_W * 5) / 6] as const;

/** The knot where the three strands gather (y 92 before Phase 8D.1B). */
export const KNOT: Point = [VIEW_W / 2, 48];

/**
 * Centre line of the woven thread, from the knot down and across, low in the artwork, to
 * where it turns up along the 3D thread past the lower-right corner. Phase 8D.1B: flatter
 * than before (it no longer dips below the artwork), but it still rises at the same slope
 * at the joining point (about −0.21, as measured on the 3D thread), so the handover's
 * direction is unchanged.
 */
const WEAVE: readonly [Point, Point, Point, Point] = [
  KNOT,
  [VIEW_W / 2 + 2, 98],
  [VIEW_W * 0.84, 132],
  [VIEW_W + 20, 94],
];

/**
 * Where the woven thread fades out (x, user units): it is gone just before the 3D
 * thread's faint near end, so the two never overlap into a fork or a crossing at any
 * width, while the turn upwards carries the eye across the short gap.
 */
export const LEAVE = { from: VIEW_W - 90, to: VIEW_W + 10 } as const;

/**
 * A stop part-way through that fade (Phase 6I.2), at `offset` of it. Its opacity is set in
 * CSS: on narrow screens it lies on the straight fade (so the fade is unchanged), and on
 * wide screens, where the 3D thread takes over at the joining point, the woven thread
 * stays whole up to it and fades only across the join (layout.css).
 */
export const LEAVE_HOLD = 0.6;

const TWISTS = 4.5;
/**
 * Ply offset from the centre line, growing slightly as the thread comes closer. Phase
 * 8D.1B: about 0.7 of the earlier 5.5 / 8.5, because the artwork is about 1.4 times wider
 * (it spans the gateway), so the braid keeps its on-screen weight, and the 3D braid, which
 * matches its width at the join (threadOpening.ts), joins it at the same depth as before.
 */
const PLY_NEAR = 3.9;
const PLY_FAR = 6;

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

/** A point on the woven thread's centre line, `t` from the knot (0) to its end (1). */
export function weavePoint(t: number): Point {
  return cubic(WEAVE, t);
}

/** How far each ply swings from that centre line at `t` (user units), once opened out. */
export function plyAmplitude(t: number): number {
  return PLY_NEAR + (PLY_FAR - PLY_NEAR) * t;
}

/** The widest ply's stroke, in CSS px (layout.css: `.first-thread__ply--0`). */
export const PLY_STROKE_PX = 1.6;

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
