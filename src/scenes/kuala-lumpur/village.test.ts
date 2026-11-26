/**
 * Phase 8C.3C: Kampung Baru's houses and vegetation, measured on the geometry as built
 * (city.ts `buildCity`, houses.ts, vegetation.ts): the five families, determinism, valid
 * geometry, roof and foundation invariants, the tiers, the gold thread's clearance, and
 * the completed Phase 8C.3B skyline left exactly as it was.
 */
import type { BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { BRAID, threadPoint } from '../../content/cameraPath.ts';
import { KL_CITY } from '../../content/kualaLumpur.ts';
import { QUALITY, QUALITY_TIERS } from '../../engine/quality.ts';
import { buildCity, type VillagePart } from './city.ts';

type Vec = readonly [number, number, number];
const G = KL_CITY.groundY;
const built = QUALITY_TIERS.map((tier) => ({ tier, ...buildCity(QUALITY[tier].kualaLumpur) }));

/** The triangles of one part, as world-space corners. */
function triangles(geometry: BufferGeometry, { from, to }: VillagePart): Vec[][] {
  const position = geometry.getAttribute('position');
  const index = geometry.index!.array;
  const list: Vec[][] = [];
  for (let i = from; i < to; i += 3) {
    list.push(
      [0, 1, 2].map((k) => {
        const v = index[i + k] as number;
        return [position.getX(v), position.getY(v), position.getZ(v)] as const;
      }),
    );
  }
  return list;
}

const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const along = (a: Vec, d: Vec, t: number): Vec => [
  a[0] + d[0] * t,
  a[1] + d[1] * t,
  a[2] + d[2] * t,
];

/** Distance from a point to a triangle (Ericson, Real-Time Collision Detection, 5.1.5). */
function toTriangle(p: Vec, [a, b, c]: Vec[]): number {
  const ab = sub(b!, a!);
  const ac = sub(c!, a!);
  const ap = sub(p, a!);
  const d1 = dot(ab, ap);
  const d2 = dot(ac, ap);
  const at = (q: Vec) => Math.hypot(...sub(p, q));
  if (d1 <= 0 && d2 <= 0) return at(a!);
  const bp = sub(p, b!);
  const d3 = dot(ab, bp);
  const d4 = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return at(b!);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(along(a!, ab, d1 / (d1 - d3)));
  const cp = sub(p, c!);
  const d5 = dot(ab, cp);
  const d6 = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return at(c!);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(along(a!, ac, d2 / (d2 - d6)));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    return at(along(b!, sub(c!, b!), (d4 - d3) / (d4 - d3 + (d5 - d6))));
  }
  const den = 1 / (va + vb + vc);
  return at(along(along(a!, ab, vb * den), ac, vc * den));
}

