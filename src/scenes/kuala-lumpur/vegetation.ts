/**
 * Kampung Baru vegetation (Phase 8C.3C): tropical trees with a trunk under several canopy
 * lobes (rounded fruit trees and broad spreading shade trees), coconut palms with curved
 * trunks and crowns of arching, folded fronds, and banana clumps. Silhouettes and layering
 * rather than botany: no individual leaflets, no textures. Deterministic: every variation
 * comes from a plant's own position. Detail follows the tier (`treeSides`): fewer canopy
 * lobes and sides, fronds and trunk facets on lower tiers, never fewer plants.
 */
import type { Color } from 'three';
import {
  KL_CITY,
  type BananaSpec,
  type PalmSpec,
  type TreeSpec,
} from '../../content/kualaLumpur.ts';
import {
  type Builder,
  type Detail,
  G,
  PLAIN,
  type Point,
  type Surface,
  T,
  TIMBER,
  tone,
} from './cityBuilder.ts';

const C = KL_CITY;
const TURN = Math.PI * 2;
// Environmental motion markers on plain surfaces (environmentalMotion.ts); the fragment
// shader ignores a plain variant, so they draw as plain foliage.
const FROND: Surface = { kind: 0, variant: 7 };

const F = {
  light: tone(C.tones.foliageLight),
  deep: tone(C.tones.foliageDeep),
  dry: tone(C.tones.frondDry),
  banana: tone(C.tones.banana),
};

