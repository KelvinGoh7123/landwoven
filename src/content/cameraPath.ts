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

/** A fade over camera progress: [start, end]. */
export type ProgressWindow = readonly [number, number];

/**
 * A fade keyed to a palette change instead of camera progress: the top of section
 * `boundary`, where the page's palette changes (Phase 6H, HANDOVER).
 */
export interface BoundaryFade {
  boundary: number;
}

/** When a chapter environment fades in and out. */
export interface SceneWindow {
  in: ProgressWindow | BoundaryFade;
  out: ProgressWindow | BoundaryFade;
}

export interface CameraWaypoint {
  position: Vec3;
  target: Vec3;
  /** Overrides the default fade window (FADE scaled by the camera-target distance). */
  fade?: FadeWindow;
}

/**
 * Where in its section a camera station is held (Phase 7A, engine/cameraJourney.ts):
 * - `'middle'`: when the reading line is at the middle of the section (every pose before
 *   Phase 7A, and still the default).
 * - `{ element, fallback, offset? }`: when the reading line reaches the top of the story
 *   element with this id (a beat, a discovery, a plate), so the camera arrives with the
 *   text that names what it shows. `offset` (Phase 7B) moves the point down the element by
 *   that fraction of its height (0 top, 1 bottom). `fallback` (a fraction of the section,
 *   0–1) is used until the layout has been measured, or if the element is missing.
 */
export type CameraMilestone = 'middle' | { element: string; fallback: number; offset?: number };

/**
 * An additional held viewpoint within a chapter (Phase 7A foundation for the Extended
 * Thread Route). Used by Penang (Phase 7B, `PENANG_STATIONS`), Kuala Lumpur (Phase 7C,
 * `KL_STATIONS`) and Perak (Phase 7D, `PERAK_STATIONS`).
 */
export interface CameraStation extends CameraWaypoint {
  milestone: CameraMilestone;
  /** Shapes the flight from this station to the next keyframe (passed half way). */
  via?: CameraWaypoint;
  /** The station on portrait screens, blended in by the portrait factor; desktop if absent. */
  portrait?: CameraWaypoint;
  /**
   * Phase 7B: under reduced motion on desktop, shown as a still (a cut, never a flight)
   * from its milestone; otherwise reduced motion keeps the primary viewpoint.
   */
  still?: boolean;
  /**
   * Phase 7B: for a section's last station. Its flight out of the section is blended,
   * progressively, into the flight the section's primary pose would have taken, and has
   * fully rejoined it at the section's end, so from the next section's start the camera is
   * exactly the journey without stations (the next chapter's arrival is unchanged).
   */
  rejoin?: boolean;
}

export interface CameraPose extends CameraWaypoint {
  /** Story section id this pose belongs to. */
  section: string;
  /**
   * Optional point the camera passes through on its way to the next section's first
   * keyframe, reached half way through that flight (with one station per section, exactly
   * at the boundary between the two sections). It shapes the path; it is never held.
   */
  via?: CameraWaypoint;
  /**
   * Phase 7A: where the pose (the section's primary viewpoint) is held; 'middle' if absent.
   * Reduced motion and tiers without camera travel hold only primary viewpoints.
   */
  milestone?: CameraMilestone;
  /** Phase 7A: further stations within the section, travelled through in milestone order. */
  stations?: readonly CameraStation[];
}

/** Depth (z) of each chapter knot along the thread. */
export const KNOT_DEPTHS = { penang: -10, perak: -22, 'kuala-lumpur': -34 } as const;

export const THREAD_DEPTH = { start: 8, end: -48 } as const;

/**
 * The thread's meander, shared by threadPoint and the thread shader (Phase 6I.2, which
 * rebuilds the plies on the GPU to taper them where the hero's SVG thread hands over):
 * x = sin(z·x1 + x1Phase)·x1Amp + sin(z·x2)·x2Amp, y = y0 + sin(z·y1 + y1Phase)·y1Amp.
 */
export const THREAD_WEAVE = {
  x1: 0.21,
  x1Phase: 0.4,
  x1Amp: 1.5,
  x2: 0.53,
  x2Amp: 0.35,
  y0: -1.6,
  y1: 0.17,
  y1Phase: 1.1,
  y1Amp: 0.35,
} as const;

