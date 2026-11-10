/**
 * Deterministic camera sampling: section-space progress → camera pose.
 *
 * Pose k is held exactly when the viewport centre is at the middle of section k
 * (progress k + 0.5). Between consecutive midpoints the pose is interpolated with
 * smoothstep, so the motion is continuous (no jump at section boundaries) and eases into
 * and out of each pose. Before the first midpoint and after the last, the end poses hold.
 *
 * Reduced motion ("discrete"): the pose of the section under the viewport centre, with no
 * interpolation, so the camera changes only when the section changes.
 */
import { FRAMING, type CameraPose, type Vec3 } from '../content/cameraPath.ts';

export interface SampledPose {
  position: Vec3;
  target: Vec3;
  /** Index of the pose (discrete) or the pair being blended, for change detection. */
  key: string;
}

// Exact at both ends (t = 0 gives a, t = 1 gives b), so held poses are bit-for-bit stable.
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];
const smoothstep = (t: number) => t * t * (3 - 2 * t);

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
    const pose = poses[index] as CameraPose;
    return { position: pose.position, target: pose.target, key: `pose-${index}` };
  }

  // Shift so pose k sits at k (its section's midpoint), then clamp to the ends.
  const x = Math.min(count - 1, Math.max(0, p - 0.5));
  const index = Math.min(count - 2, Math.floor(x));
  if (count === 1 || index < 0) {
    const pose = poses[0] as CameraPose;
    return { position: pose.position, target: pose.target, key: 'pose-0' };
  }
  const from = poses[index] as CameraPose;
  const to = poses[index + 1] as CameraPose;
  const t = smoothstep(x - index);
  return {
    position: lerp3(from.position, to.position, t),
    target: lerp3(from.target, to.target, t),
    key: `blend-${index}-${t.toFixed(4)}`,
  };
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
 * Framing for a viewport aspect (width / height), blended smoothly between the portrait
 * and landscape settings so no window size produces a jump.
 */
export function frameForAspect(aspect: number): Framing {
  const { portrait, landscape } = FRAMING;
  const safe = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const t = smoothstep(
    Math.min(1, Math.max(0, (safe - portrait.aspect) / (landscape.aspect - portrait.aspect))),
  );
  // Narrow screens: widen the vertical FOV until the horizontal FOV reaches the minimum.
  const fitFov = (2 * Math.atan(Math.tan((portrait.minHorizontalFov / 2) * DEG) / safe)) / DEG;
  return {
    fov: lerp(Math.max(landscape.fov, fitFov), landscape.fov, t),
    shiftX: lerp(portrait.shiftX, landscape.shiftX, t),
    shiftY: lerp(portrait.shiftY, landscape.shiftY, t),
  };
}
