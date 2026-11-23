/**
 * Deterministic camera sampling: section-space progress → camera pose.
 *
 * Pose k is held exactly when the viewport centre is at the middle of section k
 * (progress k + 0.5). Between consecutive midpoints the pose is interpolated with
 * smoothstep, so the motion is continuous (no jump at section boundaries) and eases into
 * and out of each pose. Before the first midpoint and after the last, the end poses hold.
 *
 * A pose may carry a `via` waypoint: the blend to the next pose then follows a quadratic
 * Bézier that passes exactly through it at the section boundary (eased progress 0.5), so
 * the camera sweeps through a point without stopping there.
 *
 * Each sample also carries its depth-fade window, blended the same way, so the fade is as
 * deterministic as the camera.
 *
 * Reduced motion ("discrete"): the pose of the section under the viewport centre, with no
 * interpolation and no waypoints, so the camera changes only when the section changes.
 *
 * Phase 7A: the poses become journey keyframes (cameraJourney.ts), so a chapter can later
 * hold several stations, each at a story milestone. With one pose per section (today's
 * journey) the keyframes sit exactly where the poses always have, and every sample is
 * unchanged.
 */
import {
  cameraPoses,
  FADE,
  FRAMING,
  HANDOVER,
  PORTRAIT_COMPOSITION,
  portraitCameraPoses,
  THRESHOLD,
  type BoundaryFade,
  type CameraPose,
  type CameraWaypoint,
  type FadeWindow,
  type ProgressWindow,
  type SceneWindow,
  type Vec3,
} from '../content/cameraPath.ts';
import { KL_CITY } from '../content/kualaLumpur.ts';
import { PENANG_STREET } from '../content/penang.ts';
import { PERAK_LANDSCAPE } from '../content/perak.ts';
import { journeyKeyframes, milestoneAt, segmentAt, type JourneyOptions } from './cameraJourney.ts';
import type { ScrollLayout } from './scrollStore.ts';

export interface SampledPose {
  position: Vec3;
  target: Vec3;
  fade: FadeWindow;
  /** Index of the pose (discrete) or the pair being blended, for change detection. */
  key: string;
}

// Exact at both ends (t = 0 gives a, t = 1 gives b), so held poses are bit-for-bit stable.
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const smoothstep = (t: number) => t * t * (3 - 2 * t);

type Tuple = readonly number[];

/** Linear blend, or a quadratic Bézier passing through `via` at t = 0.5. */
function blend<T extends Tuple>(a: T, b: T, t: number, via?: T): T {
  return a.map((start, i) => {
    const end = b[i] as number;
    if (!via) return lerp(start, end, t);
    // Control point chosen so the curve passes through `via` at t = 0.5.
    const control = 2 * (via[i] as number) - (start + end) / 2;
    const u = 1 - t;
    // Exact at the ends: t = 0 gives start, t = 1 gives end.
    if (t === 0) return start;
    if (t === 1) return end;
    return u * u * start + 2 * u * t * control + t * t * end;
  }) as unknown as T;
}

const distance = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** The waypoint's own fade window, or FADE scaled by its camera-target distance. */
export function fadeFor(point: CameraWaypoint): FadeWindow {
  if (point.fade) return point.fade;
  const d = distance(point.position, point.target);
  return [d * FADE.near[0], d * FADE.near[1], d * FADE.far[0], d * FADE.far[1]];
}

/** Keeps every edge pair ordered so the shader's smoothsteps are always well defined. */
function ordered([a, b, c, d]: FadeWindow): FadeWindow {
  const nearEnd = Math.max(b, a + 0.01);
  const farStart = Math.max(c, nearEnd);
  return [a, nearEnd, farStart, Math.max(d, farStart + 0.01)];
}

/** The last `still` station of section `index` whose milestone (shifted) is at or before x. */
function stillAt(
  poses: readonly CameraPose[],
  index: number,
  x: number,
  milestones: JourneyOptions['milestones'],
): { point: CameraWaypoint; key: string } | null {
  let best: { point: CameraWaypoint; key: string; at: number } | null = null;
  for (const [i, station] of ((poses[index] as CameraPose).stations ?? []).entries()) {
    if (!station.still) continue;
    const at = milestoneAt(station.milestone, index, milestones);
    if (Number.isFinite(at) && at <= x && (!best || at >= best.at)) {
      best = { point: station, key: `still-${index}-${i}`, at };
    }
  }
  return best;
}

const held = (pose: CameraPose, key: string): SampledPose => ({
  position: pose.position,
  target: pose.target,
  fade: fadeFor(pose),
  key,
});

