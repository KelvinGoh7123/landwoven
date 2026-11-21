/**
 * Perak landscape geometry (Phase 4 Step 4.1): builds the whole valley, its ranges, the
 * limestone towers and the river, as one indexed, vertex-coloured geometry, once per
 * visit and per quality tier. Nothing here runs while scrolling.
 *
 * Every shape is procedural and deterministic (layered sines, no randomness), so each
 * tier and each visit produce the same landscape; tiers only change how finely the same
 * forms are sampled. See content/perak.ts for the layout and references.
 */
import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Vector3 } from 'three';
import { threadPoint } from '../../content/cameraPath.ts';
import {
  PERAK_LANDSCAPE,
  type RidgeSpec,
  type ToneMix,
  type TowerSpec,
} from '../../content/perak.ts';
import type { QualitySettings } from '../../engine/quality.ts';
import { colors } from '../../styles/tokens.ts';
import { SURFACE, type SurfaceKind } from './landscapeMaterial.ts';

type Detail = QualitySettings['perak'];

const L = PERAK_LANDSCAPE;

export const tone = ({ base, toward, amount }: ToneMix) =>
  new Color(colors[base]).lerp(new Color(colors[toward]), amount);

/**
 * Collects vertices, colours, surface data and triangles for one merged geometry. The
 * surface pair (kind, value) drives the procedural material: the value is the rock
 * exposure on towers and the depth across the river channel (0 bank, 1 centre).
 */
class Builder {
  positions: number[] = [];
  colours: number[] = [];
  surfaces: number[] = [];
  indices: number[] = [];

  vertex(x: number, y: number, z: number, colour: Color, kind: SurfaceKind, value = 0) {
    this.positions.push(x, y, z);
    this.colours.push(colour.r, colour.g, colour.b);
    this.surfaces.push(kind, value);
    return this.positions.length / 3 - 1;
  }

  /** A grid of `rows + 1` vertices per column, `columns + 1` columns, starting at `first`. */
  grid(first: number, columns: number, rows: number) {
    const stride = rows + 1;
    for (let c = 0; c < columns; c += 1) {
      for (let r = 0; r < rows; r += 1) {
        const a = first + c * stride + r;
        const b = a + stride;
        this.indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }

  geometry() {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.colours, 3));
    geometry.setAttribute('aSurface', new Float32BufferAttribute(this.surfaces, 2));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
  }
}

/** Deterministic undulation in about -1..1 along a distance `s`. */
const undulate = (s: number, seed: number) =>
  Math.sin(s * 0.55 + seed) * 0.55 +
  Math.sin(s * 1.37 + seed * 2.1) * 0.3 +
  Math.sin(s * 3.1 + seed * 0.7) * 0.15;

/** Flank profile: 1 at the crest, easing to 0 at the foot (rounded, never peaked). */
const flank = (t: number) => {
  const k = Math.min(1, Math.max(0, t));
  return (Math.cos(k * Math.PI) + 1) / 2;
};

function ridge(builder: Builder, spec: RidgeSpec, detail: Detail) {
  const curve = new CatmullRomCurve3(
    spec.crest.map(([x, z, height]) => new Vector3(x, height, z)),
    false,
    'centripetal',
  );
  const length = curve.getLength();
  const columns = Math.max(8, Math.round(length * detail.ridgeSegmentsPerUnit));
  const half = Math.max(2, Math.round(detail.ridgeRows / 2));
  const rows = half * 2;
  const foot = tone(spec.foot);
  const crest = tone(spec.crestTone);
  const point = new Vector3();
  const tangent = new Vector3();
  const colour = new Color();
  const first = builder.positions.length / 3;
  // Widths towards the valley (+side) and away from it.
  const towards = spec.front;
  const away = spec.back;

  for (let c = 0; c <= columns; c += 1) {
    const s = c / columns;
    curve.getPointAt(s, point);
    curve.getTangentAt(s, tangent);
    // Horizontal normal to the crest line, pointing towards the valley.
    const nx = tangent.z * spec.side;
    const nz = -tangent.x * spec.side;
    const norm = Math.hypot(nx, nz) || 1;
    // Tapered ends, so each range rises out of the valley floor instead of being cut.
    const taper = Math.sin(Math.min(1, Math.min(s, 1 - s) * 6) * (Math.PI / 2));
    const height =
      Math.max(0.05, point.y + undulate(s * length, spec.seed) * spec.roughness) * taper;
    for (let r = 0; r <= rows; r += 1) {
      // r = 0 is the far foot, r = half the crest, r = rows the valley foot.
      const u = r < half ? -away * (1 - r / half) : towards * ((r - half) / half);
      const t = Math.abs(u) / (u < 0 ? away : towards);
      // Flanks fold gently along their length, so slopes read as spurs, not a sheet.
      const fold = 1 + 0.12 * Math.sin(s * length * 1.9 + spec.seed + u * 1.3) * (1 - t);
      const profile = flank(t) * fold;
      colour.copy(foot).lerp(crest, Math.pow(Math.min(1, profile), 0.8));
      builder.vertex(
        point.x + (nx / norm) * u,
        L.groundY - 0.06 + height * profile,
        point.z + (nz / norm) * u,
        colour,
        SURFACE.ridge,
      );
    }
  }
  builder.grid(first, columns, rows);
}

