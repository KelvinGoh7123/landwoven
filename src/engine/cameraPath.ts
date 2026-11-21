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
 */
import {
  cameraPoses,
  FADE,
  FRAMING,
  PORTRAIT_COMPOSITION,
  portraitCameraPoses,
  THRESHOLD,
  type CameraPose,
  type CameraWaypoint,
  type FadeWindow,
  type Vec3,
} from '../content/cameraPath.ts';
import { KL_CITY } from '../content/kualaLumpur.ts';
import { PENANG_STREET } from '../content/penang.ts';
import { PERAK_LANDSCAPE } from '../content/perak.ts';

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

const held = (pose: CameraPose, key: string): SampledPose => ({
  position: pose.position,
  target: pose.target,
  fade: fadeFor(pose),
  key,
});

export function sampleCamera(
  progress: number,
  poses: readonly CameraPose[],
  options: { discrete?: boolean } = {},
): SampledPose {
  const count = poses.length;
  if (count === 0) throw new Error('sampleCamera needs at least one pose');
  const p = Number.isFinite(progress) ? progress : 0;

  if (options.discrete) {
    const index = Math.min(count - 1, Math.max(0, Math.floor(p)));
    return held(poses[index] as CameraPose, `pose-${index}`);
  }

  // Shift so pose k sits at k (its section's midpoint), then clamp to the ends.
  const x = Math.min(count - 1, Math.max(0, p - 0.5));
  const index = Math.min(count - 2, Math.floor(x));
  if (count === 1 || index < 0) return held(poses[0] as CameraPose, 'pose-0');
  const from = poses[index] as CameraPose;
  const to = poses[index + 1] as CameraPose;
  const t = smoothstep(x - index);
  const via = from.via;
  return {
    position: blend(from.position, to.position, t, via?.position),
    target: blend(from.target, to.target, t, via?.target),
    fade: ordered(blend(fadeFor(from), fadeFor(to), t, via && fadeFor(via))),
    key: `blend-${index}-${t.toFixed(4)}`,
  };
}

type VisibleWindow = { in: readonly [number, number]; out: readonly [number, number] };

/** Smooth 0 → 1 → 0 ramp over a progress window. */
function rangeVisibility(progress: number, { in: fadeIn, out: fadeOut }: VisibleWindow) {
  const ramp = (edge0: number, edge1: number) =>
    smoothstep(Math.min(1, Math.max(0, (progress - edge0) / (edge1 - edge0))));
  return ramp(fadeIn[0], fadeIn[1]) * (1 - ramp(fadeOut[0], fadeOut[1]));
}

/**
 * Opacity of the hero → Penang threshold arcade at a scroll position (0 to 1). Always 0
 * in discrete (reduced-motion) mode, where the camera only holds section poses.
 */
export function thresholdVisibility(progress: number, discrete = false): number {
  if (discrete || !Number.isFinite(progress)) return 0;
  return rangeVisibility(progress, THRESHOLD.visible);
}

/**
 * Opacity of the Penang street (0 to 1): it rises while the camera crosses the threshold,
 * holds through the chapter and dissolves on the way to Perak. In discrete
 * (reduced-motion) mode it is simply shown for the Penang section and hidden otherwise.
 */
export function penangVisibility(progress: number, discrete = false): number {
  if (!Number.isFinite(progress)) return 0;
  if (discrete) return Math.floor(progress) === 1 ? 1 : 0;
  return rangeVisibility(progress, PENANG_STREET.visible);
}

/**
 * Opacity of the Perak valley (0 to 1): it rises as the camera leaves the Penang street,
 * holds through the chapter and dissolves on the way to Kuala Lumpur. In discrete
 * (reduced-motion) mode it is shown for the Perak section and hidden otherwise.
 */
export function perakVisibility(progress: number, discrete = false): number {
  if (!Number.isFinite(progress)) return 0;
  if (discrete) return Math.floor(progress) === 2 ? 1 : 0;
  return rangeVisibility(progress, PERAK_LANDSCAPE.visible);
}

/**
 * Opacity of the Kuala Lumpur village and skyline (0 to 1): it rises as the camera
 * leaves the Perak valley, holds through the chapter and dissolves as the camera rises
 * towards the epilogue. In discrete (reduced-motion) mode it is shown for the Kuala
 * Lumpur section and hidden otherwise.
 */
export function klVisibility(progress: number, discrete = false): number {
  if (!Number.isFinite(progress)) return 0;
  if (discrete) return Math.floor(progress) === 3 ? 1 : 0;
  return rangeVisibility(progress, KL_CITY.visible);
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

/**
 * The camera poses for a composition factor (viewportComposition): the desktop poses
 * (the very same array) at 0, otherwise each chapter pose blended towards its portrait
 * establishing orbit. Waypoints, the hero and the epilogue are the desktop ones.
 */
export function posesForComposition(factor: number): readonly CameraPose[] {
  if (!(factor > 0)) return cameraPoses;
  return cameraPoses.map((pose, index) => {
    const portrait = portraitCameraPoses[index] ?? pose;
    if (portrait === pose) return pose;
    return {
      ...pose,
      position: blend(pose.position, portrait.position, factor),
      target: blend(pose.target, portrait.target, factor),
      fade: blend(fadeFor(pose), fadeFor(portrait), factor),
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