/** The thread's centre line at depth z: two layered sine weaves read as hand-drawn, not mechanical. */
export function threadPoint(z: number): Vec3 {
  const w = THREAD_WEAVE;
  return [
    Math.sin(z * w.x1 + w.x1Phase) * w.x1Amp + Math.sin(z * w.x2) * w.x2Amp,
    w.y0 + Math.sin(z * w.y1 + w.y1Phase) * w.y1Amp,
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
   *
   * On portrait screens (Phase 6H) it is gone by 1.1 (`portraitOut`, blended in by the
   * portrait factor). There the Stage is hidden until the Penang palette, so only the
   * arcade's exit would ever be seen, crossing the Penang numeral and title; now the
   * street is clear when the Stage fades in.
   *
   * On desktop (Phase 6I.2) the entrance is later (`desktopIn`, blended out by the
   * portrait factor): the 3D thread now stays joined to the hero's SVG thread over the
   * first part of the scroll, so the first arches wait until that handover has let go,
   * clear of the chapter rail. It is complete by 0.9, which every desktop reaches by 0.75
   * of a screen of scroll, so the journey from there on is unchanged; the portrait timing
   * is unchanged.
   */
  visible: {
    in: [0.55, 0.85],
    desktopIn: [0.72, 0.9],
    out: [1.15, 1.42],
    portraitOut: [0.95, 1.1],
  },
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

/**
 * Kuala Lumpur → epilogue (Phase 6H): the camera draws back and up over the city before
 * it turns down to the epilogue's overview, passing here at the section boundary. Rising
 * straight from the close Kuala Lumpur view swung the view fastest (about 7°/100px at
 * 1440px) while the discoveries were being read; this keeps the village and skyline
 * composed through them and turns once the camera is far enough away to turn gently
 * (about 2.7°/100px).
 */
const KL_DEPARTURE: CameraWaypoint = {
  // Phase 6I.3: from the lower, city-facing arrival, the camera passes closer to the
  // thread and keeps looking on towards the skyline, so the turn stays as gentle.
  position: [4, 24, -20],
  target: [threadPoint(-42)[0], threadPoint(-42)[1] + 2, -42],
};

/**
 * Kuala Lumpur's desktop arrival (Phase 6I.3): the camera stands lower, further back and
 * turned towards the city, orbiting a point half a unit above the knot, and looks a
 * little upwards (its target lifted by `tilt`), so the kampung sits in the foreground,
 * clear of the text column, with the skyline rising behind it and its crowns inside the
 * frame.
 */
const KL_ARRIVAL = { distance: 7, pitch: 0.24, yaw: 0.3, lift: 0.5, tilt: 0.7 } as const;
const KL_POSE: CameraPose = (() => {
  const [x, y, z] = threadPoint(KNOT_DEPTHS['kuala-lumpur']);
  const pose = orbit('kuala-lumpur', [x, y + KL_ARRIVAL.lift, z], KL_ARRIVAL);
  return { ...pose, target: [x, y + KL_ARRIVAL.lift + KL_ARRIVAL.tilt, z] };
})();

/**
 * Chapter-to-chapter handover (Phase 6H): the outgoing world, then the gold thread alone,
 * then the palette change, then the incoming world. The thread is never faded here (only
 * by distance), so it carries the reader between places.
 *
 * Both fades are measured in screens from the palette change (the top of the incoming
 * chapter, where the middle of the screen crosses into it), so they hold at every
 * screen size and text size:
 * - `out`: the outgoing world dissolves from the first to the second distance before
 *   the change (desktop, portrait; blended by the portrait factor). It is gone before
 *   the camera passes close to it and before the palette changes.
 * - `rise`: the incoming world rises over this distance after the change on desktop. On
 *   portrait screens it completes exactly at the chapter's arrival (its top under the
 *   header, where a chapter link lands), so each establishing view is whole from the
 *   start of its hold.
 * - `fallback`: the same as fractions of a section, before the layout has been measured.
 */
export const HANDOVER = {
  out: { desktop: [0.9, 0.2], portrait: [1.05, 0.4] },
  rise: 0.65,
  fallback: { out: [0.28, 0.06], rise: 0.2 },
} as const;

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
 * Penang's travelling camera (Phase 7B proof of concept, approved for the feature branch
 * only). After the unchanged architectural arrival (the primary pose, State A):
 * - State B, the five-foot way: during the text-free passage after the opening plate, the
 *   camera descends to the kerb of the far row, at about eye height (2 m at the street's
 *   scale of about 4 m to a unit), just outside the pillar line, and looks down the street
 *   (Phase 7B.1): the colonnade recedes in one-point perspective, with lamplit transoms in
 *   the walkway's shade, and the thread and the Penang knot lead on to the right. It stays
 *   outside the walkway (0.38 deep) and 0.3 clear of the row (penangJourney.test.ts).
 * - State C, heritage detail: B travels on along the street, so the camera keeps moving
 *   forwards, and when "Three features of the shophouse street" reaches the reading line it
 *   looks obliquely along the far row's five-foot way at about 1.5 units: the pillars and
 *   their capitals, framed shopfronts, louvred shutters in their reveals and the thread
 *   in the foreground, the three features the discoveries name. It does not drift: a
 *   drift kept the camera in the street longer and made the exit hurried (Phase 7B review,
 *   Alternative C). Holding C earlier was measured and rejected: without more scroll it
 *   only moves the rush from the exit into the B → C move.
 * - Exit: from C the camera lifts gently out of the street (`via`), never through or close to
 *   either row, and rejoins the original arrival-to-Perak flight (`rejoin`), exactly on
 *   it from Perak's start: Perak's arrival, deep links and the handover's fades are
 *   unchanged.
 * Portrait screens use slightly higher viewpoints (`portrait`): a phone's wide vertical
 * field of view exaggerates an eye-level view, and the text covers most of the frame.
 */
const PENANG_STATIONS: readonly CameraStation[] = [
  {
    // B: the five-foot way, held towards the end of the text-free passage.
    milestone: { element: 'penang-passage', offset: 0.7, fallback: 0.58 },
    position: [-1.55, -1.56, -7.6],
    target: [-1.1, -1.8, -13.8],
    fade: [0.2, 0.45, 7, 12],
    portrait: {
      position: [-1.4, -1.42, -7.3],
      target: [-1.55, -1.76, -13.6],
      fade: [0.3, 0.6, 7, 12],
    },
  },
  {
    // C: heritage detail, as the discoveries begin; then the exit.
    milestone: { element: 'penang-features-heading', fallback: 0.68 },
    still: true,
    position: [-0.85, -1.45, -10.2],
    target: [-2.0, -1.92, -12.9],
    fade: [0.3, 0.6, 6, 10],
    portrait: {
      position: [-0.75, -1.32, -9.9],
      target: [-1.95, -1.68, -12.7],
      fade: [0.3, 0.6, 5.5, 9],
    },
    // Exit: lifts out of the street in front of the near row's end, keeping clear of every
    // shophouse (penangJourney.test.ts), and rejoins the arrival's original flight to
    // Perak by the end of the chapter, so Perak's arrival is exactly as on main.
    via: { position: [0.2, -0.2, -10.75], target: [-1.2, -1.8, -14] },
    rejoin: true,
  },
];

/**
 * Kuala Lumpur's travelling camera (Phase 7C, Kampung at Dusk → Between Two Worlds → The
 * City Awakens). After the unchanged arrival (the primary pose, State A):
 * - State B, between two worlds: during the text-free passage after the opening plate, the
 *   camera comes down to about 1.75 units above the ground (just over the house roofs) on
 *   the thread's side of the kampung, and looks across the roofs to the towers. The
 *   houses stand in the foreground at their own scale, the towers loom behind them and
 *   the thread curves in from the lower right between the houses towards the city. It
 *   keeps about 5 units from the nearest house, so their simplified forms never fill
 *   the frame (klJourney.test.ts).
 * - State C, the city awakens: when "Three discoveries from Kampung Baru" reaches the
 *   reading line, the camera has risen from B and drawn back a little: closer to the
 *   city than the arrival, the towers rise to the top of the frame over the kampung's
 *   roofs, with the thread sweeping in from the lower right towards them. Night has
 *   fallen by then (environmentalMotion.ts, `klNightfall`).
 * - Exit: from C the camera rises over the thread's side of the kampung (`via`) and
 *   rejoins the arrival's original flight to the epilogue (`rejoin`), exactly on it from
 *   the epilogue's start: the epilogue's arrival, deep links and the handover's fades are
 *   unchanged.
 * Portrait screens use their own viewpoints (`portrait`): their narrow horizontal view
 * would otherwise lose the kampung, and at C the discoveries cover the lower half of
 * the screen, so the camera looks down onto the thread and the village and raises the
 * skyline into the upper half.
 */
const KL_STATIONS: readonly CameraStation[] = [
  {
    // B: between two worlds, held towards the end of the text-free passage.
    milestone: { element: 'kuala-lumpur-passage', offset: 0.7, fallback: 0.64 },
    position: [1.18, -0.14, -30.84],
    target: [-1.07, -0.62, -38.5],
    fade: [1.2, 2.2, 14, 20],
    portrait: {
      position: [1, -0.05, -32],
      target: [-3.2, -1.4, -37],
      fade: [1.2, 2.2, 14, 20],
    },
  },
  {
    // C: the city awakens, as the discoveries begin; then the exit.
    milestone: { element: 'kuala-lumpur-features-heading', fallback: 0.71 },
    still: true,
    position: [2.15, 0.98, -29.61],
    target: [-1.03, -0.87, -36.72],
    fade: [1.5, 3, 14, 20],
    portrait: {
      position: [0.6, 1.4, -31],
      target: [-2.01, -0.8, -37.11],
      fade: [1.5, 3, 14, 20],
    },
    // Exit: rises over the thread's side of the kampung, turning gently from the skyline
    // towards the departure, and rejoins the arrival's original flight to the epilogue by
    // the end of the chapter (klJourney.test.ts).
    via: { position: [3, 9, -28], target: [-1.2, 0, -42] },
    rejoin: true,
  },
];

/**
 * Perak's geological-scale viewpoint (Phase 7D proof of concept, State B). After the
 * unchanged arrival (the primary pose, State A, held as on main, where Beats 01 and 02
 * are read on wide screens), the camera comes down to under a unit above the valley
 * floor on the thread's side of the valley and looks along it rather than down onto it:
 * the limestone massifs (Phase 8C.2) rise above the eye line in several depth layers, with
 * the ranges behind them and the thread and the Perak knot running down the valley on the
 * right. It faces the massifs' lit cliffs. Phase 8C.2 brought it a little closer and lower
 * (from [5.5, -1.4, -16.5]), so the great massif's cliffs tower over the eye while the
 * knot stays in the right of the frame, clear of the corner; on portrait screens it looks
 * further across the valley (from [2.5, -0.8, -17]), so the massifs hold the frame
 * between the text blocks and the thread no longer fills it. The primary pose is already held at the Beats
 * 01/02 row on wide screens (holding it earlier would change the arrival's timing), so B
 * is reached in a short, text-free landscape reveal between Beat 02 and Beat 03
 * (`#perak-passage`, Phase 7D.1B; half a screen, 0.4 on phones, and only while the
 * camera travels), held towards its end, so the low view is established before Beat 03
 * and its photograph arrive. It keeps clear of every massif and of the ground
 * (perakJourney.test.ts).
 * - Exit: from B the camera rejoins the arrival's original flight to Kuala Lumpur
 *   (`rejoin`), exactly on it from Kuala Lumpur's start: the handover's fades, Kuala
 *   Lumpur's arrival and deep links are unchanged.
 * - Not a reduced-motion still: reduced motion keeps the arrival composition.
 * Portrait screens look a little higher and up the valley (`portrait`): at eye level a
 * phone's tall view would be mostly floor, and the text covers its lower half.
 */
const PERAK_STATIONS: readonly CameraStation[] = [
  {
    milestone: { element: 'perak-passage', offset: 0.75, fallback: 0.64 },
    position: [5.3, -1.45, -16.7],
    target: [-3.6, -1.6, -31.5],
    fade: [0.8, 1.6, 14, 22],
    portrait: {
      position: [2.4, -1.0, -17.2],
      target: [-1.2, -0.5, -28.6],
      fade: [0.8, 1.6, 14, 22],
    },
    rejoin: true,
  },
];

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
  {
    ...orbit('penang', threadPoint(KNOT_DEPTHS.penang), { distance: 5.5, pitch: 0.42, yaw: 0.85 }),
    stations: PENANG_STATIONS,
  },
  {
    // Phase 8C.2: a little further back and lower (from distance 5.5, pitch 0.5), so the
    // massifs stand whole in the frame beside the opening, over less empty slope.
    ...orbit('perak', threadPoint(KNOT_DEPTHS.perak), { distance: 6.4, pitch: 0.34, yaw: 1.05 }),
    stations: PERAK_STATIONS,
  },
  {
    ...KL_POSE,
    via: KL_DEPARTURE,
    stations: KL_STATIONS,
  },
  orbit('epilogue', threadPoint(-22), { distance: 56, pitch: 1.35, yaw: -0.15 }),
];

