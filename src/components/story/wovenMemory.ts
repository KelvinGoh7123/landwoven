/**
 * Geometry for "The Woven Memory", the static epilogue motif: the plied gold thread
 * arrives from the upper right, where the 3D thread leaves the Kuala Lumpur journey, and
 * runs back along the top of the three memories. Over each memory one ply leaves it and
 * drops to that memory's knot (Kuala Lumpur first, then Perak, then
 * Penang), so the single cord resolves into three strands. It reverses the opening, where
 * three strands gather into one, without repeating its shape. Below the memories the
 * three strands gather once more into the closing knot above the tagline (WOVEN_CLOSE).
 *
 * Pure and deterministic, in the SVG's own user units (MEMORY_W × MEMORY_H). The SVG is
 * stretched to the width of the memories (preserveAspectRatio="none", non-scaling
 * strokes), so the drops line up with the columns at any width: the columns' gap is a
 * percentage of the same width (MEMORY_GAP), shared with the layout.
 */
import { smoothPath } from './firstThread.ts';

export const MEMORY_W = 1200;
export const MEMORY_H = 120;

/** Gap between the three memory columns, as a share of their row (also set on the row). */
export const MEMORY_GAP = 0.04;

type Point = readonly [number, number];

const COLUMN = (1 - 2 * MEMORY_GAP) / 3;

/** Centre of each memory column, left to right (Penang, Perak, Kuala Lumpur). */
export const DROP_X = [0, 1, 2].map((i) => (i * (COLUMN + MEMORY_GAP) + COLUMN / 2) * MEMORY_W);

/** Height of the horizontal run, and where the thread enters (the top-right corner). */
const RUN_Y = 40;
const ENTRY: readonly [Point, Point, Point, Point] = [
  [MEMORY_W, 0],
  [MEMORY_W - 4, 30],
  [MEMORY_W - 30, RUN_Y],
  [MEMORY_W - 80, RUN_Y],
];

/** How far before its drop (along the run) each ply starts to leave the thread. */
const PEEL = 70;
/**
 * Twists per unit of run length, and the ply offset, loosening as the plies leave. A long
 * pitch and a wide offset keep the twist legible as a cord, not a dotted line, at the
 * width the row is shown (about 0.6 to 1 user unit per CSS pixel).
 */
const TWIST = 1 / 150;
const PLY_NEAR = 9;
const PLY_FAR = 5;

const fmt = (n: number) => String(Math.round(n * 10) / 10);

function cubic([p0, p1, p2, p3]: readonly [Point, Point, Point, Point], t: number): Point {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
}

/** The thread's centre line, from the entry to the last (Penang) peel, as dense samples. */
function centreLine(end: number): Point[] {
  const points: Point[] = [];
  for (let i = 0; i <= 24; i++) points.push(cubic(ENTRY, i / 24));
  const start = ENTRY[3][0];
  const steps = Math.ceil((start - end) / 8);
  for (let i = 1; i <= steps; i++) {
    const x = start - ((start - end) * i) / steps;
    // A slight, hand-drawn rise and fall along the run.
    points.push([x, RUN_Y + 3 * Math.sin(x * 0.006)]);
  }
  return points;
}

