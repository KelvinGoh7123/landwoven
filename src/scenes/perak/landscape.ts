/**
 * Perak landscape geometry (Phase 4 Step 4.1): builds the whole valley, its ranges, the
 * limestone towers and the river, as one indexed, vertex-coloured geometry, once per
 * visit and per quality tier. Nothing here runs while scrolling.
 *
 * Every shape is procedural and deterministic (layered sines, no randomness), so each
 * tier and each visit produce the same landscape; tiers only change how finely the same
 * forms are sampled. See content/perak.ts for the layout and references.
 *
 * Phase 6I.3 adds the valley floor. Phase 8C.2 replaces the limestone towers with
 * massifs (massif.ts): lobed plans, cliffs on some sides and forested slopes on others,
 * grounded aprons and knolled crowns.
 */
import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Vector3 } from 'three';
import { threadPoint } from '../../content/cameraPath.ts';
import { PERAK_LANDSCAPE, type RidgeSpec, type ToneMix } from '../../content/perak.ts';
import type { QualitySettings } from '../../engine/quality.ts';
import { colors } from '../../styles/tokens.ts';
import { SURFACE, type SurfaceKind } from './landscapeMaterial.ts';
import { buildMassif, massifResolution } from './massif.ts';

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
 * The limestone massifs (Phase 8C.2, scenes/perak/massif.ts), each sampled by its own
 * share of the tier's facets and rings.
 */
function massifs(builder: Builder, detail: Detail) {
  const tones = { rock: tone(L.limestone), forest: tone(L.forest) };
  const target = {
    vertex: (x: number, y: number, z: number, colour: Color, exposure: number) =>
      builder.vertex(x, y, z, colour, SURFACE.tower, exposure),
    grid: (first: number, columns: number, rows: number) => builder.grid(first, columns, rows),
    next: () => builder.positions.length / 3,
  };
  for (const spec of L.massifs) {
    buildMassif(
      spec,
      massifResolution(spec, detail.massifSides, detail.massifRings),
      L.groundY,
      tones,
      L.karst,
      target,
    );
  }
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

/**
 * The valley floor (Phase 6I.3): a broad, gently undulating plain, meadow along the river
 * and darker woods towards the ranges, sampled more coarsely on the low tier.
 */
function floor(builder: Builder, detail: Detail) {
  const {
    x: [x0, x1],
    z: [z0, z1],
    cells,
  } = L.floor;
  const share = detail.surfaceDetail >= 2 ? 0.5 : 1 / 3;
  const columns = Math.max(8, Math.round(cells[0] * share));
  const rows = Math.max(8, Math.round(cells[1] * share));
  const meadow = tone(L.floor.meadow);
  const woods = tone(L.floor.woods);
  const colour = new Color();
  const first = builder.positions.length / 3;
  for (let c = 0; c <= columns; c += 1) {
    const x = x0 + ((x1 - x0) * c) / columns;
    for (let r = 0; r <= rows; r += 1) {
      const z = z0 + ((z1 - z0) * r) / rows;
      const n = undulate(x * 0.9 + z * 0.3, 1.7) * 0.5 + undulate(z * 0.7 - x * 0.2, 4.2) * 0.5;
      // Meadow along the river, wooded towards the ranges.
      const fromRiver = Math.abs(x - threadPoint(z)[0] - L.river.offset);
      colour.copy(meadow).lerp(woods, Math.min(1, Math.max(0, fromRiver / 7 + n * 0.25)));
      builder.vertex(x, L.groundY - 0.02 + n * 0.05, z, colour, SURFACE.floor);
    }
  }
  builder.grid(first, columns, rows);
}

export interface LandscapeParts {
  ridges: number;
  massifs: number;
  river: boolean;
  floor: boolean;
}

/** Builds the merged landscape geometry for one tier. */
export function buildLandscape(detail: Detail): {
  geometry: BufferGeometry;
  parts: LandscapeParts;
} {
  const builder = new Builder();
  floor(builder, detail);
  L.ridges.forEach((spec) => ridge(builder, spec, detail));
  massifs(builder, detail);
  river(builder, detail);
  return {
    geometry: builder.geometry(),
    parts: { ridges: L.ridges.length, massifs: L.massifs.length, river: true, floor: true },
  };
}