/** A repeatable fraction (0..1) from two numbers. */
const fraction = (a: number, b: number) => {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** A tapering trunk through a curve of points, `sides` facets, without caps. */
function trunk(
  b: Builder,
  points: readonly Point[],
  radii: readonly number[],
  sides: number,
  colour: Color,
  surface: Surface = TIMBER,
) {
  const rings = points.map(([x, y, z], k) =>
    Array.from({ length: sides }, (_, j) => {
      const a = (j / sides) * TURN + k * 0.4;
      const r = radii[k] as number;
      return b.vertex([x + Math.cos(a) * r, y, z + Math.sin(a) * r], colour, 1, surface);
    }),
  );
  for (let k = 1; k < rings.length; k += 1) {
    const lower = rings[k - 1] as number[];
    const upper = rings[k] as number[];
    for (let j = 0; j < sides; j += 1) {
      const n = (j + 1) % sides;
      b.quad(lower[j] as number, lower[n] as number, upper[n] as number, upper[j] as number);
    }
  }
}

interface Lobe {
  /** Direction (radians) and distance (share of the radius) of its centre from the trunk. */
  a: number;
  d: number;
  /** Height of its centre (share of the tree's height), radius (share) and flattening. */
  y: number;
  r: number;
  flat: number;
}

const LOBES: Record<TreeSpec['form'], readonly Lobe[]> = {
  // A rounded fruit tree: one main crown and an upper mass (every tier: the silhouette),
  // then a lower side mass and a second side.
  rounded: [
    { a: 0, d: 0, y: 0.6, r: 1, flat: 0.76 },
    { a: 2.4, d: 0.4, y: 0.78, r: 0.6, flat: 0.84 },
    { a: 0, d: 0.52, y: 0.47, r: 0.62, flat: 0.8 },
    { a: 4.3, d: 0.56, y: 0.53, r: 0.5, flat: 0.8 },
  ],
  // A spreading shade tree: broad, flattened masses on a taller trunk.
  spreading: [
    { a: 0, d: 0, y: 0.73, r: 0.84, flat: 0.5 },
    { a: 4.2, d: 0.48, y: 0.82, r: 0.5, flat: 0.56 },
    { a: 0, d: 0.58, y: 0.64, r: 0.62, flat: 0.5 },
    { a: 2.2, d: 0.62, y: 0.62, r: 0.58, flat: 0.48 },
  ],
};

/**
 * A village tree: a trunk and two (low), three (standard) or four (high) lumpy canopy
 * lobes, darker underneath and lighter on top, so the upper and lower foliage read apart.
 */
export function tree(b: Builder, spec: TreeSpec, detail: Detail) {
  const sides = detail.treeSides;
  const lobes = detail.treeSides <= 4 ? 2 : detail.treeSides <= 6 ? 3 : 4;
  const seed = spec.x * 1.9 + spec.z * 0.7;
  const base = T.trees.clone().lerp(F.light, 0.18 + 0.3 * fraction(spec.x, spec.z));
  const spread = spec.form === 'spreading';
  const trunkTop = spec.height * (spread ? 0.58 : 0.46);
  const tr = 0.02 + spec.radius * 0.045;
  trunk(
    b,
    [
      [spec.x, G, spec.z],
      [spec.x + 0.01, G + trunkTop, spec.z - 0.01],
    ],
    [tr, tr * 0.7],
    sides <= 4 ? 3 : sides <= 6 ? 4 : 5,
    T.palmTrunk,
  );
  LOBES[spec.form].slice(0, lobes).forEach((lobe, index) => {
    const a = seed + lobe.a;
    const cx = spec.x + Math.cos(a) * lobe.d * spec.radius;
    const cz = spec.z + Math.sin(a) * lobe.d * spec.radius;
    const cy = G + spec.height * lobe.y;
    // With fewer lobes (lower tiers) the main crown is a little fuller, so the canopy
    // keeps its spread.
    const fuller = index === 0 ? [1.14, 1.05, 1][lobes - 2] : 1;
    const r = spec.radius * lobe.r * (fuller as number);
    const rs = r * lobe.flat;
    // The main lobe carries the silhouette; the smaller ones need fewer facets.
    const n = index === 0 ? sides : Math.max(4, sides - 2);
    const tint = base.clone().lerp(F.light, index === 0 ? 0 : 0.08 * index);
    const under = tint.clone().lerp(F.deep, 0.55);
    const top = tint.clone().lerp(F.light, 0.35);
    const bottom = b.vertex([cx, cy - rs * 0.8, cz], under);
    const apex = b.vertex([cx, cy + rs, cz], top);
    const ring = (y: number, k: number, offset: number, colour: Color) =>
      Array.from({ length: n }, (_, j) => {
        const angle = (j / n) * TURN + offset + seed;
        const lump = 1 + 0.13 * Math.sin(angle * 3 + seed * 2 + index);
        return b.vertex(
          [cx + Math.cos(angle) * r * k * lump, y, cz + Math.sin(angle) * r * k * lump],
          colour,
        );
      });
    const lower = ring(cy - rs * 0.25, 0.96, 0, tint.clone().lerp(F.deep, 0.25));
    const upper = ring(cy + rs * 0.42, 0.78, Math.PI / n, tint);
    for (let j = 0; j < n; j += 1) {
      const k = (j + 1) % n;
      b.tri(bottom, lower[k] as number, lower[j] as number);
      b.quad(lower[j] as number, lower[k] as number, upper[k] as number, upper[j] as number);
      b.tri(upper[j] as number, upper[k] as number, apex);
    }
  });
}

/**
 * A coconut palm: a gently curved, tapering trunk swelling at its foot, a few coconuts
 * under the crown (standard and high), and a crown of fronds that arch and droop by age:
 * young fronds rise, older ones hang lower and drier. Each frond is folded along its
 * midrib, narrow at its stalk and tip.
 */
export function palm(b: Builder, spec: PalmSpec, detail: Detail) {
  // Each palm's phase as a fraction of a turn (environmental-motion marks, kept).
  const seed = ((((spec.x * 2.3) % TURN) + TURN) % TURN) / TURN;
  const [lx, lz] = spec.lean;
  const sides = detail.treeSides <= 4 ? 3 : detail.treeSides <= 6 ? 4 : 5;
  const segments = detail.treeSides <= 4 ? 2 : 3;
  const along = (t: number): Point => [
    spec.x + lx * Math.pow(t, 1.6),
    G + spec.height * t,
    spec.z + lz * Math.pow(t, 1.6),
  ];
  const points = Array.from({ length: segments + 1 }, (_, k) => along(k / segments));
  const radii = points.map((_, k) => {
    const t = k / segments;
    return t === 0 ? 0.034 : 0.024 - 0.008 * t;
  });
  trunk(b, points, radii, sides, T.palmTrunk);
  const top = along(1);
  if (detail.treeSides > 4) {
    // Coconuts: a small cluster under the crown.
    const c: Point = [top[0] + lx * 0.05, top[1] - 0.045, top[2] + lz * 0.05];
    const r = 0.03;
    const nut = F.dry.clone().lerp(T.palmTrunk, 0.4);
    const ends = [
      [c[0], c[1] + r, c[2]],
      [c[0], c[1] - r, c[2]],
    ] as const;
    const around = [0, 1, 2, 3].map((j) => {
      const a = (j / 4) * TURN + seed;
      return b.vertex([c[0] + Math.cos(a) * r, c[1], c[2] + Math.sin(a) * r], nut);
    });
    ends.forEach((p, k) => {
      const apex = b.vertex(p, nut);
      for (let j = 0; j < 4; j += 1) {
        const n = (j + 1) % 4;
        if (k === 0) b.tri(around[j] as number, around[n] as number, apex);
        else b.tri(around[n] as number, around[j] as number, apex);
      }
    });
  }
  const fronds = detail.treeSides <= 4 ? 7 : detail.treeSides <= 6 ? 8 : 10;
  const steps = detail.treeSides <= 4 ? [0, 0.5, 1] : [0, 0.4, 0.75, 1];
  const scale = 0.86 + (0.14 * spec.height) / 1.5;
  for (let i = 0; i < fronds; i += 1) {
    const age = i % 3;
    const angle = (i / fronds) * TURN + spec.x * 1.7 + 0.32 * Math.sin(i * 2.7 + spec.x * 3.1);
    const length = (0.37 + 0.09 * fraction(i, spec.z)) * scale * (age === 2 ? 0.94 : 1);
    const rise = [0.5, 0.26, 0.02][age] as number;
    const droop = [0.3, 0.42, 0.56][age] as number;
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    const colour = T.palmFrond
      .clone()
      .lerp(age === 2 ? F.dry : F.light, age === 2 ? 0.35 : age === 0 ? 0.12 : 0);
    const tipColour = colour.clone().lerp(F.deep, 0.25);
    const rows = steps.map((t) => {
      const width = t === 1 ? 0 : 0.012 + 0.072 * Math.sin(Math.min(1, t * 1.35) * Math.PI * 0.85);
      const p: Point = [
        top[0] + dx * length * t,
        top[1] + length * (rise * t - droop * 1.6 * t * t),
        top[2] + dz * length * t,
      ];
      const wx = -dz * width;
      const wz = dx * width;
      const c = t > 0.6 ? tipColour : colour;
      // Folded along the midrib: the edges hang below the rib.
      const fold = width * 0.45;
      return [
        b.vertex([p[0] + wx, p[1] - fold, p[2] + wz], c, 1, FROND, t, seed, 1),
        b.vertex(p, c, 1, FROND, t, seed, 1),
        b.vertex([p[0] - wx, p[1] - fold, p[2] - wz], c, 1, FROND, t, seed, 1),
      ] as const;
    });
    for (let k = 1; k < rows.length; k += 1) {
      const [l0, s0, r0] = rows[k - 1] as readonly [number, number, number];
      const [l1, s1, r1] = rows[k] as readonly [number, number, number];
      if (k === rows.length - 1) {
        b.tri(l0, s0, s1);
        b.tri(s0, r0, s1);
      } else {
        b.quad(l0, s0, s1, l1);
        b.quad(s0, r0, r1, s1);
      }
    }
  }
}

/** A banana clump: two short pseudo-stems and broad leaves folded along their midribs. */
export function banana(b: Builder, spec: BananaSpec, detail: Detail) {
  const stem = F.banana.clone().lerp(T.palmTrunk, 0.45);
  const stems: readonly (readonly [number, number, number])[] = [
    [0, 0, 0.55],
    [0.07, -0.05, 0.42],
  ];
  stems.forEach(([ox, oz, k]) =>
    trunk(
      b,
      [
        [spec.x + ox, G, spec.z + oz],
        [spec.x + ox, G + spec.height * k, spec.z + oz],
      ],
      [0.022, 0.016],
      3,
      stem,
      PLAIN,
    ),
  );
  const leaves = detail.treeSides <= 4 ? 4 : 6;
  for (let i = 0; i < leaves; i += 1) {
    const [ox, oz, k] = stems[i % 2] as readonly [number, number, number];
    const a = i * 2.1 + spec.x * 3 + (i % 2) * 0.5;
    const dx = Math.cos(a);
    const dz = Math.sin(a);
    const length = spec.height * (0.62 + 0.12 * fraction(i, spec.x));
    const base: Point = [spec.x + ox, G + spec.height * k, spec.z + oz];
    const colour = F.banana.clone().lerp(F.light, 0.12 * (i % 3));
    const rows = [0, 0.5, 1].map((t) => {
      const width = [0.014, 0.075, 0][Math.round(t * 2)] as number;
      const p: Point = [
        base[0] + dx * length * t,
        base[1] + length * (0.55 * t - 0.75 * t * t),
        base[2] + dz * length * t,
      ];
      const fold = width * 0.35;
      return [
        b.vertex([p[0] - dz * width, p[1] - fold, p[2] + dx * width], colour),
        b.vertex(p, colour),
        b.vertex([p[0] + dz * width, p[1] - fold, p[2] - dx * width], colour),
      ] as const;
    });
    const [l0, s0, r0] = rows[0] as readonly [number, number, number];
    const [l1, s1, r1] = rows[1] as readonly [number, number, number];
    const [, s2] = rows[2] as readonly [number, number, number];
    b.quad(l0, s0, s1, l1);
    b.quad(s0, r0, r1, s1);
    b.tri(l1, s1, s2);
    b.tri(s1, r1, s2);
  }
}
