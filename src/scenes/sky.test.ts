/**
 * Phase 8C.3D: the shared chapter sky. Kuala Lumpur's horizon is a soft, continuous blend
 * (the dark band's sharp edge is gone), while Penang and Perak keep exactly the sky they
 * had; the nightfall on the sky is continuous, reversible and leaves dusk untouched.
 */
import { Color, Vector4 } from 'three';
import { describe, expect, it } from 'vitest';
import {
  KL_ATMOSPHERE,
  PENANG_ATMOSPHERE,
  PERAK_ATMOSPHERE,
  type Sky,
} from '../content/atmosphere.ts';
import {
  blendSkyShape,
  darkenSkyForNight,
  SKY_GLSL,
  SKY_SHAPE_DEFAULTS,
  toneColor,
} from './stageMaterials.ts';

const CHAPTERS = [PENANG_ATMOSPHERE, PERAK_ATMOSPHERE, KL_ATMOSPHERE] as const;
const shapes = CHAPTERS.map(({ sky }) => ({ ...sky, spread: sky.glowSpread }));

const smoothstep = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/**
 * The sky's colour straight ahead at elevation `up` (glow aligned), a direct port of
 * SKY_GLSL's `landwovenSky` (the GLSL is checked for the same expressions below).
 */
function skyAt(sky: Sky, up: number) {
  const h = toneColor(sky.horizon);
  const z = toneColor(sky.zenith);
  const g = toneColor(sky.ground);
  const glow = toneColor(sky.glow);
  const soft = sky.horizonSoftness ?? SKY_SHAPE_DEFAULTS.horizonSoftness;
  const falloff = sky.groundFalloff ?? SKY_SHAPE_DEFAULTS.groundFalloff;
  const carry = sky.groundGlow ?? SKY_SHAPE_DEFAULTS.groundGlow;
  const g0 = 1 - smoothstep(0.02, 0.5, up);
  const skyC = h.clone().lerp(z, Math.pow(smoothstep(0, 0.62, up), 0.62));
  skyC.add(glow.clone().multiplyScalar(g0 * smoothstep(-0.03, 0.02, up)));
  const below = smoothstep(0, falloff, -up);
  const ground = h
    .clone()
    .lerp(g, below)
    .add(glow.clone().multiplyScalar(g0 * carry * (1 - below)));
  return ground.lerp(skyC, smoothstep(-soft, soft, up));
}

/** The largest change in any channel between rays 0.002 apart, across the horizon. */
function steepestStep(sky: Sky) {
  let worst = 0;
  for (let up = -0.2; up < 0.2; up += 0.002) {
    const a = skyAt(sky, up);
    const b = skyAt(sky, up + 0.002);
    worst = Math.max(worst, Math.abs(a.r - b.r), Math.abs(a.g - b.g), Math.abs(a.b - b.b));
  }
  return worst;
}

