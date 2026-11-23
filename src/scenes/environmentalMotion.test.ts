import { ShaderLib, type WebGLProgramParametersWithUniforms } from 'three';
import { describe, expect, it } from 'vitest';
import { cameraPoses } from '../content/cameraPath.ts';
import { milestoneKey } from '../engine/cameraJourney.ts';
import {
  createEnvironmentalMotion,
  klNightfall,
  MOMENT_DURATION,
  type MotionScheduler,
  type WorldVisibility,
} from './environmentalMotion.ts';
import { withCitySurfaces } from './kuala-lumpur/cityMaterial.ts';
import { withLandscapeSurfaces } from './perak/landscapeMaterial.ts';

/** A manual clock and frame queue, so the moments run deterministically. */
function fakeScheduler() {
  let time = 0;
  let next = 1;
  const frames = new Map<number, () => void>();
  const scheduler: MotionScheduler = {
    now: () => time,
    request: (callback) => {
      frames.set(next, callback);
      return next++;
    },
    cancel: (handle) => void frames.delete(handle),
  };
  /** Advances the clock by `ms` in 16 ms frames, running each queued frame. */
  const advance = (ms: number) => {
    const end = time + ms;
    while (time < end) {
      time = Math.min(end, time + 16);
      const queued = [...frames];
      frames.clear();
      for (const [, callback] of queued) callback();
    }
  };
  return { scheduler, advance, pending: () => frames.size };
}

function setup() {
  const clock = fakeScheduler();
  const motion = createEnvironmentalMotion(clock.scheduler);
  let renders = 0;
  const invalidate = () => {
    renders += 1;
  };
  const update = (
    visibility: Partial<WorldVisibility>,
    { section = 2, enabled = true, nightfall = 0 } = {},
  ) =>
    motion.update(
      { section, enabled, nightfall, visibility: { penang: 0, perak: 0, kl: 0, ...visibility } },
      invalidate,
    );
  return { ...clock, motion, update, renders: () => renders };
}

const values = (u: { value: { toArray(): number[] } }) => u.value.toArray();

