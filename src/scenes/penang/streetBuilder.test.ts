/**
 * Phase 8C.4: the Penang heritage streetscape. Deterministic, finite geometry on every
 * tier; every family and the five-foot way's frame on every tier; triangle counts within
 * the proposed working ceilings; every part inside the volumes the camera-clearance test
 * keeps the camera out of (penangJourney.test.ts) and clear of the thread; a valid arch.
 */
import { describe, expect, it } from 'vitest';
import { threadPoint } from '../../content/cameraPath.ts';
import { PENANG_STREET, type ShophouseUnit } from '../../content/penang.ts';
import type { QualitySettings } from '../../engine/quality.ts';
import {
  ARCH_CROWN,
  archGeometry,
  archSegments,
  archTriangles,
  buildStreet,
  eaveLine,
  frontEave,
  hasParapet,
  type Part,
  type Street,
} from './streetBuilder.ts';
import { SURFACE } from './streetSurface.ts';

const S = PENANG_STREET;
const TIERS: Record<string, QualitySettings['penang']> = {
  low: { shutterLeaves: 1, facadeDetail: false, streetDetail: false },
  standard: { shutterLeaves: 2, facadeDetail: true, streetDetail: false },
  high: { shutterLeaves: 2, facadeDetail: true, streetDetail: true },
};
/**
 * Proposed working ceilings for the whole street (Phase 8C.4; Penang had no geometry
 * budget). The baseline before Phase 8C.4 was 2,524 / 7,636 / 10,816 triangles.
 */
const CEILINGS: Record<string, number> = { low: 4500, standard: 10000, high: 13000 };

const triangles = (street: Street, detail: QualitySettings['penang']) =>
  street.boxes.length * 12 +
  street.prisms.length * 8 +
  street.arches.length * archTriangles(detail);

/** A part's bounds: boxes are centred; prisms and arches stand on their base. */
type Range = [number, number];
function bounds(part: Part, centred: boolean): { x: Range; y: Range; z: Range } {
  const [x, y, z] = part.position;
  const [sx, sy, sz] = part.size;
  return {
    x: [x - sx / 2, x + sx / 2],
    y: centred ? [y - sy / 2, y + sy / 2] : [y, y + sy],
    z: [z - sz / 2, z + sz / 2],
  };
}
const allParts = (street: Street) => [
  ...street.boxes.map((part) => ({ part, box: bounds(part, true) })),
  ...street.prisms.map((part) => ({ part, box: bounds(part, false) })),
  ...street.arches.map((part) => ({ part, box: bounds(part, false) })),
];

