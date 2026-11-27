/**
 * Phase 6I.3, premium environments: the approved compositional and architectural
 * decisions, kept as properties of the content so later changes cannot quietly undo them.
 */
import { describe, expect, it } from 'vitest';
import { cameraPoses, KNOT_DEPTHS, threadPoint } from './cameraPath.ts';
import { KL_CITY } from './kualaLumpur.ts';
import { PENANG_STREET, shophouseCharacter, type ShophouseUnit } from './penang.ts';
import { PERAK_LANDSCAPE } from './perak.ts';

describe('Kuala Lumpur arrival (Phase 6I.3)', () => {
  const pose = cameraPoses.find((entry) => entry.section === 'kuala-lumpur');
  const knot = threadPoint(KNOT_DEPTHS['kuala-lumpur']);

  it('looks up from a lower viewpoint towards the city, past the knot', () => {
    if (!pose) throw new Error('no Kuala Lumpur pose');
    const [px, py, pz] = pose.position;
    const [tx, ty, tz] = pose.target;
    // The view tilts upwards a little: the target stands above the knot.
    expect(ty).toBeGreaterThan(knot[1]);
    // A low camera: well under the old pitch of 0.46 rad, but still above the target.
    const pitch = Math.atan2(py - ty, Math.hypot(px - tx, pz - tz));
    expect(pitch).toBeGreaterThan(0);
    expect(pitch).toBeLessThan(0.3);
    // Turned towards the city (-z): the camera stands on the knot's +z side.
    expect(pz).toBeGreaterThan(tz);
  });

  it('keeps the departure waypoint, so the turn to the epilogue stays gentle (6H)', () => {
    expect(pose?.via).toBeDefined();
  });
});

describe('Kuala Lumpur city (Phase 6I.3)', () => {
  it('composes a varied skyline: distinct heights, families, setbacks and façades', () => {
    const heights = KL_CITY.towers.map((tower) => tower.height);
    expect(new Set(heights).size).toBeGreaterThanOrEqual(KL_CITY.towers.length - 2);
    expect(Math.max(...heights) / Math.min(...heights)).toBeGreaterThan(1.5);
    // Phase 8C.3B: every architectural family, each crown form within it, is used.
    expect(new Set(KL_CITY.towers.map((tower) => tower.family))).toEqual(
      new Set(['pair', 'stepped', 'tapered', 'glass', 'residential']),
    );
    for (const family of ['pair', 'tapered'] as const) {
      expect(
        new Set(KL_CITY.towers.filter((t) => t.family === family).map((t) => t.variant ?? 0)),
      ).toEqual(new Set([0, 1]));
    }
    expect(new Set(KL_CITY.towers.map((tower) => tower.facade))).toEqual(
      new Set(['curtain', 'banded', 'ribbed']),
    );
    // The tallest tower is one of the principal pair, the composition's centre.
    const tallest = KL_CITY.towers.find((tower) => tower.height === Math.max(...heights));
    expect(tallest?.family).toBe('pair');
    // No two towers share a silhouette.
    const silhouettes = KL_CITY.towers.map((tower) =>
      JSON.stringify([
        tower.height,
        tower.family,
        tower.variant ?? 0,
        tower.setbacks,
        tower.width,
        tower.depth,
      ]),
    );
    expect(new Set(silhouettes).size).toBe(KL_CITY.towers.length);
  });

  it('places the river between the kampung and the towers', () => {
    // The river's z at x, along its course (piecewise linear), or null beyond its ends.
    const path = KL_CITY.river.path;
    const riverZ = (x: number) => {
      for (let i = 1; i < path.length; i += 1) {
        const [x0, z0] = path[i - 1] as readonly [number, number];
        const [x1, z1] = path[i] as readonly [number, number];
        if ((x - x0) * (x - x1) <= 0) return z0 + ((z1 - z0) * (x - x0)) / (x1 - x0);
      }
      return null;
    };
    const half = KL_CITY.river.width / 2;
    for (const house of KL_CITY.houses) {
      const z = riverZ(house.x);
      if (z !== null) expect(house.z - house.length / 2).toBeGreaterThan(z + half);
    }
    for (const tower of [...KL_CITY.towers, ...KL_CITY.midrise]) {
      const z = riverZ(tower.x);
      // The podium (0.62 of the plan either side) stays clear of the water.
      if (z !== null)
        expect(tower.z + Math.max(tower.width, tower.depth) * 0.62).toBeLessThan(z - half);
    }
  });

  it('keeps the palms few, among the houses, and taller than the roofs', () => {
    expect(KL_CITY.palms.length).toBeGreaterThan(0);
    expect(KL_CITY.palms.length).toBeLessThanOrEqual(6);
    const roofs = KL_CITY.houses.map((house) => house.raise + house.wall + house.roofHeight);
    for (const palm of KL_CITY.palms) {
      expect(palm.height).toBeGreaterThan(Math.max(...roofs));
      // Among the houses: within a short walk of one, never standing in one.
      const nearest = Math.min(
        ...KL_CITY.houses.map((house) => Math.hypot(palm.x - house.x, palm.z - house.z)),
      );
      expect(nearest).toBeLessThan(1.8);
      expect(nearest).toBeGreaterThan(0.5);
    }
  });

  it('grounds the towers and keeps the warm village and the cool towers apart', () => {
    expect(KL_CITY.towerFootAlpha).toBeGreaterThanOrEqual(0.5);
    expect(KL_CITY.tones.timber.base).toBe('kl-river');
    expect(KL_CITY.tones.towerTop.base).toBe('kl-glass');
    // Lit windows stay a restrained scatter.
    expect(KL_CITY.surface.litPanes).toBeGreaterThan(0);
    expect(KL_CITY.surface.litPanes).toBeLessThanOrEqual(0.15);
  });
});