describe('environmental motion', () => {
  it('waits, then plays the Perak moment and settles on exactly the approved state', () => {
    const { motion, update, advance, pending } = setup();
    const { perak } = motion.uniforms;
    update({});
    // Waiting: the mist is thick (settle 0) until Perak is half visible.
    expect(perak.value.w).toBe(0);
    update({ perak: 0.49 });
    expect(motion.isPlaying('perak')).toBe(false);
    update({ perak: 0.5 });
    expect(motion.isPlaying('perak')).toBe(true);
    advance(MOMENT_DURATION.perak / 2);
    expect(perak.value.w).toBeGreaterThan(0.3);
    expect(perak.value.w).toBeLessThan(0.7);
    advance(MOMENT_DURATION.perak / 2 + 16);
    // Settled exactly: the shader guards (w ≥ 0.999) skip the mist entirely.
    expect(values(perak)).toEqual([1, 0, 0, 1]);
    expect(motion.isPlaying('perak')).toBe(false);
    expect(pending()).toBe(0);
  });

  it('plays each moment once per visit: returning or scrolling back never restarts it', () => {
    const { motion, update, advance, pending } = setup();
    update({ perak: 0.9 });
    advance(MOMENT_DURATION.perak + 32);
    // Reverse scrolling out of Perak and back in again.
    for (const perak of [0.6, 0.2, 0, 0.3, 0.75, 1, 0.5]) {
      update({ perak });
      expect(motion.isPlaying('perak')).toBe(false);
      expect(pending()).toBe(0);
      expect(motion.uniforms.perak.value.w).toBe(1);
    }
  });

  it('settles at once when the reader leaves the world part-way, and never replays it', () => {
    const { motion, update, advance, pending, renders } = setup();
    update({ perak: 0.7 });
    advance(1000);
    expect(motion.uniforms.perak.value.w).toBeLessThan(1);
    const before = renders();
    update({ perak: 0.04 });
    // Immediately, not on the next frame.
    expect(values(motion.uniforms.perak)).toEqual([1, 0, 0, 1]);
    expect(pending()).toBe(0);
    update({ perak: 0.9 });
    expect(motion.isPlaying('perak')).toBe(false);
    advance(MOMENT_DURATION.perak);
    expect(renders()).toBe(before);
  });

  it('keeps playing while the world is merely fading (above the abort threshold)', () => {
    const { motion, update, advance } = setup();
    update({ perak: 1 });
    advance(1000);
    update({ perak: 0.1 });
    expect(motion.isPlaying('perak')).toBe(true);
  });

  it('plays on a direct chapter-link arrival, where the world lands at about 0.73 (Phase 6H)', () => {
    const { motion, update, advance } = setup();
    // The first update after `#perak`: no gradual approach.
    expect(motion.hasPlayed('perak')).toBe(false);
    update({ perak: 0.73 });
    expect(motion.isPlaying('perak')).toBe(true);
    advance(MOMENT_DURATION.perak + 32);
    expect(motion.uniforms.perak.value.w).toBe(1);
  });

  it('is off and settled with reduced motion or on the low tier, and stays off for the visit', () => {
    const { motion, update, advance, pending, renders } = setup();
    const key = update({ penang: 1, perak: 1, kl: 1 }, { enabled: false });
    expect(key).toBe('');
    expect(values(motion.uniforms.perak)).toEqual([1, 0, 0, 1]);
    // Kuala Lumpur stays at dusk (the approved frame), wherever the camera is.
    expect(update({ kl: 1 }, { section: 3.7, enabled: false, nightfall: 1 })).toBe('');
    expect(motion.uniforms.kl.value.w).toBe(0);
    expect(motion.uniforms.kl.value.z).toBe(0);
    // The scroll-tied guards (y < 0.5) skip Penang's light and the river highlight.
    expect(motion.uniforms.penang.value.y).toBe(0);
    expect(motion.uniforms.kl.value.y).toBe(0);
    expect(pending()).toBe(0);
    expect(renders()).toBe(0);
    // Switched on again later (reduced motion turned off): the moments do not appear.
    update({ perak: 1, kl: 1 });
    advance(1000);
    expect(motion.isPlaying('perak')).toBe(false);
    expect(motion.uniforms.perak.value.w).toBe(1);
  });

  it('settles a playing moment when motion is switched off part-way', () => {
    const { motion, update, advance, pending } = setup();
    update({ perak: 1 });
    advance(800);
    update({ perak: 1 }, { enabled: false });
    expect(values(motion.uniforms.perak)).toEqual([1, 0, 0, 1]);
    expect(pending()).toBe(0);
  });

  it('keys redraws on a reading phase only while that world is visible', () => {
    const { update } = setup();
    // Scrolling inside Perak (Penang and Kuala Lumpur hidden): the key does not change, so
    // the Stage renders no more frames than without motion.
    const a = update({ perak: 1 }, { section: 2.1 });
    const b = update({ perak: 1 }, { section: 2.6 });
    expect(a).toBe(b);
    // Scrolling inside Penang and Kuala Lumpur: the phase moves the light, so it redraws.
    expect(update({ penang: 1 }, { section: 1.2 })).not.toBe(
      update({ penang: 1 }, { section: 1.4 }),
    );
    expect(update({ kl: 1 }, { section: 3.2 })).not.toBe(update({ kl: 1 }, { section: 3.4 }));
  });

  it('follows the reading phase deterministically, forwards or backwards', () => {
    const { motion, update } = setup();
    update({ penang: 1 }, { section: 1.3 });
    const forward = values(motion.uniforms.penang);
    update({ penang: 1 }, { section: 1.9 });
    update({ penang: 1 }, { section: 1.3 });
    expect(values(motion.uniforms.penang)).toEqual(forward);
  });

  it('renders nothing once every moment has finished (zero idle rendering)', () => {
    const { update, advance, pending, renders } = setup();
    update({ perak: 1, kl: 1 });
    advance(MOMENT_DURATION.perak + 32);
    const settled = renders();
    advance(10_000);
    expect(pending()).toBe(0);
    expect(renders()).toBe(settled);
  });

  it('cancels back to waiting when the Stage unmounts, so a remounted Stage plays it', () => {
    const { motion, update, advance, pending } = setup();
    update({ perak: 1 });
    advance(500);
    motion.cancel();
    expect(pending()).toBe(0);
    expect(motion.uniforms.perak.value.w).toBe(0);
    update({ perak: 1 });
    expect(motion.isPlaying('perak')).toBe(true);
  });
});