describe('Kampung Baru houses (Phase 8C.3C)', () => {
  it('builds the five architectural families, each with its own construction', () => {
    const families = KL_CITY.houses.map((h) => h.archetype);
    expect(new Set(families)).toEqual(
      new Set(['panjang', 'modest', 'limas', 'transitional', 'bungalow']),
    );
    // Every house keeps its Phase 5 position and orientation (only house #8 moved, 0.2
    // away from the thread), and no house was added for density.
    expect(KL_CITY.houses).toHaveLength(8);
    for (const h of KL_CITY.houses) {
      // Roof form and ground floor follow the family.
      const gable = h.archetype === 'panjang' || h.archetype === 'modest';
      expect([h.archetype, h.roof]).toEqual([h.archetype, gable ? 'long' : 'limas']);
      const enclosed = h.archetype === 'transitional' || h.archetype === 'bungalow';
      expect([h.archetype, h.ground]).toEqual([h.archetype, enclosed ? 'enclosed' : 'posts']);
    }
    for (const { village } of built) {
      const houses = village.filter((p) => p.kind === 'house');
      expect(houses.map((p) => p.family)).toEqual(families);
      // The single-storey bungalow is the lowest; the raised and two-storey houses taller.
      const height = (family: string) =>
        Math.min(...houses.filter((p) => p.family === family).map((p) => p.height));
      for (const family of ['panjang', 'modest', 'limas', 'transitional']) {
        expect(height(family)).toBeGreaterThan(height('bungalow'));
      }
      // H2 is a smaller related house, not a scaled H1: a smaller plan and a lower roof.
      const panjang = KL_CITY.houses.filter((h) => h.archetype === 'panjang');
      for (const modest of KL_CITY.houses.filter((h) => h.archetype === 'modest')) {
        for (const h1 of panjang) {
          expect(modest.width * modest.length).toBeLessThan(h1.width * h1.length);
          expect(modest.roofHeight).toBeLessThan(h1.roofHeight);
          expect(modest.veranda).toBe(false);
          expect(h1.veranda).toBe(true);
        }
      }
    }
  });

  it('is deterministic: the same tier always builds the same village', () => {
    const again = buildCity(QUALITY.high.kualaLumpur);
    const high = built.find((entry) => entry.tier === 'high')!;
    expect(again.village).toEqual(high.village);
    for (const name of ['position', 'color', 'aSurface', 'aFace']) {
      expect(Array.from(again.geometry.getAttribute(name).array)).toEqual(
        Array.from(high.geometry.getAttribute(name).array),
      );
    }
  });

  it('builds valid geometry: finite attributes, indices in range, no degenerate faces', () => {
    for (const { geometry, village } of built) {
      const count = geometry.getAttribute('position').count;
      for (const part of village) {
        expect(part.to).toBeGreaterThan(part.from);
        expect((part.to - part.from) % 3).toBe(0);
        for (let i = part.from; i < part.to; i += 1) {
          const v = geometry.index!.array[i] as number;
          expect(v >= 0 && v < count).toBe(true);
        }
        for (const [a, b, c] of triangles(geometry, part)) {
          for (const p of [a!, b!, c!]) expect(p.every(Number.isFinite)).toBe(true);
          const n = ((u: Vec, w: Vec) => [
            u[1] * w[2] - u[2] * w[1],
            u[2] * w[0] - u[0] * w[2],
            u[0] * w[1] - u[1] * w[0],
          ])(sub(b!, a!), sub(c!, a!));
          expect([part.kind, part.index, Math.hypot(...n) > 1e-9]).toEqual([
            part.kind,
            part.index,
            true,
          ]);
        }
      }
    }
  });

  it('stands every house on the ground, with its roof meeting the top of its walls', () => {
    for (const { geometry, village } of built) {
      for (const part of village.filter((p) => p.kind === 'house')) {
        const spec = KL_CITY.houses[part.index]!;
        const ys = triangles(geometry, part).flatMap((t) => t.map((p) => p[1] - G));
        // Footings, plinths and stair feet stand on the ground; nothing goes below it.
        expect(Math.min(...ys)).toBeCloseTo(0, 6);
        // The ridge (and its cap) rises exactly the roof's rise above the walls' top, so
        // the roof planes pass through the wall tops and nothing floats.
        expect(part.height).toBeCloseTo(spec.raise + spec.wall + spec.roofHeight + 0.02, 5);
      }
    }
  });

  it('keeps each family recognisable on every tier, within the triangle limits', () => {
    const [low, standard, high] = built;
    for (let i = 0; i < low!.village.length; i += 1) {
      const a = low!.village[i]!;
      for (const other of [standard!, high!]) {
        const b = other.village[i]!;
        expect([a.kind, a.index, a.family]).toEqual([b.kind, b.index, b.family]);
        // The same footprint and silhouette height (details only differ).
        expect(Math.abs(a.radius - b.radius)).toBeLessThan(0.12);
        expect(Math.abs(a.height - b.height)).toBeLessThan(0.02);
      }
    }
    const villageTriangles = (entry: (typeof built)[number]) =>
      entry.village.reduce((sum, p) => sum + (p.to - p.from) / 3, 0);
    expect(villageTriangles(low!)).toBeLessThan(villageTriangles(standard!));
    expect(villageTriangles(standard!)).toBeLessThan(villageTriangles(high!));
    // The approved whole-city maxima (also in skyline.test.ts).
    const limits = { low: 6000, standard: 10000, high: 14000 } as const;
    for (const { tier, geometry } of built) {
      expect((geometry.index?.count ?? 0) / 3).toBeLessThanOrEqual(limits[tier]);
    }
  });

  it('keeps every house and plant clear of the gold thread, house #8 included', () => {
    // From the faces as built (roof overhangs, verandas, stairs, wings, canopies, fronds)
    // to the braid's surface: at least 0.5 (house #8 was 0.32 before Phase 8C.3C).
    const outer = BRAID.radius + BRAID.strandRadius;
    const thread: Vec[] = [];
    for (let z = -30; z >= -46; z -= 0.05) thread.push(threadPoint(z));
    for (const { geometry, village } of built) {
      for (const part of village) {
        const faces = triangles(geometry, part);
        let gap = Infinity;
        for (const p of thread) {
          // Skip what is clearly far: its plan circle and top, with the margin.
          const plan = Math.hypot(p[0] - part.x, p[2] - part.z) - part.radius;
          if (Math.max(plan, p[1] - (G + part.height)) > gap + outer) continue;
          for (const t of faces) gap = Math.min(gap, toTriangle(p, t) - outer);
        }
        expect([part.kind, part.index, gap > 0.5]).toEqual([part.kind, part.index, true]);
      }
    }
  });
});

describe('The completed Phase 8C.3B skyline (preserved by Phase 8C.3C)', () => {
  // Measured on main (a7af165) before Phase 8C.3C: the skyline's triangles, and a sum of
  // its vertex positions in draw order (x + 3y + 7z), per tier.
  const MAIN = {
    low: { triangles: 758, sum: -758302.54 },
    standard: { triangles: 1760, sum: -1721333.15 },
    high: { triangles: 2160, sum: -2102822.32 },
  } as const;

  it('builds exactly the same skyline geometry as before, at 6.30 at most', () => {
    for (const { tier, geometry, ranges, skyline } of built) {
      const [from, to] = ranges.skyline;
      const position = geometry.getAttribute('position');
      const index = geometry.index!.array;
      let sum = 0;
      for (let i = from; i < to; i += 1) {
        const v = index[i] as number;
        sum += position.getX(v) + 3 * position.getY(v) + 7 * position.getZ(v);
      }
      expect((to - from) / 3).toBe(MAIN[tier].triangles);
      expect(Math.abs(sum - MAIN[tier].sum)).toBeLessThan(0.05);
      expect(Math.max(...skyline.map((b) => b.height))).toBeCloseTo(6.3, 6);
    }
  });
});
