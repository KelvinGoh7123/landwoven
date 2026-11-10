/**
 * Camera journey configuration (Phase 2 Step 2.2): one pose per story section, plus the
 * thread the camera follows. Kept in content/ so scenes and the DOM agree on the order.
 *
 * World layout: the gold thread runs from the viewer into the distance along -z, weaving
 * gently. Each chapter has a knot on the thread; the camera visits them in order and pulls
 * back for the epilogue so the whole thread is in view.
 */
export type Vec3 = readonly [number, number, number];

export interface CameraPose {
  /** Story section id this pose belongs to. */
  section: string;
  position: Vec3;
  target: Vec3;
}

/** Depth (z) of each chapter knot along the thread. */
export const KNOT_DEPTHS = { penang: -10, perak: -20, 'kuala-lumpur': -30 } as const;

export const THREAD_DEPTH = { start: 6, end: -38 } as const;

/** The thread's centre line at depth z: a weave across x with a soft rise and fall. */
export function threadPoint(z: number): Vec3 {
  return [Math.sin(z * 0.32) * 1.6, -1.9 + Math.sin(z * 0.9) * 0.22, z];
}

const knot = (z: number) => threadPoint(z);
const above = ([x, y, z]: Vec3, dy: number): Vec3 => [x, y + dy, z];

/**
 * Poses in section order. Targets sit above the thread so it stays in the lower part of
 * the frame, away from most of the reading area.
 */
export const cameraPoses: readonly CameraPose[] = [
  { section: 'hero', position: [0, 0.4, 8], target: [0, -0.6, 0] },
  {
    section: 'penang',
    position: [2.4, 0.2, KNOT_DEPTHS.penang + 6],
    target: above(knot(KNOT_DEPTHS.penang), 1.1),
  },
  {
    section: 'perak',
    position: [-2.2, 0.6, KNOT_DEPTHS.perak + 6],
    target: above(knot(KNOT_DEPTHS.perak), 1.1),
  },
  {
    section: 'kuala-lumpur',
    position: [1.6, 1.8, KNOT_DEPTHS['kuala-lumpur'] + 6],
    target: above(knot(KNOT_DEPTHS['kuala-lumpur']), 1.0),
  },
  { section: 'epilogue', position: [0, 7, -6], target: [0, -2, -24] },
];
