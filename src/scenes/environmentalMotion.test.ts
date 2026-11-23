import { ShaderLib, type WebGLProgramParametersWithUniforms } from 'three';
import { describe, expect, it } from 'vitest';
import {
  createEnvironmentalMotion,
  MOMENT_DURATION,
  type MotionScheduler,
  type WorldVisibility,
} from './environmentalMotion.ts';
import { withCitySurfaces, withPalmStir } from './kuala-lumpur/cityMaterial.ts';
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
  const update = (visibility: Partial<WorldVisibility>, { section = 2, enabled = true } = {}) =>
    motion.update(
      { section, enabled, visibility: { penang: 0, perak: 0, kl: 0, ...visibility } },
      invalidate,
    );
  return { ...clock, motion, update, renders: () => renders };
}

const values = (u: { value: { toArray(): number[] } }) => u.value.toArray();

describe('environmental motion', () => {
  it('waits, then plays each moment for its duration and settles on exactly the approved state', () => {
    const { motion, update, advance, pending } = setup();
    const { perak, kl } = motion.uniforms;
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

    update({ kl: 0.8 }, { section: 3 });
    advance(MOMENT_DURATION.kl / 2);
    expect(kl.value.z).toBeGreaterThan(0.9); // the palm stir peaks mid-moment
    advance(MOMENT_DURATION.kl / 2 + 16);
    // Windows settled (w = 1), palms at rest (z = 0): both guards skip their work.
    expect(kl.value.z).toBe(0);
    expect(kl.value.w).toBe(1);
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
    update({ kl: 0.7 }, { section: 3 });
    advance(1000);
    expect(motion.uniforms.kl.value.w).toBeLessThan(1);
    const before = renders();
    update({ kl: 0.04 }, { section: 3 });
    // Immediately, not on the next frame.
    expect(motion.uniforms.kl.value.z).toBe(0);
    expect(motion.uniforms.kl.value.w).toBe(1);
    expect(pending()).toBe(0);
    update({ kl: 0.9 }, { section: 3 });
    expect(motion.isPlaying('kl')).toBe(false);
    advance(MOMENT_DURATION.kl);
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
    // The first update after `#kuala-lumpur`: no gradual approach.
    update({ kl: 0.73 }, { section: 3 });
    expect(motion.isPlaying('kl')).toBe(true);
    expect(motion.hasPlayed('perak')).toBe(false);
    advance(MOMENT_DURATION.kl + 32);
    expect(motion.uniforms.kl.value.w).toBe(1);
  });

  it('is off and settled with reduced motion or on the low tier, and stays off for the visit', () => {
    const { motion, update, advance, pending, renders } = setup();
    const key = update({ penang: 1, perak: 1, kl: 1 }, { enabled: false });
    expect(key).toBe('');
    expect(values(motion.uniforms.perak)).toEqual([1, 0, 0, 1]);
    expect(motion.uniforms.kl.value.w).toBe(1);
    expect(motion.uniforms.kl.value.z).toBe(0);
    // The scroll-tied guards (y < 0.5) skip Penang's light and the river highlight.
    expect(motion.uniforms.penang.value.y).toBe(0);
    expect(motion.uniforms.kl.value.y).toBe(0);
    expect(pending()).toBe(0);
    expect(renders()).toBe(0);
    // Switched on again later (reduced motion turned off): the moments do not appear.
    update({ perak: 1, kl: 1 });
    advance(1000);
    expect(motion.isPlaying('perak') || motion.isPlaying('kl')).toBe(false);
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
    advance(MOMENT_DURATION.kl + 32);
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

  it('guards the windows, river highlight and palm stir in Kuala Lumpur (both passes)', () => {
    const colour = standard();
    withCitySurfaces(colour);
    withPalmStir(false)(colour);
    expect(colour.fragmentShader).toContain('if (uMotion.w < 0.999)');
    expect(colour.fragmentShader).toContain('if (uMotion.y > 0.5 && klKind == 0');
    expect(colour.vertexShader).toContain('if (uMotion.z > 0.0005');
    // The depth pre-pass declares the attribute itself and moves the fronds identically.
    const depth = { ...standard(), vertexShader: ShaderLib.depth.vertexShader };
    withPalmStir(true)(depth);
    expect(depth.vertexShader).toContain('attribute vec4 aSurface;');
    expect(depth.vertexShader).toContain('if (uMotion.z > 0.0005');
  });
});