export function sampleCamera(
  progress: number,
  poses: readonly CameraPose[],
  options: { discrete?: boolean; stills?: boolean } & JourneyOptions = {},
): SampledPose {
  const count = poses.length;
  if (count === 0) throw new Error('sampleCamera needs at least one pose');
  const p = Number.isFinite(progress) ? progress : 0;

  // Reduced motion holds each section's primary pose, never a station.
  if (options.discrete) {
    const index = Math.min(count - 1, Math.max(0, Math.floor(p)));
    // Phase 7B: with `stills`, a station marked `still` replaces the primary viewpoint, as
    // a cut without movement, once its milestone is reached.
    if (options.stills) {
      const still = stillAt(poses, index, p - 0.5, options.milestones);
      if (still) return held({ ...(poses[index] as CameraPose), ...still.point }, still.key);
    }
    return held(poses[index] as CameraPose, `pose-${index}`);
  }

  const keyframes = cachedKeyframes(poses, options);
  const first = keyframes[0] as (typeof keyframes)[number];
  if (keyframes.length === 1) return held(first.point as CameraPose, 'pose-0');
  // Shift so a pose held at its section's middle sits at k, then clamp to the ends.
  const x = Math.min((keyframes.at(-1) as typeof first).at, Math.max(first.at, p - 0.5));
  const index = segmentAt(keyframes, x);
  const from = keyframes[index] as typeof first;
  const to = keyframes[index + 1] as typeof first;
  const t = smoothstep((x - from.at) / (to.at - from.at));
  const rejoin = from.rejoin;
  if (!rejoin)
    return { ...flight(from.point, to.point, t, from.via), key: `blend-${index}-${t.toFixed(4)}` };
  // Phase 7B: a rejoining station leaves on the flight the section's primary pose would
  // have taken (same arithmetic as without stations) and is exactly on it from the
  // section's end. Until then it flies (eased, through its `via`) to where that flight
  // will be at the end, blended into it by the same easing: it leaves the station at rest
  // and meets the original flight with the original's velocity. Scroll position only.
  const original = (at: number) =>
    flight(rejoin.point, to.point, smoothstep((at - rejoin.at) / (to.at - rejoin.at)), rejoin.via);
  const end = Math.min(rejoin.end, to.at);
  if (x >= end) return { ...original(x), key: `rejoined-${index}-${x.toFixed(5)}` };
  const s = smoothstep((x - from.at) / (end - from.at));
  const own = flight(from.point, original(end), s, from.via);
  const now = original(x);
  return {
    position: blend(own.position, now.position, s),
    target: blend(own.target, now.target, s),
    fade: ordered(blend(own.fade, now.fade, s)),
    key: `rejoin-${index}-${x.toFixed(5)}`,
  };
}

/** The flight between two keyframes at eased t (optionally through `via`). */
function flight(
  a: CameraWaypoint,
  b: CameraWaypoint,
  t: number,
  via?: CameraWaypoint,
): Omit<SampledPose, 'key'> {
  return {
    position: blend(a.position, b.position, t, via?.position),
    target: blend(a.target, b.target, t, via?.target),
    fade: ordered(blend(fadeFor(a), fadeFor(b), t, via && fadeFor(via))),
  };
}

/**
 * The keyframes for the last poses, milestones and travel setting asked for. A scroll
 * event samples the same journey many times, so it is rebuilt only when one changes.
 */
let cache: {
  poses: readonly CameraPose[];
  milestones: JourneyOptions['milestones'];
  travel: boolean;
  keyframes: ReturnType<typeof journeyKeyframes>;
} | null = null;
function cachedKeyframes(
  poses: readonly CameraPose[],
  { milestones, travel = true }: JourneyOptions,
) {
  if (cache?.poses !== poses || cache.milestones !== milestones || cache.travel !== travel) {
    cache = {
      poses,
      milestones,
      travel,
      keyframes: journeyKeyframes(poses, { milestones, travel }),
    };
  }
  return cache.keyframes;
}

/** Smooth 0 → 1 ramp of `value` over [edge0, edge1] (either order of edges is fine). */
function ramp(value: number, edge0: number, edge1: number): number {
  return smoothstep(Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0))));
}

/** Where a scene is on the journey: everything its visibility depends on. */
export interface SceneState {
  /** Camera progress (scrollStore, cameraTimeline.ts). */
  camera: number;
  /** Section progress (scrollStore). */
  section: number;
  /** The reading line (document px), with the measured layout it is timed against. */
  line?: number;
  layout?: ScrollLayout | null;
  /** The portrait composition factor (viewportComposition); 0 on desktop. */
  composition?: number;
}