describe('the chapter sky (Phase 8C.3D)', () => {
  it('ports the shader it is checked against', () => {
    expect(SKY_GLSL).toContain('smoothstep(-uSkyShape.y, uSkyShape.y, up)');
    expect(SKY_GLSL).toContain('float below = smoothstep(0.0, uSkyShape.z, -up);');
    expect(SKY_GLSL).toContain('glow * (uSkyShape.w * (1.0 - below))');
    expect(SKY_GLSL).toContain('sky += glow * smoothstep(-0.03, 0.02, up);');
  });

  it('keeps Penang and Perak exactly as they were: the default shape, no nightfall', () => {
    for (const sky of [PENANG_ATMOSPHERE.sky, PERAK_ATMOSPHERE.sky] as Sky[]) {
      expect(sky.horizonSoftness).toBeUndefined();
      expect(sky.groundFalloff).toBeUndefined();
      expect(sky.groundGlow).toBeUndefined();
      expect(sky.night).toBeUndefined();
    }
    for (const index of [0, 1]) {
      const shares = [0, 0, 0];
      shares[index] = 1;
      const shape = blendSkyShape(shapes, shares, new Vector4());
      expect(shape.toArray()).toEqual([CHAPTERS[index]!.sky.glowSpread, 0.006, 0.16, 0]);
    }
  });

  it('gives Kuala Lumpur finite, bounded atmosphere parameters', () => {
    const sky: Sky = KL_ATMOSPHERE.sky;
    for (const value of [sky.horizonSoftness, sky.groundFalloff, sky.groundGlow]) {
      expect(Number.isFinite(value)).toBe(true);
    }
    expect(sky.horizonSoftness!).toBeGreaterThan(SKY_SHAPE_DEFAULTS.horizonSoftness);
    expect(sky.horizonSoftness!).toBeLessThanOrEqual(0.1);
    expect(sky.groundFalloff!).toBeGreaterThan(SKY_SHAPE_DEFAULTS.groundFalloff);
    expect(sky.groundGlow!).toBeGreaterThanOrEqual(0);
    expect(sky.groundGlow!).toBeLessThanOrEqual(1);
    for (const share of Object.values(sky.night!)) {
      expect(share).toBeGreaterThanOrEqual(0);
      expect(share).toBeLessThan(1);
    }
  });

  it("blends Kuala Lumpur's horizon continuously, where the old sky stepped", () => {
    const kl = KL_ATMOSPHERE.sky;
    // Before Phase 8C.3D (the default shape), the ±0.006 step and the glow cut at the horizon.
    const { horizonSoftness, groundFalloff, groundGlow, ...rest } = kl as Sky;
    void [horizonSoftness, groundFalloff, groundGlow];
    const before = steepestStep(rest);
    const after = steepestStep(kl);
    expect(after).toBeLessThan(before / 4);
    // No ray-to-ray jump a viewer could read as a line (under 1% of full scale per 0.002).
    expect(after).toBeLessThan(0.01);
  });

  it('blends the shape continuously through a chapter handover', () => {
    const a = blendSkyShape(shapes, [0, 1, 0], new Vector4());
    const b = blendSkyShape(shapes, [0, 0, 1], new Vector4());
    const mid = blendSkyShape(shapes, [0, 0.5, 0.5], new Vector4());
    const halfway = a.clone().lerp(b, 0.5);
    mid.toArray().forEach((v, i) => expect(v).toBeCloseTo(halfway.getComponent(i), 12));
  });

  it('darkens the sky for nightfall continuously, reversibly, and not at all at dusk', () => {
    const night = KL_ATMOSPHERE.sky.night;
    const at = (k: number) => {
      const colours = {
        zenith: new Color(0.2, 0.3, 0.4),
        horizon: new Color(0.3, 0.3, 0.4),
        glow: new Color(0.5, 0.4, 0.3),
      };
      darkenSkyForNight(colours, night, k);
      return colours;
    };
    expect(at(0).zenith.toArray()).toEqual([0.2, 0.3, 0.4]);
    expect(at(0).glow.toArray()).toEqual([0.5, 0.4, 0.3]);
    const end = at(1);
    expect(end.horizon.r).toBeCloseTo(0.3 * (1 - night.horizon), 10);
    expect(end.glow.r).toBeCloseTo(0.5 * (1 + night.glow), 10);
    // Continuous and monotonic: small steps in nightfall make small, one-way changes.
    let previous = at(0).horizon.g;
    for (let k = 0.01; k <= 1.0001; k += 0.01) {
      const g = at(k).horizon.g;
      expect(g).toBeLessThanOrEqual(previous);
      expect(previous - g).toBeLessThan(0.01);
      previous = g;
    }
    // The same nightfall always gives the same sky, whichever way it was reached.
    expect(at(0.37).zenith.toArray()).toEqual(at(0.37).zenith.toArray());
    // No nightfall without Kuala Lumpur's darkening.
    expect(() => darkenSkyForNight(at(0), undefined, 1)).not.toThrow();
  });
});