describe('environmental motion shader guards', () => {
  const standard = () =>
    ({
      uniforms: {},
      vertexShader: ShaderLib.standard.vertexShader,
      fragmentShader: ShaderLib.standard.fragmentShader,
    }) as unknown as WebGLProgramParametersWithUniforms;

  it('skips the Perak mist once settled', () => {
    const shader = standard();
    withLandscapeSurfaces(shader);
    expect(shader.fragmentShader).toContain('if (uMotion.w < 0.999)');
    expect(shader.uniforms.uMotion).toBeDefined();
  });

  it('guards the nightfall and the river highlight in Kuala Lumpur (colour pass only)', () => {
    const colour = standard();
    withCitySurfaces(colour);
    expect(colour.uniforms.uMotion).toBeDefined();
    // At dusk (w = 0) the nightfall is skipped: the frame is exactly the approved one.
    expect(colour.fragmentShader.match(/if \(uMotion\.w > 0\.001\)/g)).toHaveLength(2);
    expect(colour.fragmentShader).toContain('if (uMotion.y > 0.5 && klKind == 0');
    // No vertex animation remains (the palm stir retired with the city awakening).
    expect(colour.vertexShader).not.toContain('uMotion');
  });
});

describe("Kuala Lumpur's nightfall (Phase 7C)", () => {
  const reveal = cameraPoses[3]!.stations!.at(-1)!;
  const key = reveal.milestone === 'middle' ? '' : milestoneKey(reveal.milestone);

  it('is dusk through the arrival and night from the skyline reveal, at any layout', () => {
    const first = cameraPoses[3]!.stations![0]!;
    const between = first.milestone === 'middle' ? '' : milestoneKey(first.milestone);
    for (const [b, c] of [
      [3.5553, 3.589],
      [3.6567, 3.7219],
      [3.6746, 3.7412],
    ] as const) {
      const milestones = { [between]: b, [key]: c };
      const start = (3.5 + b) / 2;
      expect(klNightfall(2.5, milestones)).toBe(0);
      expect(klNightfall(3.5, milestones)).toBe(0);
      expect(klNightfall(start, milestones)).toBe(0);
      expect(klNightfall(c, milestones)).toBe(1);
      expect(klNightfall(4.4, milestones)).toBe(1);
      expect(klNightfall((start + c) / 2, milestones)).toBeCloseTo(0.5, 5);
      // The lights come on mostly between the two stations: about half lit at B.
      expect(klNightfall(b, milestones)).toBeGreaterThan(0.4);
      expect(klNightfall(b, milestones)).toBeLessThan(0.7);
    }
    // Before the layout is measured: the stations' fallbacks.
    expect(klNightfall(3.5)).toBe(0);
    expect(klNightfall(3.71)).toBe(1);
    // A layout where the first station was dropped (too close to the arrival): from the
    // arrival to the reveal.
    expect(klNightfall(3.5, { [between]: 3.49, [key]: 3.6 })).toBe(0);
    expect(klNightfall(3.55, { [between]: 3.49, [key]: 3.6 })).toBeCloseTo(0.5, 5);
  });

  it('rises smoothly and monotonically, and depends only on the camera progress', () => {
    const milestones = { [key]: 3.7 };
    let previous = 0;
    // (The first station falls back to its own fraction of the section.)
    for (let p = 3.4; p <= 3.8; p += 0.001) {
      const n = klNightfall(p, milestones);
      expect(n).toBeGreaterThanOrEqual(previous);
      expect(n - previous).toBeLessThan(0.02);
      previous = n;
    }
  });

  it('follows the camera with no timer, so a direct link lands on the right state', () => {
    const { motion, update, pending, renders } = setup();
    // `#kuala-lumpur`: the first update already holds the state for this position.
    update({ kl: 0.73 }, { section: 3, nightfall: 0 });
    expect(motion.uniforms.kl.value.w).toBe(0);
    update({ kl: 1 }, { section: 3.7, nightfall: 1 });
    expect(motion.uniforms.kl.value.w).toBe(1);
    // Back again: dusk returns.
    update({ kl: 1 }, { section: 3.55, nightfall: 0.25 });
    expect(motion.uniforms.kl.value.w).toBe(0.25);
    expect(pending()).toBe(0);
    expect(renders()).toBe(0);
  });

  it('keys redraws on the nightfall while the city is visible', () => {
    const { update } = setup();
    expect(update({ kl: 1 }, { section: 3.6, nightfall: 0.4 })).not.toBe(
      update({ kl: 1 }, { section: 3.6, nightfall: 0.6 }),
    );
    expect(update({ kl: 0 }, { section: 2.6, nightfall: 0.4 })).toBe(
      update({ kl: 0 }, { section: 2.6, nightfall: 0.6 }),
    );
  });
});