const isBoundary = (fade: ProgressWindow | BoundaryFade): fade is BoundaryFade =>
  'boundary' in fade;

/** The measured layout, when it is usable for this boundary. */
function measured(state: SceneState, boundary: number) {
  const { line, layout } = state;
  const top = layout?.tops[boundary];
  if (!layout || top === undefined || !Number.isFinite(line) || !(layout.viewport > 0)) {
    return null;
  }
  return { line: line as number, top, viewport: layout.viewport, layout };
}

/**
 * The outgoing world before a palette change (HANDOVER.out): fully shown until the first
 * distance before the change, gone by the second, in screens.
 */
function handOut(boundary: number, state: SceneState): number {
  const c = state.composition ?? 0;
  const at = measured(state, boundary);
  if (!at) {
    const [start, end] = HANDOVER.fallback.out;
    return 1 - ramp(state.section, boundary - start, boundary - end);
  }
  const { desktop, portrait } = HANDOVER.out;
  const start = lerp(desktop[0], portrait[0], c) * at.viewport;
  const end = lerp(desktop[1], portrait[1], c) * at.viewport;
  return 1 - ramp(at.line, at.top - start, at.top - end);
}

/**
 * The incoming world after a palette change: it rises over HANDOVER.rise screens on
 * desktop and, on portrait screens, completes exactly at the chapter's arrival.
 */
function handIn(boundary: number, state: SceneState): number {
  const c = state.composition ?? 0;
  const at = measured(state, boundary);
  if (!at) return ramp(state.section, boundary, boundary + HANDOVER.fallback.rise);
  const desktop = HANDOVER.rise * at.viewport;
  const arrival = at.layout.arrivals[boundary] ?? Number.NaN;
  const portrait = Number.isFinite(arrival) ? Math.max(1, arrival - at.top) : desktop;
  return ramp(at.line, at.top, at.top + lerp(desktop, portrait, c));
}

/**
 * Opacity of a chapter environment (0 to 1) from its SceneWindow: each fade over camera
 * progress, or around a palette change (HANDOVER), so a world never shares the screen
 * with its neighbour and never appears before its own palette.
 */
export function sceneVisibility(scene: SceneWindow, state: SceneState): number {
  if (!Number.isFinite(state.camera) || !Number.isFinite(state.section)) return 0;
  const fadeIn = isBoundary(scene.in)
    ? handIn(scene.in.boundary, state)
    : ramp(state.camera, scene.in[0], scene.in[1]);
  const fadeOut = isBoundary(scene.out)
    ? handOut(scene.out.boundary, state)
    : 1 - ramp(state.camera, scene.out[0], scene.out[1]);
  return fadeIn * fadeOut;
}

/**
 * Opacity of the hero → Penang threshold arcade at a camera progress (0 to 1). On
 * desktop it enters later (THRESHOLD.visible.desktopIn); on portrait screens
 * (`composition`) it keeps its earlier entrance and is gone before the Stage appears. Always 0
 * in discrete (reduced-motion) mode, where the camera only holds section poses.
 */
export function thresholdVisibility(progress: number, discrete = false, composition = 0): number {
  if (discrete || !Number.isFinite(progress)) return 0;
  const { in: fadeIn, desktopIn, out, portraitOut } = THRESHOLD.visible;
  return (
    ramp(
      progress,
      lerp(desktopIn[0], fadeIn[0], composition),
      lerp(desktopIn[1], fadeIn[1], composition),
    ) *
    (1 -
      ramp(
        progress,
        lerp(out[0], portraitOut[0], composition),
        lerp(out[1], portraitOut[1], composition),
      ))
  );
}

/** Discrete (reduced-motion) mode: a world is shown for its own section only. */
const discreteVisibility = (state: SceneState, section: number) =>
  Number.isFinite(state.section) && Math.floor(state.section) === section ? 1 : 0;

/**
 * Opacity of the Penang street (0 to 1): it rises while the camera crosses the threshold,
 * holds through the chapter and has dissolved before the palette changes to Perak's.
 */
export function penangVisibility(state: SceneState, discrete = false): number {
  return discrete ? discreteVisibility(state, 1) : sceneVisibility(PENANG_STREET.visible, state);
}

/**
 * Opacity of the Perak valley (0 to 1): it rises after the palette changes to Perak's,
 * holds through the chapter and has dissolved before the change to Kuala Lumpur's.
 */