/**
 * Portrait establishing compositions (Phase 6F). On portrait screens, where the text
 * spans the width, each chapter opens on its own establishing view, framed in the clear
 * window between the chapter title and its introduction (layout.css, "cinematic chapter
 * opening"). The desktop poses above are never changed: these blend in only as the
 * screen turns portrait (engine/cameraPath.ts, `portraitFactor`).
 *
 * - `aspect`: fully portrait at or below `full`, unchanged (desktop) at or above `none`.
 * - `shiftY`: the portrait lens shift. The subject sits in the window, mid-screen,
 *   rather than low behind the text (FRAMING.portrait.shiftY).
 * - `holdUntil`: the camera reaches a chapter's pose as its opening fills the screen and
 *   holds it until this fraction of the chapter, then flies on (engine/cameraTimeline.ts).
 * - `orbits`: each chapter's establishing orbit, around a focus offset from its knot.
 *   - Penang: a view down the street, both shophouse rows receding (the five-foot way,
 *     shutters and roofs of the main row towards the camera), the thread running along
 *     the street to its knot.
 *   - Perak: limestone massifs on the valley floor against the granite ranges, with the
 *     thread across the foreground.
 *   - Kuala Lumpur: Kampung Baru's houses in the window and the towers rising behind.
 */
export interface PortraitOrbit {
  distance: number;
  pitch: number;
  yaw: number;
  /** Focus offset from the chapter knot (world units). */
  offset: Vec3;
  /**
   * Depth-fade window. The default (FADE, scaled by the focus distance) dissolves
   * everything nearer than the focus; these views stand further back and look beyond the
   * knot, so that would dissolve the knot, the near shophouses and the foreground thread.
   * Here the knot and the scene stay whole, and the thread dissolves only as it nears the
   * lens, before it can run behind the introduction.
   */
  fade: FadeWindow;
}

