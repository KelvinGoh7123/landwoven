/**
 * Phase 8C.3B: the Kuala Lumpur skyline's architectural invariants, measured on the
 * geometry as built (city.ts `buildCity`), not on its layout alone.
 */
import { describe, expect, it } from 'vitest';
import { threadPoint } from '../../content/cameraPath.ts';
import { KL_CITY } from '../../content/kualaLumpur.ts';
import { QUALITY, QUALITY_TIERS } from '../../engine/quality.ts';
import { buildCity, SURFACE } from './city.ts';

/** The approved city-geometry triangle limits (maxima, not targets), whole city. */
const TRIANGLE_LIMITS = { low: 6000, standard: 10000, high: 14000 } as const;

const built = QUALITY_TIERS.map((tier) => ({ tier, ...buildCity(QUALITY[tier].kualaLumpur) }));

describe('Kuala Lumpur skyline (Phase 8C.3B)', () => {
  it('keeps the whole city within the approved triangle limit of every tier', () => {
    for (const { tier, geometry } of built) {
      const triangles = (geometry.index?.count ?? 0) / 3;
      expect([tier, triangles <= TRIANGLE_LIMITS[tier]]).toEqual([tier, true]);
    }
  });

  it('builds valid, indexed geometry with a bay on every glazed face', () => {
    for (const { geometry } of built) {
      const position = geometry.getAttribute('position');
      const surface = geometry.getAttribute('aSurface');
      const face = geometry.getAttribute('aFace');
      const index = Array.from(geometry.index?.array ?? []);
      expect(index.length % 3).toBe(0);
      expect(index.every((i) => i >= 0 && i < position.count)).toBe(true);
      for (const attribute of [position, surface, face]) {
        expect(Array.from(attribute.array).every(Number.isFinite)).toBe(true);
      }
      // The glass shader divides by the bay width: never zero on a glazed face.
      for (let i = 0; i < surface.count; i += 1) {
        if (surface.getX(i) === SURFACE.glass) expect(face.getY(i)).toBeGreaterThan(0.05);
      }
    }
  });

  it('is deterministic: the same tier always builds the same skyline', () => {
    const again = buildCity(QUALITY.high.kualaLumpur);
    const high = built.find((entry) => entry.tier === 'high')!;
    expect(Array.from(again.geometry.getAttribute('position').array)).toEqual(
      Array.from(high.geometry.getAttribute('position').array),
    );
    expect(again.skyline).toEqual(high.skyline);
  });

  it('keeps every crown and mast below the height of the tallest crown before 8C.3B', () => {
    // 6.38: the 5.8 stepped tower and its 0.58 crown, the top of the frame at C on
    // short landscape screens.
    expect(KL_CITY.skyline.maxHeight).toBe(6.38);
    for (const { skyline } of built) {
      for (const building of skyline) {
        expect(building.height).toBeLessThanOrEqual(KL_CITY.skyline.maxHeight);
      }
    }
  });

  it('builds every family, mid-rise and distant layer on every tier, without overlaps', () => {
    for (const { skyline } of built) {
      expect(new Set(skyline.map((b) => b.family))).toEqual(
        new Set(['pair', 'stepped', 'tapered', 'glass', 'residential', 'block']),
      );
      expect(skyline.filter((b) => b.kind === 'midrise')).toHaveLength(KL_CITY.midrise.length);
      expect(skyline.filter((b) => b.kind === 'distant')).toHaveLength(KL_CITY.distant.length);
      // The pair is the principal focal point: its two towers are the tallest, and
      // differ from each other (each has its own crown).
      const pair = skyline.filter((b) => b.family === 'pair');
      expect(pair).toHaveLength(2);
      const others = skyline.filter((b) => b.family !== 'pair');
      expect(Math.min(...pair.map((b) => b.height))).toBeGreaterThan(
        Math.max(...others.map((b) => b.height)),
      );
      expect(pair[0]!.height).not.toBeCloseTo(pair[1]!.height, 2);
      // No two buildings intersect (their measured plan circles never overlap).
      for (let i = 0; i < skyline.length; i += 1) {
        for (let j = i + 1; j < skyline.length; j += 1) {
          const a = skyline[i]!;
          const b = skyline[j]!;
          expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(a.radius + b.radius);
        }
      }
    }
  });

  it("keeps every building clear of the gold thread's path", () => {
    // In plan, from the thread to each building's measured footprint, wherever the thread
    // runs below its top: at least 0.5 (tower #6 stood 0.33 from it before 8C.3B).
    const G = KL_CITY.groundY;
    for (const { skyline } of built) {
      for (const building of skyline) {
        for (let z = -28; z >= -64; z -= 0.05) {
          const [x, y] = threadPoint(z);
          if (y - G > building.height) continue;
          const gap = Math.hypot(x - building.x, z - building.z) - building.radius;
          expect([building.x, building.z, gap > 0.5]).toEqual([building.x, building.z, true]);
        }
      }
    }
  });
});