export function perakVisibility(state: SceneState, discrete = false): number {
  return discrete ? discreteVisibility(state, 2) : sceneVisibility(PERAK_LANDSCAPE.visible, state);
}

/**
 * Opacity of the Kuala Lumpur village and skyline (0 to 1): it rises after the palette
 * changes to Kuala Lumpur's, holds through the chapter and dissolves as the camera rises
 * towards the epilogue.
 */
export function klVisibility(state: SceneState, discrete = false): number {
  return discrete ? discreteVisibility(state, 3) : sceneVisibility(KL_CITY.visible, state);
}

export interface Framing {
  /** Vertical field of view, degrees. */
  fov: number;
  /** Lens shift as fractions of the viewport (+x right, +y down). */
  shiftX: number;
  shiftY: number;
}

const DEG = Math.PI / 180;

/**
 * How portrait the screen is, for the establishing compositions (Phase 6F): 0 at and
 * above PORTRAIT_COMPOSITION.aspect.none (desktop, laptops, landscape tablets and phones:
 * exactly today's camera), 1 at and below .full (phones, portrait tablets), eased in
 * between so resizing or unfolding never jumps.
 */
export function portraitFactor(aspect: number): number {
  const { full, none } = PORTRAIT_COMPOSITION.aspect;
  if (!Number.isFinite(aspect) || aspect >= none) return 0;
  if (aspect <= full) return 1;
  return 1 - smoothstep((aspect - full) / (none - full));
}

/**
 * The composition factor for the current viewport: the portrait factor, below the 64rem
 * layout breakpoint only. Wider screens, a portrait iPad Pro included, keep the desktop
 * layout (text in a column beside the scene), so they keep the desktop camera too; the
 * camera and the cinematic opening (layout.css) always agree.
 */
export function viewportComposition(win: Window = window): number {
  const narrow = typeof win.matchMedia !== 'function' || win.matchMedia('(width < 64rem)').matches;
  return narrow ? portraitFactor(win.innerWidth / win.innerHeight) : 0;
}

/** A waypoint blended towards another by `factor` (position, target and fade window). */
function blendWaypoint(a: CameraWaypoint, b: CameraWaypoint, factor: number): CameraWaypoint {
  return {
    position: blend(a.position, b.position, factor),
    target: blend(a.target, b.target, factor),
    fade: blend(fadeFor(a), fadeFor(b), factor),
  };
}

/**
 * The camera poses for a composition factor (viewportComposition): the desktop poses
 * (the very same array) at 0, otherwise each chapter pose blended towards its portrait
 * establishing orbit. Waypoints, the hero and the epilogue are the desktop ones.
 */
export function posesForComposition(factor: number): readonly CameraPose[] {
  if (!(factor > 0)) return cameraPoses;
  return cameraPoses.map((pose, index) => {
    const portrait = portraitCameraPoses[index] ?? pose;
    // Phase 7A: a station with its own portrait viewpoint blends towards it the same way.
    const stations = pose.stations?.map((station) =>
      station.portrait
        ? { ...station, ...blendWaypoint(station, station.portrait, factor) }
        : station,
    );
    if (portrait === pose && !stations) return pose;
    return {
      ...pose,
      ...(portrait === pose ? {} : blendWaypoint(pose, portrait, factor)),
      ...(stations ? { stations } : {}),
    };
  });
}

/**
 * Framing for a viewport aspect (width / height), blended smoothly between the portrait
 * and landscape settings so no window size produces a jump. `composition`
 * (viewportComposition) moves the portrait lens shift towards the establishing
 * compositions' own; at 0 the framing is exactly as before.
 */
export function frameForAspect(aspect: number, composition = 0): Framing {
  const { portrait, landscape } = FRAMING;
  const safe = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const t = smoothstep(
    Math.min(1, Math.max(0, (safe - portrait.aspect) / (landscape.aspect - portrait.aspect))),
  );
  // Narrow screens: widen the vertical FOV until the horizontal FOV reaches the minimum.
  const fitFov = (2 * Math.atan(Math.tan((portrait.minHorizontalFov / 2) * DEG) / safe)) / DEG;
  const shiftY = lerp(portrait.shiftY, landscape.shiftY, t);
  // Portrait establishing compositions centre the subject in the opening's window.
  return {
    fov: lerp(Math.max(landscape.fov, fitFov), landscape.fov, t),
    shiftX: lerp(portrait.shiftX, landscape.shiftX, t),
    shiftY: composition > 0 ? lerp(shiftY, PORTRAIT_COMPOSITION.shiftY, composition) : shiftY,
  };
}