/** Arc length along the samples, so the twist is even round the entry curve. */
function lengths(points: readonly Point[]): number[] {
  const out = [0];
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!];
    out.push(out[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return out;
}

/**
 * One ply: a helix around the centre line until its peel point, then a curve down to the
 * bottom edge over its memory. Plies are numbered by drop: 0 drops over Kuala Lumpur
 * (rightmost), 2 over Penang.
 */
function ply(index: number, line: readonly Point[], along: readonly number[]): string {
  const dropX = DROP_X[2 - index]!;
  const peelX = dropX + PEEL;
  const total = along[along.length - 1]!;
  const phase = (index * 2 * Math.PI) / 3;
  const points: Point[] = [];
  for (let i = 0; i < line.length; i++) {
    const [cx, cy] = line[i]!;
    // Past the entry, stop at this ply's peel point.
    if (i > 24 && cx < peelX) break;
    const prev = line[Math.max(0, i - 1)]!;
    const next = line[Math.min(line.length - 1, i + 1)]!;
    const [tx, ty] = [next[0] - prev[0], next[1] - prev[1]];
    const length = Math.hypot(tx, ty) || 1;
    const s = along[i]! / total;
    const amplitude = PLY_NEAR + (PLY_FAR - PLY_NEAR) * s;
    const offset = amplitude * Math.sin(2 * Math.PI * TWIST * along[i]! + phase);
    points.push([cx + (-ty / length) * offset, cy + (tx / length) * offset]);
  }
  const last = points[points.length - 1]!;
  let d = smoothPath(points);
  // Leave the thread: ease down from the run onto the photograph's top edge.
  d += `C${fmt(dropX + PEEL * 0.35)} ${fmt(last[1])} ${fmt(dropX)} ${fmt(MEMORY_H * 0.55)} ${fmt(dropX)} ${fmt(MEMORY_H)}`;
  return d;
}

export interface WovenMemoryPaths {
  /** The three plies, numbered by drop: Kuala Lumpur, Perak, Penang. */
  plies: readonly string[];
  /** The thread's centre line while it is still plied (a soft underlay for depth). */
  core: string;
}

const LINE = centreLine(DROP_X[0]! + PEEL);
const ALONG = lengths(LINE);

export const WOVEN_MEMORY: WovenMemoryPaths = {
  plies: [0, 1, 2].map((index) => ply(index, LINE, ALONG)),
  core: smoothPath(LINE.filter((_, i) => i <= 24 || LINE[i]![0] >= DROP_X[1]! + PEEL)),
};

/**
 * The phone layout (memories in one column): the plied thread arrives from the top, near
 * where the 3D thread runs, and sweeps down to the left edge, where it becomes the rule
 * that runs past the three memories.
 */
export const ARRIVAL_W = 400;
export const ARRIVAL_H = 72;

const ARRIVAL: readonly [Point, Point, Point, Point] = [
  [ARRIVAL_W * 0.55, 0],
  [ARRIVAL_W * 0.55, ARRIVAL_H * 0.5],
  [0, ARRIVAL_H * 0.35],
  [0, ARRIVAL_H],
];

function arrivalPly(index: number): string {
  const phase = (index * 2 * Math.PI) / 3;
  const points: Point[] = [];
  const samples = 48;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const [cx, cy] = cubic(ARRIVAL, t);
    const [nx0, ny0] = cubic(ARRIVAL, Math.min(1, t + 0.01));
    const [px0, py0] = cubic(ARRIVAL, Math.max(0, t - 0.01));
    const [tx, ty] = [nx0 - px0, ny0 - py0];
    const length = Math.hypot(tx, ty) || 1;
    // The plies close into one strand as the thread reaches the rule.
    const amplitude = 4 * (1 - t) ** 1.5;
    const offset = amplitude * Math.sin(2 * Math.PI * 3 * t + phase);
    points.push([cx + (-ty / length) * offset, cy + (tx / length) * offset]);
  }
  return smoothPath(points);
}

export const ARRIVAL_PATHS: WovenMemoryPaths = {
  plies: [0, 1, 2].map(arrivalPly),
  core: smoothPath(Array.from({ length: 25 }, (_, i) => cubic(ARRIVAL, i / 24))),
};

/**
 * The close (three columns): below the memories the three strands rise from their
 * columns and gather at the bottom centre, where the closing knot (drawn in CSS, so it
 * keeps its shape while the drawing stretches) ties them off above the tagline.
 */
export const CLOSE_H = 96;

function closeStrand(index: number): string {
  const x = DROP_X[index]!;
  const centre = MEMORY_W / 2;
  if (index === 1) return `M${fmt(x)} 0L${fmt(centre)} ${CLOSE_H}`;
  // Leave the column straight down, then sweep in and settle onto the knot.
  return `M${fmt(x)} 0C${fmt(x)} ${fmt(CLOSE_H * 0.55)} ${fmt(centre)} ${fmt(CLOSE_H * 0.45)} ${fmt(centre)} ${CLOSE_H}`;
}

export const WOVEN_CLOSE: WovenMemoryPaths = {
  plies: [0, 1, 2].map(closeStrand),
  core: `M${MEMORY_W / 2} ${fmt(CLOSE_H * 0.55)}L${MEMORY_W / 2} ${CLOSE_H}`,
};

/**
 * The close (stacked): the rule beside the memories leaves the edge and sweeps to the
 * centre, onto the closing knot.
 */
export const CLOSE_COLUMN_H = 72;

export const CLOSE_COLUMN: WovenMemoryPaths = {
  plies: [
    `M0 0C0 ${fmt(CLOSE_COLUMN_H * 0.55)} ${ARRIVAL_W / 2} ${fmt(CLOSE_COLUMN_H * 0.4)} ${ARRIVAL_W / 2} ${CLOSE_COLUMN_H}`,
  ],
  core: '',
};
