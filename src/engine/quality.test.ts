import { describe, expect, it } from 'vitest';
import { DEFAULT_TIER, QUALITY, QUALITY_TIERS, selectQualityTier } from './quality.ts';

describe('selectQualityTier', () => {
  it('defaults to the documented safe tier when nothing is known', () => {
    expect(DEFAULT_TIER).toBe('standard');
    expect(selectQualityTier({})).toBe('standard');
  });

  it('honours a valid override and ignores an invalid one', () => {
    expect(selectQualityTier({ cores: 2 }, 'high')).toBe('high');
    expect(selectQualityTier({ cores: 16 }, 'low')).toBe('low');
    expect(selectQualityTier({}, 'ultra')).toBe('standard');
  });

  it('is conservative: save-data or a clearly weak device → low', () => {
    expect(selectQualityTier({ cores: 16, memoryGB: 16, saveData: true })).toBe('low');
    expect(selectQualityTier({ cores: 2 })).toBe('low');
    expect(selectQualityTier({ cores: 8, memoryGB: 2 })).toBe('low');
  });

  it('does not treat a typical phone as low, and needs strong reported hints for high', () => {
    // e.g. a phone exposing 6 cores and no memory hint (Safari exposes none).
    expect(selectQualityTier({ cores: 6 })).toBe('standard');
    // Unknown memory never qualifies for high, however many cores.
    expect(selectQualityTier({ cores: 32 })).toBe('standard');
    expect(selectQualityTier({ cores: 8, memoryGB: 4 })).toBe('standard');
    expect(selectQualityTier({ cores: 8, memoryGB: 8 })).toBe('high');
  });
});

describe('QUALITY settings', () => {
  it('keeps the high tier at the geometry detail shipped before tiers existed', () => {
    expect(QUALITY.high).toMatchObject({
      thread: { segmentsPerSample: 2, radialSegments: 5 },
      knot: { tubularSegments: 96, radialSegments: 6 },
      arch: { tubularSegments: 120, radialSegments: 4 },
    });
  });

  it('caps pixel density at 1 / 1.25 / 1.25 (high lowered from 1.5 in Phase 6I.1)', () => {
    expect(QUALITY.low.dprCap).toBe(1);
    expect(QUALITY.standard.dprCap).toBe(1.25);
    expect(QUALITY.high.dprCap).toBe(1.25);
  });

  it('limits the cinematic rim to the standard and high tiers (Phase 6I.1)', () => {
    expect(QUALITY.low.cinematicRim).toBe(false);
    expect(QUALITY.standard.cinematicRim).toBe(true);
    expect(QUALITY.high.cinematicRim).toBe(true);
  });

  it('keeps the low tier static: environmental motion on standard and high only (Phase 6I.4)', () => {
    expect(QUALITY.low.environmentalMotion).toBe(false);
    expect(QUALITY.standard.environmentalMotion).toBe(true);
    expect(QUALITY.high.environmentalMotion).toBe(true);
    // Phase 7A: chapter preparation and the travelling camera are standard and high only.
    for (const key of ['prepareChapters', 'cameraTravel'] as const) {
      expect(QUALITY.low[key]).toBe(false);
      expect(QUALITY.standard[key]).toBe(true);
      expect(QUALITY.high[key]).toBe(true);
    }
  });

  it('never increases cost from high to standard to low, and keeps every part renderable', () => {
    const cost = (tier: (typeof QUALITY_TIERS)[number]) => {
      const q = QUALITY[tier];
      return [
        q.dprCap,
        q.thread.segmentsPerSample * q.thread.radialSegments,
        q.knot.tubularSegments * q.knot.radialSegments,
        q.arch.tubularSegments * q.arch.radialSegments,
        q.penang.shutterLeaves + Number(q.penang.facadeDetail) + Number(q.penang.streetDetail),
        q.perak.ridgeSegmentsPerUnit * q.perak.ridgeRows,
        q.perak.massifSides * q.perak.massifRings,
        q.perak.surfaceDetail,
        q.kualaLumpur.houseDetail,
        q.kualaLumpur.towerDetail,
        q.kualaLumpur.groundSegments,
        q.kualaLumpur.treeSides,
        q.kualaLumpur.surfaceDetail,
      ];
    };
    const [low, standard, high] = QUALITY_TIERS.map(cost);
    low?.forEach((value, i) => {
      expect(value).toBeGreaterThan(0);
      expect(value).toBeLessThanOrEqual(standard?.[i] ?? 0);
      expect(standard?.[i] ?? 0).toBeLessThanOrEqual(high?.[i] ?? 0);
    });
    for (const tier of QUALITY_TIERS) {
      expect(QUALITY[tier].thread.radialSegments).toBeGreaterThanOrEqual(3);
      expect(QUALITY[tier].arch.radialSegments).toBeGreaterThanOrEqual(3);
      expect(QUALITY[tier].dprCap).toBeGreaterThanOrEqual(1);
    }
  });
});
