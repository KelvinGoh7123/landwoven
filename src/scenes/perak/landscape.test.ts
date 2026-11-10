import { describe, expect, it } from 'vitest';
import { QUALITY, QUALITY_TIERS } from '../../engine/quality.ts';
import { buildLandscape } from './landscape.ts';

describe('buildLandscape', () => {
  const built = QUALITY_TIERS.map((tier) => buildLandscape(QUALITY[tier].perak));

  it('builds the same landscape in every tier, more finely on higher tiers', () => {
    const triangles = built.map(({ geometry }) => (geometry.index?.count ?? 0) / 3);
    for (const { parts } of built) expect(parts).toEqual(built[0]?.parts);
    expect(built[0]?.parts).toEqual({ ridges: 4, towers: 4, river: true });
    expect(triangles[0]).toBeLessThan(triangles[1] ?? 0);
    expect(triangles[1]).toBeLessThan(triangles[2] ?? 0);
  });

  it('produces finite geometry with a colour per vertex', () => {
    for (const { geometry } of built) {
      const position = geometry.getAttribute('position');
      expect(geometry.getAttribute('color').count).toBe(position.count);
      expect(Array.from(position.array).every(Number.isFinite)).toBe(true);
      geometry.dispose();
    }
  });
});