const PORTRAIT_ORBITS: Readonly<Record<string, PortraitOrbit>> = {
  penang: {
    distance: 7.5,
    pitch: 0.36,
    yaw: 0.35,
    offset: [-0.4, 0.2, -2],
    fade: [3.2, 5, 9, 14.3],
  },
  perak: { distance: 8, pitch: 0.35, yaw: 0.9, offset: [-3, 0.5, -5], fade: [4, 6, 9.6, 15.2] },
  'kuala-lumpur': {
    distance: 8,
    pitch: 0.42,
    yaw: 0.8,
    offset: [-2.5, 0.6, -3],
    fade: [4, 6, 9.6, 15.2],
  },
};

export const PORTRAIT_COMPOSITION = {
  aspect: { full: 0.75, none: 1 },
  shiftY: 0,
  holdUntil: 0.5,
  orbits: PORTRAIT_ORBITS,
} as const;

/**
 * The portrait camera poses: each chapter's establishing orbit, and the desktop pose
 * (unchanged, with its `via` waypoint) for every other section.
 */
export const portraitCameraPoses: readonly CameraPose[] = cameraPoses.map((pose) => {
  const portrait = PORTRAIT_COMPOSITION.orbits[pose.section];
  if (!portrait) return pose;
  const [x, y, z] = pose.target;
  const [dx, dy, dz] = portrait.offset;
  return { ...orbit(pose.section, [x + dx, y + dy, z + dz], portrait), fade: portrait.fade };
});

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
