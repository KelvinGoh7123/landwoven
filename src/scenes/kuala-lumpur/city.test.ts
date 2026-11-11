import { describe, expect, it } from 'vitest';
import { KL_CITY } from '../../content/kualaLumpur.ts';
import { QUALITY, QUALITY_TIERS } from '../../engine/quality.ts';
import { buildCity } from './city.ts';

describe('buildCity', () => {
  const built = QUALITY_TIERS.map((tier) => buildCity(QUALITY[tier].kualaLumpur));

  it('keeps every house, tree and tower in every tier, with more detail on higher tiers', () => {
    const triangles = built.map(({ geometry }) => (geometry.index?.count ?? 0) / 3);
    for (const { parts } of built) expect(parts).toEqual(built[0]?.parts);
    expect(built[0]?.parts).toEqual({
      houses: KL_CITY.houses.length,
      trees: KL_CITY.trees.length,
      towers: KL_CITY.towers.length,
      lanes: KL_CITY.village.lanes.length,
    });
    expect(triangles[0]).toBeLessThan(triangles[1] ?? 0);
    expect(triangles[1]).toBeLessThan(triangles[2] ?? 0);
  });

  it('produces finite geometry with an RGBA colour per vertex', () => {
    for (const { geometry } of built) {
      const position = geometry.getAttribute('position');
      const colour = geometry.getAttribute('color');
      expect(colour.itemSize).toBe(4);
      expect(colour.count).toBe(position.count);
      expect(Array.from(position.array).every(Number.isFinite)).toBe(true);
      expect(Array.from(colour.array).every((value) => value >= 0 && value <= 1)).toBe(true);
      geometry.dispose();
    }
  });

  it('keeps the village at human scale and the towers several times taller', () => {
    const houseHeights = KL_CITY.houses.map((house) => house.raise + house.wall + house.roofHeight);
    const tallestHouse = Math.max(...houseHeights);
    const lowestTower = Math.min(...KL_CITY.towers.map((tower) => tower.height));
    expect(lowestTower).toBeGreaterThan(tallestHouse * 3);
    // Both kinds of roof, and both kinds of ground floor, are represented.
    expect(new Set(KL_CITY.houses.map((house) => house.roof))).toEqual(new Set(['long', 'limas']));
    expect(new Set(KL_CITY.houses.map((house) => house.ground))).toEqual(
      new Set(['posts', 'enclosed']),
    );
  });
});
