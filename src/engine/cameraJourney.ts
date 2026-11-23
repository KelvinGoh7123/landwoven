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
import type {
  CameraMilestone,
  CameraPose,
  CameraStation,
  CameraWaypoint,
} from '../content/cameraPath.ts';

/**
 * Phase 7B: the flight a section's primary pose would have taken to the next keyframe
 * (CameraStation.rejoin). The sampler blends a rejoining station's own flight into it,
 * reaching it exactly at `end`, the section's end.
 */
export interface JourneyRejoin {
  /** The primary pose's keyframe position (shifted progress) and viewpoint. */
  at: number;
  point: CameraWaypoint;
  /** The section's own departure waypoint (CameraPose.via), if any. */
  via?: CameraWaypoint;
  /** Shifted progress of the section's end (section + 0.5). */
  end: number;
}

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
  /** Phase 7B: set on a section's last keyframe when it is a station that rejoins. */
  rejoin?: JourneyRejoin;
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
 * The key a milestone is measured under (ScrollLayout.milestones): the element id, with
 * `@offset` when the point lies part-way down the element (Phase 7B).
 */
export function milestoneKey(milestone: { element: string; offset?: number }): string {
  return milestone.offset ? `${milestone.element}@${milestone.offset}` : milestone.element;
}

/** The element id and offset (fraction of its height) a milestone key refers to. */
export function parseMilestoneKey(key: string): { element: string; offset: number } {
  const at = key.lastIndexOf('@');
  if (at < 0) return { element: key, offset: 0 };
  const offset = Number(key.slice(at + 1));
  return { element: key.slice(0, at), offset: Number.isFinite(offset) ? offset : 0 };
}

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
  const measured = milestones?.[milestoneKey(milestone)];
  const progress = Number.isFinite(measured)
    ? (measured as number)
    : section + Math.min(1, Math.max(0, milestone.fallback));
  const inside = progress >= section + EDGE_MARGIN && progress <= section + 1 - EDGE_MARGIN;
  return inside ? progress - 0.5 : Number.NaN;
}

/** Every milestone key the journey refers to (for measurement; see milestoneKey). */
export function milestoneElements(poses: readonly CameraPose[]): string[] {
  const ids = new Set<string>();
  const add = (m: CameraMilestone | undefined) => {
    if (m && m !== 'middle') ids.add(milestoneKey(m));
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
    // Keyframes closer than MIN_GAP: the primary pose wins, otherwise the earlier station,
    // except that a rejoining station (the section's exit) wins over an earlier station
    // (Phase 7C), so the exit still rejoins on very tall layouts.
    const kept: JourneyKeyframe[] = [];
    for (const keyframe of own) {
      const previous = kept.at(-1);
      if (previous && keyframe.at - previous.at < MIN_GAP) {
        const exit = !previous.primary && (keyframe.point as CameraStation).rejoin === true;
        if (keyframe.primary || exit) kept[kept.length - 1] = keyframe;
        continue;
      }
      kept.push(keyframe);
    }
    // The pose's departure waypoint belongs to the section's last keyframe.
    const last = kept.length - 1;
    const primary = kept.find((keyframe) => keyframe.primary) as JourneyKeyframe;
    const rejoins = (pose.stations ?? []).some(
      (station) => station.rejoin && station === kept[last]?.point,
    );
    if (rejoins) {
      kept[last] = {
        ...(kept[last] as JourneyKeyframe),
        rejoin: {
          at: primary.at,
          point: primary.point,
          ...(pose.via ? { via: pose.via } : {}),
          end: section + 0.5,
        },
      };
    }
    // A rejoining station keeps its own `via` (Phase 7C): the pose's `via` already shapes
    // the original flight it rejoins (`rejoin.via`), and applied to the station too it
    // would send the camera to that waypoint and hold it there before the original flight
    // arrives (a lurch). Without a rejoin the pose's `via` shapes the flight out, as before.
    if (pose.via && !rejoins) kept[last] = { ...(kept[last] as JourneyKeyframe), via: pose.via };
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