/**
 * A limestone tower: a slightly flared, forested foot, steep near-vertical walls with an
 * irregular plan, and a rounded, forested top.
 */
function tower(builder: Builder, spec: TowerSpec, detail: Detail) {
  const { towerSides: sides, towerRings: rings } = detail;
  const rock = tone(L.limestone);
  const forest = tone(L.forest);
  const colour = new Color();
  const first = builder.positions.length / 3;
  const wallTop = 0.74; // share of the height where the walls turn into the rounded top
  for (let ring = 0; ring <= rings; ring += 1) {
    const v = ring / rings;
    let y: number;
    let radius: number;
    if (v <= 0.5) {
      // Foot and walls: a small flare at the base, then almost vertical.
      const k = v / 0.5;
      y = spec.height * wallTop * k;
      radius = spec.radius * (1.22 - 0.22 * Math.min(1, k * 4) - 0.06 * k);
    } else {
      // Rounded top: a quarter ellipse, closing to a small crown.
      const k = (v - 0.5) / 0.5;
      const angle = (k * Math.PI) / 2;
      y = spec.height * (wallTop + (1 - wallTop) * Math.sin(angle));
      radius = spec.radius * 0.94 * Math.max(0.08, Math.cos(angle));
    }
    const lean = y / spec.height;
    // Forest at the foot and on the top, bare rock on the walls.
    const exposed = Math.min(
      Math.max(0, (y / spec.height - 0.12) / 0.12),
      Math.max(0, (0.86 - y / spec.height) / 0.08),
      1,
    );
    colour.copy(forest).lerp(rock, exposed);
    for (let j = 0; j <= sides; j += 1) {
      const theta = ((j % sides) / sides) * Math.PI * 2;
      const lump =
        1 +
        0.16 * Math.sin(3 * theta + spec.seed) +
        0.09 * Math.sin(5 * theta + spec.seed * 2.3) +
        0.05 * Math.sin(8 * theta + spec.seed * 0.7 + v * 5);
      builder.vertex(
        spec.x + spec.lean[0] * lean + Math.cos(theta) * radius * lump,
        L.groundY - 0.04 + y,
        spec.z + spec.lean[1] * lean + Math.sin(theta) * radius * lump * 0.9,
        colour,
        SURFACE.tower,
        exposed,
      );
    }
  }
  builder.grid(first, rings, sides);
}

/**
 * The river: a thin flat ribbon just above the valley floor, three vertices across, so
 * its centre (a pale sheen, `L.river.deep`) differs in tone from its darker banks, with a
 * slow change along its course.
 */
function river(builder: Builder, detail: Detail) {
  const { from, to, offset, meander, width } = L.river;
  const length = from - to;
  const columns = Math.max(8, Math.round(length * detail.ridgeSegmentsPerUnit));
  const bank = tone(L.river.tone);
  const deep = tone(L.river.deep);
  const centreColour = new Color();
  const first = builder.positions.length / 3;
  const centre = (z: number) => threadPoint(z)[0] + offset + Math.sin(z * 0.45 + 1.2) * meander;
  for (let c = 0; c <= columns; c += 1) {
    const z = from - (c / columns) * length;
    const x = centre(z);
    // Direction along the river, for a constant width across it.
    const dx = centre(z - 0.05) - x;
    const norm = Math.hypot(dx, 0.05);
    const across = (width / 2) * (0.85 + 0.15 * Math.sin(z * 1.3));
    // Narrow at both ends, so the river fades into the valley rather than stopping.
    const ends = Math.min(1, (c / columns) * 8, (1 - c / columns) * 8);
    // Deeper reaches and shallower ones alternate slowly along the course.
    centreColour.copy(bank).lerp(deep, 0.75 + 0.25 * Math.sin(z * 0.37 + 0.8));
    for (const sign of [-1, 0, 1]) {
      builder.vertex(
        x + sign * across * ends * (0.05 / norm),
        L.groundY + 0.01,
        z + sign * across * ends * (dx / norm),
        sign === 0 ? centreColour : bank,
        SURFACE.river,
        sign === 0 ? 1 : 0,
      );
    }
  }
  builder.grid(first, columns, 2);
}

export interface LandscapeParts {
  ridges: number;
  towers: number;
  river: boolean;
}

/** Builds the merged landscape geometry for one tier. */
export function buildLandscape(detail: Detail): {
  geometry: BufferGeometry;
  parts: LandscapeParts;
} {
  const builder = new Builder();
  L.ridges.forEach((spec) => ridge(builder, spec, detail));
  L.towers.forEach((spec) => tower(builder, spec, detail));
  river(builder, detail);
  return {
    geometry: builder.geometry(),
    parts: { ridges: L.ridges.length, towers: L.towers.length, river: true },
  };
}
