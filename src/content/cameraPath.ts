/**
 * Camera journey configuration (Phase 2): the woven thread's path, the chapter knots on
 * it, one camera pose per story section, and screen framing. Kept in content/ so scenes
 * and the DOM agree on the order.
 *
 * World layout: one continuous gold thread runs from near the viewer into the distance
 * along -z, meandering across x with a gentle rise and fall. Each chapter has a knot on
 * the thread. The camera looks down on each knot from behind and above (so the horizon,
 * where the far thread would converge, stays above the frame), then pulls up and back for
 * the epilogue so the whole thread is in view.
 */
export type Vec3 = readonly [number, number, number];

/** Depth-fade window, in world units from the camera: [near-in start, near-in end, far-out start, far-out end]. */
export type FadeWindow = readonly [number, number, number, number];

export interface CameraWaypoint {
  position: Vec3;
  target: Vec3;
  /** Overrides the default fade window (FADE scaled by the camera-target distance). */
  fade?: FadeWindow;
}

export interface CameraPose extends CameraWaypoint {
  /** Story section id this pose belongs to. */
  section: string;
  /**
   * Optional point the camera passes through on its way to the next pose, reached exactly
   * at the boundary between the two sections. It shapes the path; it is never held.
   */
  via?: CameraWaypoint;
}

/** Depth (z) of each chapter knot along the thread. */
export const KNOT_DEPTHS = { penang: -10, perak: -22, 'kuala-lumpur': -34 } as const;

export const THREAD_DEPTH = { start: 8, end: -48 } as const;

/** The thread's centre line at depth z: two layered sine weaves read as hand-drawn, not mechanical. */
export function threadPoint(z: number): Vec3 {
  return [
    Math.sin(z * 0.21 + 0.4) * 1.5 + Math.sin(z * 0.53) * 0.35,
    -1.6 + Math.sin(z * 0.17 + 1.1) * 0.35,
    z,
  ];
}

/**
 * Hero → Penang threshold: an abstract arcade the thread runs through just before the
 * Penang knot. Its proportions only echo the rhythm of a covered five-foot way; it is a
 * provisional, generic form, not a depiction of any real building.
 */
export const THRESHOLD = {
  /** Depth (z) of each arch, nearest first. */
  depths: [-3.2, -4.1, -5, -5.9, -6.8],
  /** Opening width and pillar height (the arch adds width / 2 on top), world units. */
  width: 1.15,
  pillarHeight: 0.75,
  /** How far the pillars stand below the thread. */
  baseOffset: 0.32,
  tubeRadius: 0.009,
  /**
   * Scroll progress over which the arcade fades in and out again. It exists only for the
   * hero → Penang journey (held hero pose at 0.5, Penang at 1.5), so it never lingers at
   * either held pose.
   */
  visible: { in: [0.55, 0.85], out: [1.15, 1.42] },
} as const;

/**
 * Where the camera crosses the threshold (the hero/Penang boundary): low in the arcade
 * entrance, looking down it towards the Penang knot. The near fade starts early here, so
 * each arch dissolves before it can fill the frame or cross the headings.
 */
const THRESHOLD_ENTRANCE: CameraWaypoint = {
  position: [threadPoint(-1.6)[0], threadPoint(-1.6)[1] + 0.5, -1.6],
  target: [threadPoint(-7)[0], threadPoint(-7)[1] + 0.15, -7],
  fade: [1.8, 3.2, 8, 12],
};

/** The three plies twisted around the centre line (world units, radians per unit of z). */
export const BRAID = {
  strands: 3,
  radius: 0.042,
  strandRadius: 0.015,
  twist: 4.2,
  step: 0.15,
} as const;

/**
 * A camera looking at `focus` from `distance` away, raised by `pitch` and swung by `yaw`
 * (radians). Positive yaw moves the camera to +x.
 */
function orbit(
  section: string,
  focus: Vec3,
  { distance, pitch, yaw }: { distance: number; pitch: number; yaw: number },
): CameraPose {
  const flat = Math.cos(pitch) * distance;
  return {
    section,
    position: [
      focus[0] + Math.sin(yaw) * flat,
      focus[1] + Math.sin(pitch) * distance,
      focus[2] + Math.cos(yaw) * flat,
    ],
    target: focus,
  };
}

/**
 * Poses in section order. Every pose is a three-quarter view from the +x side, so the
 * thread runs diagonally through the right half of the frame and recedes up and to the
 * right, away from the left-hand text column. Small changes in yaw and pitch give each
 * chapter its own angle and a gentle parallax swing between them. The epilogue rises to
 * a near top-down view, so the whole cord reads like a route on a map.
 */
export const cameraPoses: readonly CameraPose[] = [
  {
    ...orbit('hero', threadPoint(-1), { distance: 9, pitch: 0.3, yaw: 0.9 }),
    via: THRESHOLD_ENTRANCE,
  },
  orbit('penang', threadPoint(KNOT_DEPTHS.penang), { distance: 5.5, pitch: 0.42, yaw: 0.85 }),
  orbit('perak', threadPoint(KNOT_DEPTHS.perak), { distance: 5.5, pitch: 0.5, yaw: 1.05 }),
  orbit('kuala-lumpur', threadPoint(KNOT_DEPTHS['kuala-lumpur']), {
    distance: 5.5,
    pitch: 0.46,
    yaw: 0.9,
  }),
  orbit('epilogue', threadPoint(-22), { distance: 56, pitch: 1.35, yaw: -0.15 }),
];

/**
 * Visible depth window around the focus point, as multiples of the focus distance:
 * [near-in start, near-in end] and [far-out start, far-out end]. The thread dissolves
 * before it can pass close to the lens or converge on the horizon behind the headings.
 */
export const FADE = { near: [0.7, 1], far: [1.2, 1.9] } as const;

/**
 * Screen framing by viewport aspect. On wide screens the knot sits in the free right
 * margin below the chapter rail (text scrims would otherwise dim it behind the beat
 * columns); on narrow screens the text spans the width, so it sits low. The subject (the
 * pose target) is moved with a lens shift (fractions of the viewport), which
 * keeps the perspective itself unchanged. The field of view widens on portrait screens so
 * the thread's weave stays in frame.
 */
export const FRAMING = {
  portrait: { aspect: 0.6, minHorizontalFov: 36, shiftX: 0, shiftY: 0.2 },
  landscape: { aspect: 1.4, fov: 36, shiftX: 0.36, shiftY: 0.24 },
} as const;
