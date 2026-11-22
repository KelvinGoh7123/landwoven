import { describe, expect, it } from 'vitest';
import { QUALITY, QUALITY_TIERS } from '../../engine/quality.ts';
import { buildLandscape } from './landscape.ts';
import { SURFACE } from './landscapeMaterial.ts';

describe('buildLandscape', () => {
  const built = QUALITY_TIERS.map((tier) => buildLandscape(QUALITY[tier].perak));

  it('builds the same landscape in every tier, more finely on higher tiers', () => {
    const triangles = built.map(({ geometry }) => (geometry.index?.count ?? 0) / 3);
    for (const { parts } of built) expect(parts).toEqual(built[0]?.parts);
    // Ten towers since Phase 6I.3 (a secondary formation beside the largest), on a floor.
    expect(built[0]?.parts).toEqual({ ridges: 4, towers: 10, river: true, floor: true });
    expect(triangles[0]).toBeLessThan(triangles[1] ?? 0);
    expect(triangles[1]).toBeLessThan(triangles[2] ?? 0);
  });

  it('produces finite geometry with a colour and surface data per vertex', () => {
    for (const { geometry } of built) {
      const position = geometry.getAttribute('position');
      expect(geometry.getAttribute('color').count).toBe(position.count);
      // Every surface kind the material distinguishes is present: ranges, towers, river
      // and (Phase 6I.3) the valley floor.
      const surface = geometry.getAttribute('aSurface');
      expect(surface.count).toBe(position.count);
      const kinds = new Set(Array.from({ length: surface.count }, (_, i) => surface.getX(i)));
      expect([...kinds].sort()).toEqual(Object.values(SURFACE).sort());
      expect(Array.from(position.array).every(Number.isFinite)).toBe(true);
      geometry.dispose();
    }
  });
});
