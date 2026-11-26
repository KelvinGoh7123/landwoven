import { describe, expect, it } from 'vitest';
import { KL_CITY } from '../../content/kualaLumpur.ts';
import { QUALITY, QUALITY_TIERS } from '../../engine/quality.ts';
import { buildCity, SURFACE } from './city.ts';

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
      palms: KL_CITY.palms.length,
      bananas: KL_CITY.bananas.length,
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

  it('describes every face for the procedural materials, deterministically', () => {
    const kindsOf = (tier: (typeof QUALITY_TIERS)[number]) => {
      const { geometry } = buildCity(QUALITY[tier].kualaLumpur);
      const surface = geometry.getAttribute('aSurface');
      const face = geometry.getAttribute('aFace');
      const position = geometry.getAttribute('position');
      expect(surface.itemSize).toBe(4);
      expect(face.itemSize).toBe(2);
      expect(surface.count).toBe(position.count);
      expect(face.count).toBe(position.count);
      const kinds = new Set<number>();
      for (let i = 0; i < surface.count; i += 1) {
        kinds.add(surface.getX(i));
        // Across-face coordinates stay within the face; up-face coordinates within 0..1.
        expect(Math.abs(surface.getZ(i))).toBeLessThanOrEqual(face.getX(i) + 1e-6);
        expect(surface.getW(i)).toBeGreaterThanOrEqual(0);
        expect(surface.getW(i)).toBeLessThanOrEqual(1);
      }
      const arrays = [surface.array, face.array].map((array) => Array.from(array));
      geometry.dispose();
      return { kinds, arrays };
    };
    const low = kindsOf('low');
    const high = kindsOf('high');
    // Same input, same surfaces: nothing random.
    expect(kindsOf('high').arrays).toEqual(high.arrays);
    // Timber boards both ways, plaster, both roofings, glass and concrete in every tier.
    for (const { kinds } of [low, high]) {
      for (const kind of [
        SURFACE.boardsHorizontal,
        SURFACE.boardsVertical,
        SURFACE.plaster,
        SURFACE.tile,
        SURFACE.sheet,
        SURFACE.glass,
        SURFACE.concrete,
      ]) {
        expect(kinds).toContain(kind);
      }
    }
    // Veranda balustrades are secondary geometry, left out on Low.
    expect(low.kinds).not.toContain(SURFACE.rail);
    expect(high.kinds).toContain(SURFACE.rail);
  });
});
