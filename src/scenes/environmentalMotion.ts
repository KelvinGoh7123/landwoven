/**
 * Environmental motion (Phase 6I.4): one restrained treatment per chapter, read by that
 * chapter's existing shaders through one vec4 uniform each. No new passes, geometry,
 * textures or programs: every treatment sits behind a uniform guard, so when it is off or
 * has finished the shader does no extra work and draws exactly the approved 6I.3 frame.
 *
 * - Penang, light passage (scroll): a warm lift glides along the upper façades with the
 *   reading phase. `x` = phase, `y` = on (1) / off (0).
 * - Perak, mist opening (once, 4.8 s): the valley mist starts thicker and opens onto the
 *   approved composition. `x` = moment phase 0 → 1, `w` = settle (0 waiting, 1 settled:
 *   the guard skips it).
 * - Kuala Lumpur, river highlight and nightfall (scroll): one warm highlight glides down
 *   the river with the reading phase, and (Phase 7C, replacing the once-only city
 *   awakening) dusk deepens into night as the camera travels from the arrival to the
 *   skyline reveal: more tower panes light up and the daylit surfaces dim, so the windows
 *   carry the city. `x` = phase, `y` = river on, `w` = nightfall (0 dusk: exactly the
 *   approved frame, which the shader guard leaves untouched; 1 night). `z` is unused.
 *   Nightfall is a pure function of camera progress, so scrolling back restores dusk,
 *   and a chapter link lands directly on the right state, with no timer.
 *
 * The Perak moment plays once per visit, when its world first reaches half visibility (low
 * enough for a chapter-link arrival, where the world lands at about 0.73 during the
 * Phase 6H handover). Leaving the world part-way settles the moment at once, and returning
 * or scrolling back never restarts it. Everything is off, and settled, with reduced motion
 * and on the low tier (Kuala Lumpur stays at dusk); once switched off it stays off for the
 * visit, as the opening does.
 *
 * Rendering stays on demand: a moment requests frames only while it plays, and the
 * scroll-tied phases join the Stage's redraw key only while their own world is visible,
 * so scrolling where nothing moves renders no more frames than before.
 */
import { Vector4 } from 'three';
import { cameraPoses } from '../content/cameraPath.ts';
import { milestoneAt } from '../engine/cameraJourney.ts';

export interface MotionUniform {
  value: Vector4;
}

export type Moment = 'perak';

/** Moment durations (ms), as validated. */
export const MOMENT_DURATION: Readonly<Record<Moment, number>> = { perak: 4800 };
/** World visibility that starts a moment. */
export const MOMENT_TRIGGER = 0.5;
/** Below this visibility a playing moment is left behind and settles at once. */
export const MOMENT_ABORT = 0.05;
/** Chapter section indices for the scroll-tied reading phases. */
const PENANG_SECTION = 1;
const KL_SECTION = 3;

export interface WorldVisibility {
  penang: number;
  perak: number;
  kl: number;
}

export interface MotionScheduler {
  now(): number;
  request(callback: () => void): number;
  cancel(handle: number): void;
}

/**
 * Kuala Lumpur's nightfall (Phase 7C) at camera progress `progress`: 0 (dusk) through the
 * arrival's hold and the first half of the descent to the first station (between two
 * worlds), then rising smoothly to 1 (night) as the camera reaches the skyline reveal,
 * the last station, and held. Milestones are the measured ones or their fallbacks.
 * Deterministic and reversible: the same progress always gives the same light.
 */
export function klNightfall(
  progress: number,
  milestones?: Readonly<Record<string, number>>,
): number {
  const stations = cameraPoses[KL_SECTION]?.stations ?? [];
  const arrival = KL_SECTION + 0.5;
  const station = (index: number) => {
    const s = stations.at(index);
    return s ? milestoneAt(s.milestone, KL_SECTION, milestones) + 0.5 : Number.NaN;
  };
  const reveal = station(-1);
  const end = Number.isFinite(reveal) && reveal > arrival + 0.01 ? reveal : arrival + 0.21;
  const first = station(0);
  const start =
    Number.isFinite(first) && first > arrival && first < end ? (arrival + first) / 2 : arrival;
  const k = Math.min(1, Math.max(0, (progress - start) / (end - start)));
  return Number.isFinite(k) ? k * k * (3 - 2 * k) : 0;
}

