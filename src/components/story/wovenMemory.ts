/**
 * Geometry for the epilogue's thread, "The Eternal Thread" (Phase 8D.1C.2; "The Final
 * Weave", 8D.1C; first "The Woven Memory", Phase 6).
 *
 * Three places, three memories, one eternal thread. The opening gathers three strands into
 * one thread to begin the journey; the epilogue lets the thread return, divide into a
 * strand for each memory, and then braids those three strands into one: a genuine
 * three-strand plait, over and under, that resolves into LANDWOVEN's diamond.
 *
 * The memories (from 72rem) are one wide band in reading order. Perak is its anchor: shown
 * whole at 16:9 (no longer cropped to 4:3), PERAK_SCALE times as tall as Penang and Kuala
 * Lumpur (4:3), which hang a little lower, the second lower than the first, so the band
 * descends from north to south like the journey (MEMORY_OFFSETS). The proportions are
 * shared with the layout (Epilogue.tsx sets them on the row), so the strands land on and
 * leave from the columns at any width.
 *
 * Pure and deterministic, in the SVGs' own user units. The row drawings are MEMORY_W wide
 * and shown at the row's width, at a height in the same proportion (container units), so
 * they scale uniformly.
 */

export const MEMORY_W = 1200;

/** Gap between the three memory columns, as a share of their row (also set on the row). */
export const MEMORY_GAP = 0.02;

/** How much taller Perak's photograph is than the outer two: the band's anchor. */
export const PERAK_SCALE = 1.3;

/** Each memory's frame: its photograph's own proportion (Penang 4:3, Perak 16:9, KL 4:3). */
export const FRAME_RATIOS = [4 / 3, 16 / 9, 4 / 3] as const;

/** Relative widths of the columns, so the outer two share a height and Perak is PERAK_SCALE taller. */
export const MEMORY_WEIGHTS = FRAME_RATIOS.map((ratio, i) => ratio * (i === 1 ? PERAK_SCALE : 1));

const UNIT = (1 - 2 * MEMORY_GAP) / MEMORY_WEIGHTS.reduce((sum, weight) => sum + weight, 0);

/** Each column's width, as a share of the row. */
export const COLUMN_WIDTHS = MEMORY_WEIGHTS.map((weight) => weight * UNIT);

/** Each photograph's height, as a share of the row's width. */
export const FRAME_HEIGHTS = COLUMN_WIDTHS.map((width, i) => width / FRAME_RATIOS[i]!);

/** Centre of each memory column, left to right (Penang, Perak, Kuala Lumpur), in user units. */
export const DROP_X = COLUMN_WIDTHS.map(
  (width, i) =>
    (COLUMN_WIDTHS.slice(0, i).reduce((sum, w) => sum + w, 0) + i * MEMORY_GAP + width / 2) *
    MEMORY_W,
);

/**
 * How much lower each memory starts than Perak, as a share of the row: Penang by half the
 * height Perak has over it on each side, Kuala Lumpur by one and a half, so Perak stands
 * above and below both and the outer two descend from left to right.
 */
const OVERHANG = (FRAME_HEIGHTS[1]! - FRAME_HEIGHTS[0]!) / 2;
export const MEMORY_OFFSETS = [OVERHANG * 0.5, 0, OVERHANG * 1.5] as const;

/** The lowest offset: the arrival overlaps the row by it (Epilogue.tsx). */
export const MEMORY_STAGGER = Math.max(...MEMORY_OFFSETS);

const fmt = (n: number) => String(Math.round(n * 10) / 10);

type Point = readonly [number, number];