describe('Perak landscape (Phase 6I.3; massifs since Phase 8C.2)', () => {
  const massifs = PERAK_LANDSCAPE.massifs;
  /** Furthest extent of a massif's lobes from its centre. */
  const extent = (m: (typeof massifs)[number]) =>
    Math.max(...m.lobes.map(({ at, radii }) => Math.hypot(...at) + Math.max(...radii)));

  it('composes near, middle and distant massifs, the great massif the largest', () => {
    const near = massifs.filter((m) => m.z > -24);
    const middle = massifs.filter((m) => m.z <= -24 && m.z > -36);
    const distant = massifs.filter((m) => m.z <= -36);
    expect(near.length).toBeGreaterThanOrEqual(2);
    expect(middle.length).toBeGreaterThanOrEqual(2);
    expect(distant.length).toBeGreaterThanOrEqual(1);
    // The largest massif in the middle distance is broad, not a tower: much wider than high
    // relative to the old towers (radius under 1 for a height of up to 2.7).
    const great = middle.reduce((a, b) => (extent(b) > extent(a) ? b : a));
    expect(extent(great)).toBeGreaterThan(great.height * 0.8);
    // Distant massifs are sampled more coarsely than the near ones.
    for (const m of distant) expect(m.detail).toBeLessThan(Math.min(...near.map((n) => n.detail)));
  });

  it('gives every massif its own seed and form, never a repeated silhouette', () => {
    expect(new Set(massifs.map((m) => m.seed)).size).toBe(massifs.length);
    const forms = massifs.map((m) => JSON.stringify([m.height, m.lobes]));
    expect(new Set(forms).size).toBe(massifs.length);
  });

  it('keeps the massifs beyond the thread, clear of the Perak knot', () => {
    const [kx, , kz] = threadPoint(KNOT_DEPTHS.perak);
    for (const m of massifs.filter((massif) => massif.z > -38)) {
      // On the far (-x) side of the thread, and well away from the knot.
      expect(m.x + extent(m) * 0.6).toBeLessThan(threadPoint(m.z)[0]);
      expect(Math.hypot(m.x - kx, m.z - kz)).toBeGreaterThan(extent(m) + 2);
    }
  });

  it('puts the valley floor under every massif and the river, out to beyond them', () => {
    const { x, z } = PERAK_LANDSCAPE.floor;
    for (const m of massifs) {
      expect(m.x - extent(m)).toBeGreaterThan(x[0]);
      expect(m.x + extent(m)).toBeLessThan(x[1]);
      expect(m.z + extent(m)).toBeLessThan(z[0]);
      expect(m.z - extent(m)).toBeGreaterThan(z[1]);
    }
    expect(PERAK_LANDSCAPE.river.from).toBeLessThan(z[0]);
    expect(PERAK_LANDSCAPE.river.to).toBeGreaterThan(z[1]);
  });
});

describe('Penang street (Phase 6I.3)', () => {
  const units: readonly ShophouseUnit[] = PENANG_STREET.rows.flatMap(
    (row): readonly ShophouseUnit[] => row.units,
  );
  const characters = units.map((unit, index) => shophouseCharacter(index, unit));

  it('differentiates every pair of neighbouring shophouses', () => {
    for (let i = 1; i < characters.length; i += 1) {
      const [a, b] = [characters[i - 1], characters[i]];
      expect(a?.shutter).not.toBe(b?.shutter);
      // Phase 8C.4: neighbours of one family (a run) still differ in colour or proportion.
      if (a?.family === b?.family) {
        const [ua, ub] = [units[i - 1], units[i]];
        expect(a?.tone !== b?.tone || ua?.width !== ub?.width || ua?.storeys !== ub?.storeys).toBe(
          true,
        );
      }
    }
  });

  it('groups the shophouse families in runs, as rows were built (Phase 8C.4)', () => {
    for (const row of PENANG_STREET.rows) {
      const families = row.units.map((unit) => unit.family);
      // Every run of one family along a row is at least two units long.
      let run = 1;
      for (let i = 1; i <= families.length; i += 1) {
        if (families[i] === families[i - 1]) run += 1;
        else {
          expect(run).toBeGreaterThanOrEqual(2);
          run = 1;
        }
      }
    }
  });

  it('uses every family, some pastels and every shutter colour along the street', () => {
    expect(new Set(characters.map((c) => c.family))).toEqual(
      new Set(['early', 'southern', 'straits', 'deco']),
    );
    const pastels = new Set<unknown>(PENANG_STREET.character.pastels);
    const pastelUnits = characters.filter((c) => pastels.has(c.tone)).length;
    expect(pastelUnits).toBeGreaterThan(0);
    // Restrained: most units keep the period tones.
    expect(pastelUnits).toBeLessThan(characters.length / 3);
    expect(new Set(characters.map((c) => c.shutter)).size).toBe(
      PENANG_STREET.character.shutters.length,
    );
  });

  it('runs the road between the kerbs and on beyond both ends of the rows', () => {
    const { x, z } = PENANG_STREET.road;
    const [far, near] = PENANG_STREET.rows;
    expect(x[0]).toBe(far?.frontX);
    expect(x[1]).toBe(near?.frontX);
    for (const row of PENANG_STREET.rows) {
      const end = row.startZ - row.units.reduce((sum, unit) => sum + unit.width, 0);
      expect(z[0]).toBeGreaterThan(row.startZ);
      expect(z[1]).toBeLessThan(end);
    }
  });
});
