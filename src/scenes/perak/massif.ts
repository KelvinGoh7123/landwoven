/**
 * Limestone massifs (Phase 8C.2): the geology of the Perak valley, replacing the Phase 4
 * to 7D towers (rings around one vertical axis, which read as draped columns).
 *
 * Each massif is built from its plan outward and upward:
 * - Plan: the union of a few rotated elliptical lobes (broad, elongated and asymmetric),
 *   smoothed, cut by gullies and given a ragged outline. Sampled as one radius per facet
 *   direction, so it stays one simple grid (no booleans).
 * - Sides: each direction is either a sheer cliff or a steep, convex, forested slope,
 *   with the cliffs mostly towards the open valley and the key light.
 * - Section: a forested talus apron sunk into the valley floor, the wall, and a rounded,
 *   knolled, forested crown whose edge rises and falls around the massif.
 * - Relief: deterministic 3D value noise, never sines (which drew regular stripes):
 *   lumpy canopy on forest, angular blocks and buttresses stretched up the cliffs, and
 *   irregular ledges between the beds.
 *
 * Everything is computed once per visit and per tier; nothing here runs while scrolling.
 * The vertex value passed with each point is its rock exposure (0 forest, 1 bare rock),
 * which the landscape material uses for the rock-to-forest boundary.
 */
import { Color } from 'three';
import type { MassifLobe, MassifSpec } from '../../content/perak.ts';

const TAU = Math.PI * 2;

const hash = (x: number, y: number, z: number) => {
  const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return h - Math.floor(h);
};
const ease = (f: number) => f * f * (3 - 2 * f);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Deterministic 3D value noise, 0 to 1. */
export function valueNoise(x: number, y: number, z: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = ease(x - ix);
  const fy = ease(y - iy);
  const fz = ease(z - iz);
  const at = (dx: number, dy: number, dz: number) => hash(ix + dx, iy + dy, iz + dz);
  return mix(
    mix(mix(at(0, 0, 0), at(1, 0, 0), fx), mix(at(0, 1, 0), at(1, 1, 0), fx), fy),
    mix(mix(at(0, 0, 1), at(1, 0, 1), fx), mix(at(0, 1, 1), at(1, 1, 1), fx), fy),
    fz,
  );
}

/** Distance from the massif's centre along direction (c, s) to the far edge of a lobe. */
export function lobeReach(lobe: MassifLobe, c: number, s: number) {
  const [ox, oz] = lobe.at;
  const [a, b] = lobe.radii;
  const ca = Math.cos(lobe.angle);
  const sa = Math.sin(lobe.angle);
  const du = (c * ca + s * sa) / a;
  const dv = (-c * sa + s * ca) / b;
  const pu = -(ox * ca + oz * sa) / a;
  const pv = -(-ox * sa + oz * ca) / b;
  const A = du * du + dv * dv;
  const B = 2 * (du * pu + dv * pv);
  const C = pu * pu + pv * pv - 1;
  const disc = B * B - 4 * A * C;
  return disc < 0 ? 0 : Math.max(0, (-B + Math.sqrt(disc)) / (2 * A));
}

/** A smooth, periodic variation around the massif (low harmonics only), about -1 to 1. */
const around = (theta: number, seed: number) =>
  0.5 * Math.sin(2 * theta + seed * 1.7) +
  0.32 * Math.sin(3 * theta + seed * 2.6) +
  0.18 * Math.sin(5 * theta + seed * 3.5);

export interface MassifRelief {
  canopy: number;
  rock: number;
  ledges: number;
  scale: number;
}

export interface MassifTarget {
  /** Adds a vertex (position, colour, rock exposure) and returns its index. */
  vertex: (x: number, y: number, z: number, colour: Color, exposure: number) => number;
  /** Indexes a grid of `rows + 1` vertices per column, `columns + 1` columns. */
  grid: (first: number, columns: number, rows: number) => void;
  /** Index of the next vertex. */
  next: () => number;
}

/** Facets around and rings up a massif, from the tier's counts and its share of them. */
export const massifResolution = (spec: MassifSpec, sides: number, rings: number) => ({
  sides: Math.max(12, Math.round(sides * spec.detail)),
  rings: Math.max(8, Math.round(rings * Math.min(1, spec.detail + 0.2))),
});