const browserScheduler: MotionScheduler = {
  now: () => performance.now(),
  request: (callback) => requestAnimationFrame(callback),
  cancel: (handle) => cancelAnimationFrame(handle),
};

const smooth = (k: number) => k * k * (3 - 2 * k);
const phase = (section: number, index: number) => Math.min(1.5, Math.max(-0.5, section - index));

export function createEnvironmentalMotion(scheduler: MotionScheduler = browserScheduler) {
  // Moments wait at settle 0 until they play, or until motion is switched off.
  const uniforms = {
    penang: { value: new Vector4(0, 0, 0, 1) },
    perak: { value: new Vector4(0, 0, 0, 0) },
    kl: { value: new Vector4(0, 0, 0, 0) },
  } satisfies Record<string, MotionUniform>;
  const played = new Set<Moment>();
  const running = new Map<Moment, number>();
  let invalidate: () => void = () => {};

  const settle = (moment: Moment) => {
    const handle = running.get(moment);
    if (handle !== undefined) scheduler.cancel(handle);
    running.delete(moment);
    played.add(moment);
    uniforms[moment].value.set(1, 0, 0, 1);
  };

  const start = (moment: Moment) => {
    played.add(moment);
    const t0 = scheduler.now();
    const u = uniforms[moment].value;
    const tick = () => {
      const k = Math.min(1, (scheduler.now() - t0) / MOMENT_DURATION[moment]);
      if (k >= 1) settle(moment);
      else u.set(k, 0, 0, smooth(k));
      invalidate();
      if (k < 1) running.set(moment, scheduler.request(tick));
    };
    tick();
  };

  /**
   * The Stage unmounting: a playing moment stops requesting frames and returns to waiting,
   * so a Stage mounted again (React's development double mount) plays it from the start.
   */
  const cancel = () => {
    for (const [moment, handle] of running) {
      scheduler.cancel(handle);
      played.delete(moment);
      uniforms[moment].value.set(0, 0, 0, 0);
    }
    running.clear();
  };

  return {
    uniforms,
    /**
     * Called by the Stage's camera rig on every scroll update. Advances the scroll-tied
     * phases (`nightfall`: klNightfall at the camera's progress), starts or settles the
     * moment, and returns the part of the redraw key the treatments need ('' when motion
     * is off).
     */
    update(
      {
        section,
        visibility,
        enabled,
        nightfall = 0,
      }: { section: number; visibility: WorldVisibility; enabled: boolean; nightfall?: number },
      requestRender: () => void,
    ): string {
      invalidate = requestRender;
      const penang = uniforms.penang.value;
      const kl = uniforms.kl.value;
      penang.x = phase(section, PENANG_SECTION);
      kl.x = phase(section, KL_SECTION);
      penang.y = enabled ? 1 : 0;
      kl.y = enabled ? 1 : 0;
      // Dusk (the approved frame) whenever motion is off.
      kl.w = enabled ? Math.min(1, Math.max(0, nightfall)) : 0;
      if (!enabled) {
        settle('perak');
        return '';
      }
      const seen = visibility.perak;
      if (!played.has('perak') && seen >= MOMENT_TRIGGER) start('perak');
      else if (running.has('perak') && seen < MOMENT_ABORT) settle('perak');
      const penangKey = visibility.penang > 0 ? penang.x.toFixed(3) : '';
      const klKey = visibility.kl > 0 ? `${kl.x.toFixed(3)}:${kl.w.toFixed(3)}` : '';
      return `${penangKey}/${klKey}`;
    },
    cancel,
    isPlaying: (moment: Moment) => running.has(moment),
    hasPlayed: (moment: Moment) => played.has(moment),
  };
}

export type EnvironmentalMotion = ReturnType<typeof createEnvironmentalMotion>;

/** The Stage's instance, shared with the chapter materials (one per visit). */
export const ENVIRONMENTAL_MOTION = createEnvironmentalMotion();