describe('Penang heritage streetscape (Phase 8C.4)', () => {
  const units: readonly ShophouseUnit[] = S.rows.flatMap(
    (row): readonly ShophouseUnit[] => row.units,
  );

  it('builds the same street on every visit, with finite, positive geometry', () => {
    for (const detail of Object.values(TIERS)) {
      const a = buildStreet(detail);
      const b = buildStreet(detail);
      const flat = (street: Street) =>
        JSON.stringify(
          allParts(street).map(({ part }) => [
            part.position,
            part.size,
            part.color.getHex(),
            part.surface,
          ]),
        );
      expect(flat(a)).toBe(flat(b));
      for (const { part } of allParts(a)) {
        expect([...part.position, ...part.size].every(Number.isFinite)).toBe(true);
        expect(Math.min(...part.size)).toBeGreaterThan(0);
      }
    }
  });

  it('keeps every family, arch and material on every tier, within the working ceilings', () => {
    const counts = Object.entries(TIERS).map(([tier, detail]) => {
      const street = buildStreet(detail);
      const surfaces = new Set(street.boxes.map((part) => part.surface));
      for (const surface of ['plaster', 'louvre', 'boards', 'floor', 'stone', 'grille'] as const) {
        expect([tier, surface, surfaces.has(SURFACE[surface])]).toEqual([tier, surface, true]);
      }
      expect(
        street.prisms.every(
          (part) => part.surface === SURFACE.tile || part.surface === SURFACE.plaster,
        ),
      ).toBe(true);
      expect(triangles(street, detail)).toBeLessThanOrEqual(CEILINGS[tier]!);
      return { arches: street.arches.length, tris: triangles(street, detail) };
    });
    // One arch per straits unit on every tier; more detail costs more on higher tiers.
    const straits = units.filter((unit) => unit.family === 'straits').length;
    expect(counts.map((c) => c.arches)).toEqual([straits, straits, straits]);
    expect(counts[0]!.tris).toBeLessThan(counts[1]!.tris);
    expect(counts[1]!.tris).toBeLessThan(counts[2]!.tris);
    expect(new Set(units.map((unit) => unit.family))).toEqual(
      new Set(['early', 'southern', 'straits', 'deco']),
    );
  });

  it('stays inside the volumes the camera is kept out of, and clear of the thread', () => {
    const volumes = S.rows.map((row) => {
      const length = row.units.reduce((sum, unit) => sum + unit.width, 0);
      const tallest = Math.max(...row.units.map((u) => u.storeys));
      const top = S.groundY + S.groundStorey + (tallest - 1) * S.upperStorey + S.roof.rise + 0.25;
      const back = row.frontX - row.facing * S.depth;
      const front = row.frontX + row.facing * (S.roof.eave + 0.05);
      return {
        x: [Math.min(back, front), Math.max(back, front)],
        top,
        z: [row.startZ - length - 0.1, row.startZ + 0.1],
      };
    });
    const [roadX0, roadX1] = S.road.x;
    for (const detail of Object.values(TIERS)) {
      for (const { box } of allParts(buildStreet(detail))) {
        // The road and its drains lie between the rows, under the thread.
        if (
          box.y[1] <= S.groundY + 0.001 &&
          box.x[0] >= roadX0 - 0.03 &&
          box.x[1] <= roadX1 + 0.03
        ) {
          continue;
        }
        // Strict on the street side, the top and the ends; at the rear, which the camera
        // never approaches, the roofs' back eaves oversail the wall (as before Phase 8C.4).
        const rear = S.roof.eave + 0.05;
        const inside = volumes.some(
          (v, r) =>
            box.x[0] >= v.x[0]! - (S.rows[r]!.facing === 1 ? rear : 1e-6) &&
            box.x[1] <= v.x[1]! + (S.rows[r]!.facing === 1 ? 1e-6 : rear) &&
            box.y[1] <= v.top &&
            box.z[0] >= v.z[0]! &&
            box.z[1] <= v.z[1]!,
        );
        expect(inside).toBe(true);
        // Standing parts keep at least the street's previous distance from the thread
        // (0.578 before Phase 8C.4).
        if (box.y[1] > S.groundY + 0.1) {
          for (const z of [box.z[0], (box.z[0] + box.z[1]) / 2, box.z[1]]) {
            const tx = threadPoint(z)[0];
            const gap = Math.max(box.x[0] - tx, tx - box.x[1], 0);
            expect(gap).toBeGreaterThan(0.57);
          }
        }
      }
    }
  });

  it('builds the five-foot way as a structure: arches between the pillars, under the beam', () => {
    const street = buildStreet(TIERS.high!);
    const beamUnderside = S.groundY + S.groundStorey - S.walkwayBeam.height;
    let a = 0;
    for (const row of S.rows) {
      let z0 = row.startZ;
      for (const unit of row.units) {
        if (unit.family === 'straits') {
          const arch = street.arches[a]!;
          a += 1;
          // Spans exactly between the pillars' faces, and meets the beam.
          expect(arch.size[2] + S.pillar).toBeCloseTo(unit.width, 9);
          expect(arch.position[2]).toBeCloseTo(z0 - unit.width / 2, 9);
          expect(arch.position[1] + arch.size[1]).toBeCloseTo(beamUnderside, 9);
        }
        z0 -= unit.width;
      }
    }
    expect(a).toBe(street.arches.length);
    expect(ARCH_CROWN).toBeGreaterThan(0.5);
    expect(ARCH_CROWN).toBeLessThan(1);
  });

  it('keeps roofs behind parapets, and closes every change of height with a party wall', () => {
    for (const unit of units) {
      if (hasParapet(unit)) expect(frontEave(unit)).toBeLessThan(-0.05);
      else expect(frontEave(unit)).toBeLessThanOrEqual(S.roof.eave + 0.05);
    }
    const street = buildStreet(TIERS.low!);
    for (const row of S.rows) {
      let z0 = row.startZ - row.units[0]!.width;
      for (let i = 1; i < row.units.length; i += 1) {
        const [a, b] = [eaveLine(row.units[i - 1]!), eaveLine(row.units[i]!)];
        if (Math.abs(a - b) > 0.001) {
          const wall = street.boxes.find(
            (part) =>
              Math.abs(part.position[2] - z0) < 1e-9 &&
              Math.abs(part.size[1] - Math.abs(a - b)) < 1e-9 &&
              part.size[0] >= S.depth - 1e-9,
          );
          expect(wall).toBeDefined();
        }
        z0 -= row.units[i]!.width;
      }
    }
  });
});

describe('Penang arch geometry (Phase 8C.4)', () => {
  it('is a valid, closed elevation with outward faces at every tier', () => {
    for (const detail of Object.values(TIERS)) {
      const segments = archSegments(detail);
      const geometry = archGeometry(segments, ARCH_CROWN);
      const position = geometry.getAttribute('position');
      const normal = geometry.getAttribute('normal');
      expect(position.count / 3).toBe(archTriangles(detail));
      for (let t = 0; t < position.count; t += 3) {
        const v = [0, 1, 2].map((k) => [
          position.getX(t + k),
          position.getY(t + k),
          position.getZ(t + k),
        ]) as [number, number, number][];
        const [a, b, c] = v as [(typeof v)[0], (typeof v)[0], (typeof v)[0]];
        for (const p of v) {
          expect(p.every(Number.isFinite)).toBe(true);
          expect(Math.abs(p[0])).toBeLessThanOrEqual(0.5);
          expect(p[1]).toBeGreaterThanOrEqual(0);
          expect(p[1]).toBeLessThanOrEqual(1);
          expect(Math.abs(p[2])).toBeLessThanOrEqual(0.5 + 1e-9);
        }
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const n = [
          u[1]! * w[2]! - u[2]! * w[1]!,
          u[2]! * w[0]! - u[0]! * w[2]!,
          u[0]! * w[1]! - u[1]! * w[0]!,
        ];
        expect(Math.hypot(...n) / 2).toBeGreaterThan(1e-5); // no degenerate triangles
        const nx = normal.getX(t);
        expect([nx, normal.getY(t), normal.getZ(t)].every(Number.isFinite)).toBe(true);
        const centre = [
          (a[0] + b[0] + c[0]) / 3,
          (a[1] + b[1] + c[1]) / 3,
          (a[2] + b[2] + c[2]) / 3,
        ];
        if (Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[0] - c[0]) < 1e-9) {
          // An elevation: faces out of the arch's thickness.
          expect(Math.sign(nx)).toBe(Math.sign(a[0]));
        } else {
          // The soffit: faces into the opening, towards the centre of its base.
          expect(normal.getY(t) * -centre[1]! + normal.getZ(t) * -centre[2]!).toBeGreaterThan(0);
        }
      }
      geometry.dispose();
    }
  });
});
