/**
 * Camera journey keyframes (Phase 7A): the foundation for several held camera positions
 * within a chapter (the approved Extended Thread Route), without changing today's journey.
 *
 * The journey is a list of keyframes in camera progress (cameraTimeline.ts; section progress
 * on desktop). Each section contributes its primary pose, held at its milestone (the middle
 * of the section unless stated), and, where the camera travels, any extra stations, each
 * held when the reading line reaches a story element (CameraMilestone). The camera
 * eases between consecutive keyframes exactly as it always has between poses (smoothstep,
 * with an optional `via` waypoint), so with one keyframe per section (the compatibility
 * journey in content/cameraPath.ts, `cameraPoses`) every sample is bit-for-bit the
 * pre-Phase-7A one.
 *
 * Keyframes live in a shifted coordinate, `c = progress - 0.5`, so a pose held at the middle
 * of section k sits at exactly k. That keeps the arithmetic identical to the original
 * sampler (`(p - 0.5) - k`, divided by a span of exactly 1) and therefore exact.
 *
 * Safety:
 * - Milestones come from the measured layout (`ScrollLayout.milestones`, reading lines
 *   already mapped to camera progress) or their fallback, so the camera is a pure function
 *   of the scroll position and the layout: reverse scrolling retraces the path, and a
 *   resize, Back/Forward or orientation change re-measures rather than accumulating state.
 * - A station whose milestone falls outside its own section, or that does not come strictly
 *   after the previous keyframe, is dropped (the journey falls back towards the
 *   compatibility path) rather than producing a jump or a reversal.
 */
import type { CameraMilestone, CameraPose, CameraWaypoint } from '../content/cameraPath.ts';

export interface JourneyKeyframe {
  /** Shifted camera progress: progress - 0.5 (a pose at its section's middle sits at k). */
  at: number;
  point: CameraWaypoint;
  /** Waypoint passed half way to the next keyframe. */
  via?: CameraWaypoint;
  /** Index of the section this keyframe belongs to. */
  section: number;
  /** Whether this is the section's primary pose. */
  primary: boolean;
}

export interface JourneyOptions {
  /**
   * Measured milestones: story element id → camera progress at which the reading line
   * reaches the element's top (useScrollTracking.ts). Missing ids use their fallback.
   */
  milestones?: Readonly<Record<string, number>> | undefined;
  /** Whether extra stations are travelled through (QualitySettings.cameraTravel). */
  travel?: boolean | undefined;
}

/**
 * Margin kept between a measured milestone and its section's edges (a fraction of a
 * section), so keyframes of neighbouring sections can never meet and a flight never
 * collapses into a jump.
 */
export const EDGE_MARGIN = 0.02;
/** Smallest gap between keyframes within a section; a closer station is dropped. */
export const MIN_GAP = 0.02;

/**
 * A milestone's shifted position within section k: exactly k for 'middle' (no arithmetic,
 * so compatibility is exact), otherwise its measured camera progress, or its fallback
 * fraction of the section, minus 0.5. NaN when it lies outside the section.
 */
export function milestoneAt(
  milestone: CameraMilestone | undefined,
  section: number,
  milestones?: Readonly<Record<string, number>>,
): number {
  if (milestone === undefined || milestone === 'middle') return section;
  const measured = milestones?.[milestone.element];
  const progress = Number.isFinite(measured)
    ? (measured as number)
    : section + Math.min(1, Math.max(0, milestone.fallback));
  const inside = progress >= section + EDGE_MARGIN && progress <= section + 1 - EDGE_MARGIN;
  return inside ? progress - 0.5 : Number.NaN;
}

/** Every story element id the journey's milestones refer to (for measurement). */
export function milestoneElements(poses: readonly CameraPose[]): string[] {
  const ids = new Set<string>();
  const add = (m: CameraMilestone | undefined) => {
    if (m && m !== 'middle') ids.add(m.element);
  };
  for (const pose of poses) {
    add(pose.milestone);
    pose.stations?.forEach((station) => add(station.milestone));
  }
  return [...ids];
}

/**
 * The journey's keyframes, in order. Each section's keyframes are its primary pose and,
 * when travelling, its stations, sorted by milestone; invalid stations are dropped. The
 * pose's `via` shapes the flight out of the section (from its last keyframe), each
 * station's `via` the flight to the keyframe after it.
 */
export function journeyKeyframes(
  poses: readonly CameraPose[],
  { milestones, travel = true }: JourneyOptions = {},
): JourneyKeyframe[] {
  const keyframes: JourneyKeyframe[] = [];
  poses.forEach((pose, section) => {
    const primaryAt = milestoneAt(pose.milestone, section, milestones);
    // A primary pose is never dropped: an invalid milestone holds it at the middle.
    const own: JourneyKeyframe[] = [
      {
        at: Number.isFinite(primaryAt) ? primaryAt : section,
        point: pose,
        section,
        primary: true,
      },
    ];
    if (travel) {
      for (const station of pose.stations ?? []) {
        const at = milestoneAt(station.milestone, section, milestones);
        if (!Number.isFinite(at)) continue;
        own.push({
          at,
          point: station,
          ...(station.via ? { via: station.via } : {}),
          section,
          primary: false,
        });
      }
    }
    own.sort((a, b) => a.at - b.at);
    // Keyframes closer than MIN_GAP: the primary pose wins, otherwise the earlier station.
    const kept: JourneyKeyframe[] = [];
    for (const keyframe of own) {
      const previous = kept.at(-1);
      if (previous && keyframe.at - previous.at < MIN_GAP) {
        if (keyframe.primary) kept[kept.length - 1] = keyframe;
        continue;
      }
      kept.push(keyframe);
    }
    // The pose's departure waypoint belongs to the section's last keyframe.
    const last = kept.length - 1;
    if (pose.via) kept[last] = { ...(kept[last] as JourneyKeyframe), via: pose.via };
    keyframes.push(...kept);
  });
  return keyframes;
}

/** The segment of `keyframes` containing shifted progress `x` (already clamped to them). */
export function segmentAt(keyframes: readonly JourneyKeyframe[], x: number): number {
  // Few keyframes (a handful per section), so a linear scan is cheapest.
  for (let i = 0; i < keyframes.length - 2; i += 1) {
    if (x < (keyframes[i + 1] as JourneyKeyframe).at) return i;
  }
  return Math.max(0, keyframes.length - 2);
}
