/**
 * Perak landscape geometry (Phase 4 Step 4.1): builds the whole valley, its ranges, the
 * limestone towers and the river, as one indexed, vertex-coloured geometry, once per
 * visit and per quality tier. Nothing here runs while scrolling.
 *
 * Every shape is procedural and deterministic (layered sines, no randomness), so each
 * tier and each visit produce the same landscape; tiers only change how finely the same
 * forms are sampled. See content/perak.ts for the layout and references.
 *
 * Phase 6I.3 adds the valley floor and refines the limestone towers: more irregular
 * plans, vertical erosion channels and ledges, wider forested feet, fuller crowns and
 * bare rock only on some faces.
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
 * A limestone tower (a karst form): a broad, sloping, forested foot, steep walls with an
 * irregular plan that taper and bulge into ledges, and an uneven, forested crown of
 * summits and saddles, its highest point off-centre, with ragged treelines. Same rings and sides as before,
 * so the karst form adds no vertices.
 */
function tower(builder: Builder, form: TowerSpec, detail: Detail) {
  const { towerSides: sides, towerRings: rings } = detail;
  const rock = tone(L.limestone);
  const forest = tone(L.forest);
  const colour = new Color();
  const first = builder.positions.length / 3;
  const K = L.karst;
  // Phase 7D: taller, slimmer towers with higher, straighter walls, the same rings and
  // sides (so the same vertices), each scaled by its own share of the rise.
  const spec = {
    ...form,
    height: form.height * (1 + (K.rise - 1) * (form.rise ?? 1)),
    radius: form.radius * K.slender,
  };
  // Share of the height where the walls turn into the crown.
  const wallTop = Math.max(spec.wallTop ?? 0.74, K.walls);
  const taper = spec.taper ?? 0.06;
  const flare = (spec.flare ?? 0.3) * K.skirt;
  const ledges = (spec.ledges ?? 0.05) + K.ledges;
  const crown = (spec.crown ?? 0.15) * K.crown;
  const irregular = spec.irregular ?? 0.12;
  const [peakX, peakZ] = spec.peak ?? [0, 0];
  for (let ring = 0; ring <= rings; ring += 1) {
    const v = ring / rings;
    let y: number;
    let radius: number;
    // How far into the crown this ring is (0 on the walls, 1 at the summit).
    let rise = 0;
    if (v <= 0.5) {
      // Foot and walls: a broad, sloping foot (scree under forest) that steepens into the
      // walls, which keep narrowing towards the top.
      const k = v / 0.5;
      y = spec.height * wallTop * k;
      radius = spec.radius * (1 + flare * (1 - k) ** 2.2 - taper * k ** 1.3);
    } else {
      // Crown: a broad dome that stays wide until near the summit, then closes.
      rise = (v - 0.5) / 0.5;
      const angle = (rise * Math.PI) / 2;
      y = spec.height * (wallTop + (1 - wallTop) * Math.sin(angle));
      radius = spec.radius * (1 - taper) * Math.max(0.08, Math.cos(angle) ** 0.45);
    }
    const lean = y / spec.height;
    // The crown drifts towards its highest point, for an asymmetric summit.
    const crownX = peakX * spec.radius * 0.6 * rise;
    const crownZ = peakZ * spec.radius * 0.6 * rise;
    for (let j = 0; j <= sides; j += 1) {
      const theta = ((j % sides) / sides) * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);
      // Vertical erosion: narrow channels and buttresses down the walls, strongest
      // mid-wall, and horizontal bands of ledges and overhangs.
      const erosion =
        (K.erosion * Math.sin(11 * theta + spec.seed * 4.1) +
          K.erosion * 0.65 * Math.sin(17 * theta + spec.seed * 1.3 + v * 2)) *
          Math.sin(Math.min(1, v / 0.55) * Math.PI) +
        K.bands * Math.sin(v * 13 + theta * 2 + spec.seed);
      const lump =
        1 +
        erosion +
        // An elongated, lopsided plan rather than a drum.
        irregular * Math.sin(2 * theta + spec.seed * 0.9) +
        0.16 * Math.sin(3 * theta + spec.seed) +
        0.09 * Math.sin(5 * theta + spec.seed * 2.3) +
        0.05 * Math.sin(8 * theta + spec.seed * 0.7 + v * 5) +
        // Ledges and overhanging bulges, stronger on some sides than others.
        ledges *
          Math.sin(lean * 9 + spec.seed * 1.7) *
          (0.6 + 0.4 * Math.sin(2 * theta + spec.seed));
      // Summits and saddles: the crown is higher on some sides, highest towards the peak.
      const uneven =
        crown *
          (0.6 * Math.sin(2 * theta + spec.seed * 1.3) +
            0.4 * Math.sin(3 * theta + spec.seed * 3.1)) +
        0.6 * (cos * peakX + sin * peakZ);
      const top = spec.height * wallTop;
      const height = top + (y - top) * Math.max(0.3, 1 + uneven * rise);
      // Forest at the foot and on the crown, bare rock on the walls. Both treelines are
      // ragged: forest climbs higher on some sides and hangs lower on others, and fades
      // into the rock over a band rather than stopping at a level line.
      const share = height / spec.height;
      const footLine = K.footLine + 0.08 * Math.sin(2 * theta + spec.seed * 2.1);
      const crownLine =
        Math.max(0.84, wallTop + 0.04) +
        0.05 * Math.sin(3 * theta + spec.seed * 1.9) +
        0.03 * Math.sin(7 * theta + spec.seed * 0.6);
      const exposed = Math.min(
        Math.max(0, (share - footLine) / 0.14),
        Math.max(0, (crownLine - share) / 0.12),
        1,
      );
      // Bare rock only as cliff faces on some sides, with forest hanging between them in
      // vertical streaks.
      const cliffs = Math.min(
        1,
        Math.max(
          0,
          0.55 +
            K.cliffs * Math.sin(2 * theta + spec.seed * 2.7) +
            0.35 * Math.sin(7 * theta + spec.seed + v * 3),
        ),
      );
      const bare = exposed * cliffs;
      colour.copy(forest).lerp(rock, bare);
      builder.vertex(
        spec.x + spec.lean[0] * lean + crownX + cos * radius * lump,
        L.groundY - 0.04 + height,
        spec.z + spec.lean[1] * lean + crownZ + sin * radius * lump * 0.9,
        colour,
        SURFACE.tower,
        bare,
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
  towers: number;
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
  L.towers.forEach((spec) => tower(builder, spec, detail));
  river(builder, detail);
  return {
    geometry: builder.geometry(),
    parts: { ridges: L.ridges.length, towers: L.towers.length, river: true, floor: true },
  };
}
