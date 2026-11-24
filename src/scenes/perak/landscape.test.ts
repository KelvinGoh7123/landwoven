import { describe, expect, it } from 'vitest';
import { PERAK_LANDSCAPE } from '../../content/perak.ts';
import { QUALITY, QUALITY_TIERS } from '../../engine/quality.ts';
import { buildLandscape } from './landscape.ts';
import { SURFACE } from './landscapeMaterial.ts';
import { lobeReach } from './massif.ts';

/** Triangles of one surface kind (all three vertices of that kind). */
const trianglesOf = (built: ReturnType<typeof buildLandscape>, kind: number) => {
  const index = built.geometry.index!;
  const surface = built.geometry.getAttribute('aSurface');
  let count = 0;
  for (let i = 0; i < index.count; i += 3) {
    if (surface.getX(index.getX(i)) === kind) count += 1;
  }
  return count;
};

describe('buildLandscape', () => {
  const built = QUALITY_TIERS.map((tier) => buildLandscape(QUALITY[tier].perak));

  it('builds the same landscape in every tier, more finely on higher tiers', () => {
    const triangles = built.map(({ geometry }) => (geometry.index?.count ?? 0) / 3);
    for (const { parts } of built) expect(parts).toEqual(built[0]?.parts);
    // Seven limestone massifs since Phase 8C.2 (ten towers before), on a floor.
    expect(built[0]?.parts).toEqual({ ridges: 4, massifs: 7, river: true, floor: true });
    expect(triangles[0]).toBeLessThan(triangles[1] ?? 0);
    expect(triangles[1]).toBeLessThan(triangles[2] ?? 0);
  });

  it('keeps the limestone within its triangle budget on every tier (Phase 8C.2)', () => {
    const budget = { low: 6000, standard: 12000, high: 20000 };
    QUALITY_TIERS.forEach((tier, i) => {
      expect([tier, trianglesOf(built[i]!, SURFACE.tower) <= budget[tier]]).toEqual([tier, true]);
    });
  });

  it('is deterministic: the same landscape on every visit', () => {
    const again = buildLandscape(QUALITY.standard.perak).geometry.getAttribute('position');
    const first = built[1]!.geometry.getAttribute('position');
    expect(Array.from(again.array)).toEqual(Array.from(first.array));
  });

  it('produces finite geometry with a colour and surface data per vertex', () => {
    for (const { geometry } of built) {
      const position = geometry.getAttribute('position');
      expect(geometry.getAttribute('color').count).toBe(position.count);
      // Every surface kind the material distinguishes is present: ranges, massifs (the
      // 'tower' kind), river and (Phase 6I.3) the valley floor.
      const surface = geometry.getAttribute('aSurface');
      expect(surface.count).toBe(position.count);
      const kinds = new Set(Array.from({ length: surface.count }, (_, i) => surface.getX(i)));
      expect([...kinds].sort()).toEqual(Object.values(SURFACE).sort());
      expect(Array.from(position.array).every(Number.isFinite)).toBe(true);
      // Both bare cliffs and forest on the massifs.
      const exposure = Array.from({ length: surface.count }, (_, i) => i).filter(
        (i) => surface.getX(i) === SURFACE.tower,
      );
      expect(exposure.some((i) => surface.getY(i) > 0.9)).toBe(true);
      expect(exposure.some((i) => surface.getY(i) < 0.1)).toBe(true);
    }
  });

  it('grounds every massif: its apron starts below the valley floor', () => {
    const { geometry } = built[1]!;
    const position = geometry.getAttribute('position');
    const surface = geometry.getAttribute('aSurface');
    let lowest = Infinity;
    for (let i = 0; i < position.count; i += 1) {
      if (surface.getX(i) === SURFACE.tower) lowest = Math.min(lowest, position.getY(i));
    }
    expect(lowest).toBeLessThan(PERAK_LANDSCAPE.groundY - 0.05);
  });

  it('plans every massif as an irregular outline, not a drum', () => {
    for (const massif of PERAK_LANDSCAPE.massifs) {
      const reaches = Array.from({ length: 48 }, (_, j) => {
        const a = (j / 48) * Math.PI * 2;
        return Math.max(...massif.lobes.map((lobe) => lobeReach(lobe, Math.cos(a), Math.sin(a))));
      });
      expect(Math.max(...reaches) / Math.min(...reaches)).toBeGreaterThan(1.25);
    }
  });
});