export function buildMassif(
  spec: MassifSpec,
  resolution: { sides: number; rings: number },
  groundY: number,
  tones: { rock: Color; forest: Color },
  relief: MassifRelief,
  target: MassifTarget,
) {
  const { sides, rings } = resolution;
  const {
    height,
    seed,
    gullies = [],
    gullyDepth = 0.26,
    cliffTop = 0.66,
    rim = 0.14,
    talus = 0.3,
    knolls = 0.5,
    cliffs = 0.75,
    face = 0.15,
  } = spec;

  // Plan: union of the lobes, smoothed over neighbouring facets, then gullies and a
  // ragged outline (noise around the perimeter).
  const reach: number[] = [];
  for (let j = 0; j < sides; j += 1) {
    const theta = (j / sides) * TAU;
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    reach.push(Math.max(0.2, ...spec.lobes.map((lobe) => lobeReach(lobe, c, s))));
  }
  const weights = [1, 3, 4, 3, 1];
  const plan = reach.map((_, j) => {
    let sum = 0;
    for (let k = -2; k <= 2; k += 1) sum += reach[(j + k + sides) % sides]! * weights[k + 2]!;
    const theta = (j / sides) * TAU;
    let cut = 0;
    for (const g of gullies) {
      const d = Math.atan2(Math.sin(theta - g), Math.cos(theta - g));
      cut += gullyDepth * Math.exp(-((d / 0.12) ** 2));
    }
    const ragged =
      (valueNoise(Math.cos(theta) * 2.2 + seed, Math.sin(theta) * 2.2, seed) - 0.5) * 0.14;
    return (sum / 12) * (1 - cut + ragged);
  });

  const colour = new Color();
  const first = target.next();
  const base = groundY - 0.12; // the apron starts just under the floor: never floating
  for (let r = 0; r <= rings; r += 1) {
    const v = r / rings;
    for (let j = 0; j <= sides; j += 1) {
      const jj = j % sides;
      const theta = (jj / sides) * TAU;
      const radius = plan[jj]!;
      // Sheer cliff (1) or steep forested slope (0) on this side.
      const cliff = Math.min(
        1,
        Math.max(0, cliffs - 0.2 + 0.55 * Math.cos(theta - face) + 0.5 * around(theta, seed + 1.9)),
      );
      // The crown's edge rises and falls around the massif: a broken skyline.
      const top = cliffTop + rim * around(theta, seed + 3.3);
      let h: number;
      let scale: number;
      let wall = 0;
      if (v < 0.14) {
        // Talus: a concave, forested apron, tall enough to anchor the walls above the mist.
        const k = v / 0.14;
        h = 0.17 * top * k ** 1.4;
        scale = 1 + talus * (1 - k) ** 1.4;
      } else if (v < 0.72) {
        // The wall: sheer and slightly battered on cliff sides, steep and convex on
        // forested ones.
        const k = (v - 0.14) / 0.58;
        h = top * (0.17 + 0.83 * k);
        scale = mix(1 - 0.42 * k ** 1.5, 1 - 0.06 * k, cliff);
        // Bare rock up to the lip of the cliff, forest only on the last stretch.
        wall = Math.min(1, k * 8, (1 - k) * 14);
      } else {
        // Crown: a rounded, knolled dome, wider over the cliffs than over the slopes.
        const k = (v - 0.72) / 0.28;
        const knoll = knolls * around(theta, seed + 5.2) * Math.sin(Math.PI * Math.min(1, k * 1.3));
        h = top + (1 - top) * Math.sin((k * Math.PI) / 2) * (1 + 0.5 * knoll);
        // The crown steps back from the cliff's lip, so forest never overhangs the wall.
        scale = mix(0.58, 0.88, cliff) * Math.cos((k * Math.PI) / 2) ** 0.85 + 0.02;
      }
      const exposure = Math.min(1, Math.max(0, (cliff - 0.35) / 0.4)) * wall;
      colour.copy(tones.forest).lerp(tones.rock, exposure);
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      const x = spec.x + c * radius * scale;
      const z = spec.z + s * radius * scale;
      const y = base + (height + 0.12) * h;
      // Relief (outwards, horizontal): lumpy canopy; blocks and buttresses stretched up
      // the cliffs; irregular ledges between the beds. None at the summit or the foot.
      const n = relief.scale;
      const canopy =
        (valueNoise(x / n, y / n, z / n) - 0.5) * relief.canopy +
        (valueNoise((x / n) * 2.3 + 9, (y / n) * 2.3, (z / n) * 2.3) - 0.5) * relief.canopy * 0.45;
      const blocks =
        (valueNoise(x / (n * 2.4) + 4, y / (n * 2.6), z / (n * 2.4)) - 0.5) * relief.rock +
        (valueNoise(x / (n * 1.1), y / (n * 1.4) + 3, z / (n * 1.1)) - 0.5) * relief.rock * 0.35;
      const ledge =
        (valueNoise(x / (n * 2), y / (n * 0.35) + 7, z / (n * 2)) - 0.5) * relief.ledges * 2;
      // Canopy relief only pushes outwards on the slopes, inwards near a cliff's lip.
      const lip = v > 0.66 && v < 0.82 ? cliff : 0;
      const amount =
        ((lip > 0 ? -Math.abs(canopy) * lip : canopy) * (1 - exposure) +
          (blocks + ledge) * exposure) *
        Math.min(1, v * 6);
      const offset = v > 0.97 ? 0 : amount;
      target.vertex(x + c * offset, y, z + s * offset, colour, exposure);
    }
  }
  target.grid(first, rings, sides);
}