/** Smooth path through the points (Catmull-Rom, written as cubic Béziers). */
function smoothPath(points: readonly Point[]): string {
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

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

export interface WovenMemoryPaths {
  /** The strands, one for each memory, left to right (Penang, Perak, Kuala Lumpur). */
  plies: readonly string[];
}

/* ------------------------------------------------------------ the arrival (triptych) */

/** The fall from the top of the arrival to Perak's knot. */
const FALL = 112;
/** Where the outer strands leave the shared line. */
const SPLIT = 30;

/** Height of the arrival drawing (to the lowest knot); the row overlaps it by the stagger. */
export const MEMORY_H = Math.round((FALL + MEMORY_STAGGER * MEMORY_W) * 100) / 100;

/** An S-curve that leaves (x0, y0) straight down and arrives at (x1, y1) straight down. */
function sweep(x0: number, y0: number, x1: number, y1: number): string {
  const h = y1 - y0;
  return `C${fmt(x0)} ${fmt(y0 + h * 0.62)} ${fmt(x1)} ${fmt(y0 + h * 0.38)} ${fmt(x1)} ${fmt(y1)}`;
}

const CENTRE = MEMORY_W / 2;

/**
 * The arrival: the thread returns on the centre axis and divides into three strands, each
 * landing on its memory's knot at the top of its column (lower for Penang and lower again
 * for Kuala Lumpur). Each strand is drawn from the top, so the shared line is drawn by all
 * three at once, and the outer two leave it at SPLIT.
 */
export const WOVEN_MEMORY: WovenMemoryPaths = {
  plies: DROP_X.map((x, i) =>
    i === 1
      ? `M${fmt(CENTRE)} 0L${fmt(x)} ${FALL}`
      : `M${fmt(CENTRE)} 0L${fmt(CENTRE)} ${SPLIT}${sweep(CENTRE, SPLIT, x, FALL + MEMORY_OFFSETS[i]! * MEMORY_W)}`,
  ),
};

/* ------------------------------------------------------------------- the braid */

/**
 * One drawn length of a braid strand. A strand is cut halfway between its crossings, so
 * each piece holds at most one crossing; `over` says whether it passes over the other
 * strand there (drawn above, with a casing of the background that parts the strand
 * beneath). `from` and `to` are where it starts and ends down the drawing (0 at its top,
 * 1 at the diamond's lower point): the choreography draws each piece over its own share of the scroll, so
 * the three strands are drawn together, as one front. `glint` is the travelling
 * highlight's length as a share of the piece (pathLength 1); `glintFrom` and `glintTo` are
 * when the highlight enters and leaves the piece, as shares of its run (pieces above the
 * weave take none).
 */
export interface BraidPiece {
  strand: number;
  d: string;
  over: boolean;
  from: number;
  to: number;
  glint?: { length: number; from: number; to: number };
}

export interface BraidGeometry {
  width: number;
  height: number;
  /** Where the strands are woven (the plait), from WEAVE_IN to the diamond's upper point. */
  weaveIn: number;
  weaveOut: number;
  /** The diamond: its centre and half-diagonal. */
  knot: { x: number; y: number; r: number };
  pieces: readonly BraidPiece[];
  /** Crossings found, in order down the braid: which strand passes over which. */
  crossings: readonly { y: number; over: number; under: number }[];
}

interface BraidSpec {
  width: number;
  /** Where each strand starts, left to right (the memories' columns, or one knot). */
  startX: readonly number[];
  /** The approach: from the top to the weave. */
  weaveIn: number;
  /** The weave's length, to the diamond's upper point. */
  weaveLength: number;
  /** The plait's half-width, and how many full turns it makes. */
  amplitude: number;
  turns: number;
  /** The diamond's half-diagonal. */
  knot: number;
  /** The travelling highlight's length, in user units. */
  glint: number;
}

/**
 * A three-strand plait, seen from the front: each strand's position across the braid is
 * sin θ and its depth sin 2θ (a figure of eight), a third of a turn apart, so the outer
 * strand crosses over the middle one from each side in turn: the over-and-under of a
 * braid, not the even twist of a cord. The plait tapers into the diamond. Above the
 * weave, each strand leaves its start and eases into its place in the plait.
 *
 * The phases are chosen so the left strand enters the plait on the left and the right
 * strand on the right: nothing crosses before the weave.
 */
function braid(spec: BraidSpec): BraidGeometry {
  const { width, startX, weaveIn, weaveLength, amplitude, turns, knot, glint } = spec;
  const centre = width / 2;
  const weaveOut = weaveIn + weaveLength;
  const height = weaveOut + 2 * knot;
  const phases = [(4 * Math.PI) / 3, 0, (2 * Math.PI) / 3];
  // The plait sets out from rest: its turning eases in over the weave's first part, and
  // above the weave the strands simply ease into their places (so nothing crosses there).
  // It comes to rest the same way where the plait tapers, so the three strands run
  // smoothly together into the diamond instead of crossing ever more tightly.
  const EASE = 0.12;
  const TAPER = 0.62;
  const progress = (y: number) => {
    const u = (y - weaveIn) / weaveLength;
    if (u <= 0) return 0;
    if (u < EASE) return (u * u) / (2 * EASE);
    if (u < TAPER) return u - EASE / 2;
    const v = Math.min(u, 1) - TAPER;
    return TAPER - EASE / 2 + v - (v * v) / (2 * (1 - TAPER));
  };
  const theta = (strand: number, y: number) => 2 * Math.PI * turns * progress(y) + phases[strand]!;
  // The plait's half-width: whole through the weave, tapering into the diamond.
  const reach = (y: number) =>
    amplitude * (1 - smoothstep(weaveIn + weaveLength * TAPER, weaveOut, y));
  const x = (strand: number, y: number) => {
    const join = smoothstep(0, weaveIn, y);
    const plait = centre + reach(y) * Math.sin(theta(strand, y));
    return startX[strand]! * (1 - join) + plait * join;
  };
  const depth = (strand: number, y: number) => Math.sin(2 * theta(strand, y));

  // Crossings: where two strands change sides (bisected to a fine point).
  const STEP = 0.5;
  const crossings: { y: number; over: number; under: number }[] = [];
  for (const [a, b] of [
    [0, 1],
    [1, 2],
    [0, 2],
  ] as const) {
    for (let y = STEP; y <= weaveOut - knot * 0.25; y += STEP) {
      const before = x(a, y - STEP) - x(b, y - STEP);
      const after = x(a, y) - x(b, y);
      if (before === 0 || Math.sign(before) === Math.sign(after)) continue;
      let lo = y - STEP;
      let hi = y;
      for (let i = 0; i < 24; i++) {
        const mid = (lo + hi) / 2;
        const m = x(a, mid) - x(b, mid);
        if (Math.sign(m) === Math.sign(before)) lo = mid;
        else hi = mid;
      }
      const at = (lo + hi) / 2;
      const aOver = depth(a, at) > depth(b, at);
      crossings.push({ y: at, over: aOver ? a : b, under: aOver ? b : a });
    }
  }
  crossings.sort((p, q) => p.y - q.y);

  const SAMPLE = 3;
  const pieces: BraidPiece[] = [];
  const glintSpan = glint / weaveLength;
  for (let strand = 0; strand < 3; strand++) {
    const own = crossings.filter((c) => c.over === strand || c.under === strand);
    const cuts = [0];
    for (let i = 1; i < own.length; i++) cuts.push((own[i - 1]!.y + own[i]!.y) / 2);
    cuts.push(weaveOut);
    for (let i = 0; i < cuts.length - 1; i++) {
      const y0 = cuts[i]!;
      const y1 = cuts[i + 1]!;
      const points: Point[] = [];
      const n = Math.max(2, Math.ceil((y1 - y0) / SAMPLE));
      for (let k = 0; k <= n; k++) {
        const y = y0 + ((y1 - y0) * k) / n;
        points.push([x(strand, y), y]);
      }
      const crossing = own.find((c) => c.y >= y0 && c.y < y1);
      let length = 0;
      for (let k = 1; k < points.length; k++) {
        length += Math.hypot(points[k]![0] - points[k - 1]![0], points[k]![1] - points[k - 1]![1]);
      }
      const share = (y: number) => (y - weaveIn) / weaveLength;
      pieces.push({
        strand,
        d: smoothPath(points),
        over: crossing?.over === strand,
        from: round(y0 / height),
        to: round(y1 / height),
        ...(y1 > weaveIn
          ? {
              glint: {
                length: round(glint / length),
                from: round(Math.max(0, share(y0)) / (1 + glintSpan)),
                to: round((share(y1) + glintSpan) / (1 + glintSpan)),
              },
            }
          : {}),
      });
    }
  }
  return {
    width,
    height,
    weaveIn,
    weaveOut,
    knot: { x: centre, y: weaveOut + knot, r: knot },
    pieces,
    crossings,
  };
}

const round = (n: number) => Math.round(n * 10000) / 10000;

/**
 * The close (triptych): the three strands leave the foot of their memories, travel to the
 * centre axis, are plaited into one braid and resolve into the diamond.
 */
export const BRAID_ROW = braid({
  width: MEMORY_W,
  startX: DROP_X,
  weaveIn: 168,
  weaveLength: 200,
  amplitude: 16,
  turns: 3,
  knot: 13,
  glint: 30,
});

/**
 * The close (stacked memories, below 72rem): the strands that have gathered down the
 * column, one from each memory, leave Kuala Lumpur's knot together, open into the plait
 * and resolve into the diamond. Narrow, shown at its own size (1 unit = 1px at the
 * default text size), so it never stretches.
 */
export const BRAID_COLUMN = braid({
  width: 96,
  startX: [48, 48, 48],
  weaveIn: 44,
  weaveLength: 196,
  amplitude: 15,
  turns: 3,
  knot: 12,
  glint: 28,
});

/* ---------------------------------------------------------- the stacked journey */

/**
 * Between the stacked memories (below 72rem) the thread runs down the centre axis, from
 * the knot under one memory to the knot above the next, carrying a strand for each memory
 * passed: one after Penang, two after Perak (crossing once, a first twist), and the
 * three into the braid after Kuala Lumpur. The first link brings the returning thread
 * down to Penang.
 */
export const LINK_W = 48;
export const LINK_H = 96;

export function linkPaths(strands: number): WovenMemoryPaths {
  const c = LINK_W / 2;
  if (strands <= 1) return { plies: [`M${c} 0L${c} ${LINK_H}`] };
  const spread = 7;
  return {
    plies: Array.from({ length: strands }, (_, j) => {
      const sign = j % 2 === 0 ? 1 : -1;
      const points: Point[] = Array.from({ length: 25 }, (_, k) => {
        const t = k / 24;
        return [c + sign * spread * Math.sin(2 * Math.PI * t), t * LINK_H];
      });
      return smoothPath(points);
    }),
  };
}

/** A share of the row, in container units (the row is the container). */
export const cqi = (share: number) => `${Math.round(share * 1e6) / 1e4}cqi`;
