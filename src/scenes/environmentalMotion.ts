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
 * - Kuala Lumpur, city awakening (once, 5.6 s) and river highlight (scroll): lit windows
 *   come on in sequence while the palms stir once; one warm highlight glides down the
 *   river with the reading phase. `x` = phase, `y` = river on, `z` = palm stir pulse,
 *   `w` = window settle.
 *
 * The moments play once per visit, when their world first reaches half visibility (low
 * enough for a chapter-link arrival, where the world lands at about 0.73 during the
 * Phase 6H handover). Leaving the world part-way settles the moment at once, and returning
 * or scrolling back never restarts it. Everything is off, and settled, with reduced motion
 * and on the low tier; once switched off it stays off for the visit, as the opening does.
 *
 * Rendering stays on demand: a moment requests frames only while it plays, and the
 * scroll-tied phases join the Stage's redraw key only while their own world is visible,
 * so scrolling where nothing moves renders no more frames than before.
 */
import { Vector4 } from 'three';

export interface MotionUniform {
  value: Vector4;
}

export type Moment = 'perak' | 'kl';

/** Moment durations (ms), as validated. */
export const MOMENT_DURATION: Readonly<Record<Moment, number>> = { perak: 4800, kl: 5600 };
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
    const u = uniforms[moment].value;
    if (moment === 'perak') u.set(1, 0, 0, 1);
    else {
      u.z = 0;
      u.w = 1;
    }
  };

  const start = (moment: Moment) => {
    played.add(moment);
    const t0 = scheduler.now();
    const u = uniforms[moment].value;
    const tick = () => {
      const k = Math.min(1, (scheduler.now() - t0) / MOMENT_DURATION[moment]);
      if (k >= 1) settle(moment);
      else if (moment === 'perak') u.set(k, 0, 0, smooth(k));
      else {
        u.z = Math.sin(Math.PI * k);
        u.w = smooth(k);
      }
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
      const u = uniforms[moment].value;
      if (moment === 'perak') u.set(0, 0, 0, 0);
      else {
        u.z = 0;
        u.w = 0;
      }
    }
    running.clear();
  };

  return {
    uniforms,
    /**
     * Called by the Stage's camera rig on every scroll update. Advances the scroll-tied
     * phases, starts or settles the moments, and returns the part of the redraw key the
     * treatments need ('' when motion is off).
     */
    update(
      {
        section,
        visibility,
        enabled,
      }: { section: number; visibility: WorldVisibility; enabled: boolean },
      requestRender: () => void,
    ): string {
      invalidate = requestRender;
      const penang = uniforms.penang.value;
      const kl = uniforms.kl.value;
      penang.x = phase(section, PENANG_SECTION);
      kl.x = phase(section, KL_SECTION);
      penang.y = enabled ? 1 : 0;
      kl.y = enabled ? 1 : 0;
      if (!enabled) {
        settle('perak');
        settle('kl');
        return '';
      }
      for (const moment of ['perak', 'kl'] as const) {
        const seen = visibility[moment];
        if (!played.has(moment) && seen >= MOMENT_TRIGGER) start(moment);
        else if (running.has(moment) && seen < MOMENT_ABORT) settle(moment);
      }
      const penangKey = visibility.penang > 0 ? penang.x.toFixed(3) : '';
      const klKey = visibility.kl > 0 ? kl.x.toFixed(3) : '';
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
