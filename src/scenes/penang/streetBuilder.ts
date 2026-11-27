/**
 * Penang street layout (Phase 8C.4: moved out of PenangStreet.tsx, so the street can be
 * built and measured without a renderer). Every part is a scaled unit shape: a box, a
 * pitched-roof prism or an arched opening, with its colour and procedural surface. All
 * three are drawn as instanced meshes sharing one material (PenangStreet.tsx).
 *
 * The heritage streetscape (Phase 8C.4) builds four shophouse families (content/penang.ts)
 * on one structural frame: square pillars on the party walls carry a beam under the upper
 * façade, so the five-foot way reads as built; party-wall piers rise over the pillars;
 * where neighbours differ in height, the taller one's side wall rises above the lower
 * roof; and fronts with parapets keep their roofs behind them. Every tier builds every
 * family and the frame; the tiers differ in mouldings, joinery and the arches' smoothness.
 */
import { BufferGeometry, Color, Float32BufferAttribute } from 'three';
import {
  PENANG_STREET,
  shophouseCharacter,
  type ShophouseFamily,
  type ShophouseRow,
  type ShophouseUnit,
  type ToneMix,
} from '../../content/penang.ts';
import type { QualitySettings } from '../../engine/quality.ts';
import { colors, type ColorToken } from '../../styles/tokens.ts';
import { SURFACE, type Surface } from './streetSurface.ts';

/** A placed unit shape: centre (base centre for prisms and arches), size, colour, surface. */
export interface Part {
  position: [number, number, number];
  size: [number, number, number];
  color: Color;
  surface: Surface;
}

export interface Street {
  boxes: Part[];
  prisms: Part[];
  arches: Part[];
}

type Detail = QualitySettings['penang'];
type Vec = [number, number, number];

/** Unit prism: base -0.5..0.5 on x at y = 0, ridge at y = 1, along z -0.5..0.5. */
export function prismGeometry() {
  const a0 = [-0.5, 0, -0.5];
  const a1 = [-0.5, 0, 0.5];
  const b0 = [0.5, 0, -0.5];
  const b1 = [0.5, 0, 0.5];
  const c0 = [0, 1, -0.5];
  const c1 = [0, 1, 0.5];
  const triangles = [
    [a1, b1, c1], // gable ends
    [a0, c0, b0],
    [a0, a1, c1], // roof slopes
    [a0, c1, c0],
    [b1, b0, c0],
    [b1, c0, c1],
    [a0, b0, b1], // soffit, seen from the walkway
    [a0, b1, a1],
  ];
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(triangles.flat(2), 3));
  geometry.computeVertexNormals(); // non-indexed, so normals stay flat
  return geometry;
}

/** Segments in each arch's curve, by tier: the same opening, smoother where it is near. */
export const archSegments = (detail: Detail) =>
  detail.streetDetail ? 8 : detail.facadeDetail ? 6 : 4;

/** Triangles in one arch: both faces and the soffit, two per segment each. */
export const archTriangles = (detail: Detail) => archSegments(detail) * 6;

/**
 * Unit arch (Phase 8C.4): the plaster spandrel between two pillars under the walkway
 * beam, with a semi-elliptical opening cut from its base. It spans -0.5..0.5 along z and
 * -0.5..0.5 across x (its thickness), from y = 0 (the springing) to y = 1 (the beam); the
 * opening rises to `crown` (0 to 1) at the centre. Symmetric, so instances are only ever
 * scaled and translated, never mirrored. Faces: the two elevations and the soffit of the
 * opening; the top lies under the beam and the ends against the pillars.
 */
export function archGeometry(segments: number, crown: number) {
  const positions: number[] = [];
  const triangle = (a: Vec, b: Vec, c: Vec, outward: Vec) => {
    // Wind each triangle so that its face normal points `outward`.
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [
      u[1]! * v[2]! - u[2]! * v[1]!,
      u[2]! * v[0]! - u[0]! * v[2]!,
      u[0]! * v[1]! - u[1]! * v[0]!,
    ];
    const ordered = n[0]! * outward[0] + n[1]! * outward[1] + n[2]! * outward[2] >= 0;
    positions.push(...a, ...(ordered ? b : c), ...(ordered ? c : b));
  };
  const curve = (i: number): [number, number] => {
    const angle = (Math.PI * i) / segments;
    return [0.5 * Math.cos(angle), crown * Math.sin(angle)]; // [z, y]
  };
  for (let i = 0; i < segments; i += 1) {
    const [z0, y0] = curve(i);
    const [z1, y1] = curve(i + 1);
    for (const x of [-0.5, 0.5]) {
      // Elevation: the strip between the opening's curve and the top.
      const out: Vec = [x, 0, 0];
      triangle([x, y0, z0], [x, y1, z1], [x, 1, z1], out);
      triangle([x, y0, z0], [x, 1, z1], [x, 1, z0], out);
    }
    // Soffit: faces into the opening, towards the centre of its base.
    const mz = (z0 + z1) / 2;
    const my = (y0 + y1) / 2;
    const inward: Vec = [0, -my, -mz];
    triangle([-0.5, y0, z0], [0.5, y0, z0], [0.5, y1, z1], inward);
    triangle([-0.5, y0, z0], [0.5, y1, z1], [-0.5, y1, z1], inward);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals(); // non-indexed: flat, per face
  return geometry;
}

const S = PENANG_STREET;
const CH = S.character;
const F = S.families;

/** The arch's opening as a share of its height (springing to the beam). */
export const ARCH_CROWN =
  (F.straits.crown - F.straits.springing) /
  (S.groundStorey - S.walkwayBeam.height - F.straits.springing);

const sky = new Color(colors[S.materials.sky]);

/** A palette mix, toned towards the dusk sky (by `S.dusk` plus `extraDusk`). */
function shade(tone: ToneMix, extraDusk = 0, lightness = 1) {
  return new Color(colors[tone.base])
    .lerp(new Color(colors[tone.toward]), tone.amount)
    .multiplyScalar(lightness)
    .lerp(sky, S.dusk + extraDusk);
}

const mixToward = (color: Color, token: ColorToken, amount: number) =>
  color.clone().lerp(new Color(colors[token]), amount);

/** Small deterministic variation in -1..1 for unit `index` (no randomness per visit). */
const vary = (index: number, step: number, period: number) =>
  ((index * step) % period) / ((period - 1) / 2) - 1;

/** Height of one upper storey for a family (the early family is lower). */
export const upperStoreyOf = (family: ShophouseFamily) =>
  family === 'early' ? F.early.upperStorey : S.upperStorey;

/** Height of a unit's eave line above the street. */
export const eaveLine = (unit: ShophouseUnit) =>
  S.groundStorey + (unit.storeys - 1) * upperStoreyOf(unit.family);

/** Whether a unit's front is a parapet that hides its roof. */
export const hasParapet = (unit: ShophouseUnit) =>
  unit.family === 'deco' || (unit.family === 'straits' && unit.storeys === 3);

/** How far a unit's eave oversails its front (0 behind a parapet). */
export const frontEave = (unit: ShophouseUnit) =>
  hasParapet(unit) ? -0.06 : unit.family === 'early' ? F.early.eave : S.roof.eave;

/** Lays out every box, roof prism and arch of the street for one detail level. */
export function buildStreet(detail: Detail): Street {
  const M = S.materials;
  const boxes: Part[] = [];
  const prisms: Part[] = [];
  const arches: Part[] = [];
  const trim = shade(M.trim);
  const partyWall = shade(M.partyWall);
  const door = shade(M.door, -0.15);
  const floor = shade(M.floor, 0.1);
  const kerb = shade(M.kerb, 0.05);
  const grille = shade(M.grille, -0.05);
  const { surround: s, pillar: p } = S;
  const B = S.walkwayBeam;
  let index = 0;

  const placeRow = (row: ShophouseRow) => {
    // u: across the row, + towards the street, 0 on the upper façade line.
    const x = (u: number) => row.frontX + row.facing * u;
    const y = (height: number) => S.groundY + height;
    const box = (
      u: number,
      h: number,
      z: number,
      size: Part['size'],
      color: Color,
      surface: Surface = SURFACE.plaster,
    ) => boxes.push({ position: [x(u), y(h), z], size, color, surface });
    const prism = (
      u: number,
      h: number,
      z: number,
      size: Part['size'],
      color: Color,
      surface: Surface,
    ) => prisms.push({ position: [x(u), y(h), z], size, color, surface });

    /**
     * A five-foot-way pillar on a party wall, in its family's form. `inward` is the side
     * the beam continues on (0: both; -1 or 1 at the ends of the row, along z), so a
     * bracket head never spreads where there is no beam to carry.
     */
    const pillar = (z: number, family: ShophouseFamily, inward: -1 | 0 | 1) => {
      const along = family === 'deco' ? F.deco.pier : p;
      box(-p / 2, S.groundStorey / 2, z, [p, S.groundStorey, along], trim);
      if (!detail.facadeDetail || family === 'deco') return; // deco: plain, flush piers
      // A plinth at the base (Phase 7B.1).
      box(-p / 2, 0.045, z, [p + 0.026, 0.09, p + 0.026], trim);
      box(-p / 2, 0.096, z, [p + 0.012, 0.014, p + 0.012], trim);
      const capital = S.groundStorey - B.height;
      if (family === 'southern') {
        // A stepped bracket head spreading along the beam (GTWHI: "Chinese pillar head").
        for (const [level, spread] of [
          [capital - 0.01, 0.08],
          [capital - 0.028, 0.04],
        ] as const) {
          const along = inward === 0 ? p + spread : p + spread / 2;
          box(-p / 2, level, z + (inward * spread) / 4, [p, 0.018, along], trim);
        }
      } else if (family === 'straits') {
        // A plain stepped capital (Phase 7B.1): no carved ornament.
        box(-p / 2, capital - 0.016, z, [p + 0.034, 0.032, p + 0.034], trim);
        box(-p / 2, capital - 0.042, z, [p + 0.016, 0.02, p + 0.016], trim);
      } else {
        box(-p / 2, capital - 0.012, z, [p + 0.02, 0.024, p + 0.02], trim);
      }
    };
    const gable = (z: number, top: number) =>
      prism(
        -S.depth / 2,
        top,
        z,
        [S.depth + 0.03, S.roof.rise + 0.04, 0.045],
        partyWall,
        SURFACE.plaster,
      );

    /** One storey's shuttered windows, framed, for the early and straits families. */
    const framedWindows = (
      unit: ShophouseUnit,
      storeyBase: number,
      z0: number,
      w: number,
      shutter: Color,
      fanlight: boolean,
      hood: boolean,
    ) => {
      const bayWidth = w / unit.bays;
      const windowWidth = bayWidth * S.window.widthShare;
      const sill = storeyBase + S.window.sill;
      const h = sill + S.window.height / 2;
      for (let bay = 0; bay < unit.bays; bay += 1) {
        const zc = z0 - (bay + 0.5) * bayWidth;
        // Shutters close flush with the wall plane; with façade detail the frame stands
        // proud of them (Phase 7B.1), so they sit back in a reveal.
        const leafU = detail.facadeDetail ? 0.007 : 0.012;
        const leafSize: Part['size'] = [0.016, S.window.height, windowWidth / 2 - 0.006];
        if (detail.shutterLeaves === 2) {
          box(leafU, h, zc + windowWidth / 4, leafSize, shutter, SURFACE.louvre);
          box(leafU, h, zc - windowWidth / 4, leafSize, shutter, SURFACE.louvre);
        } else {
          box(leafU, h, zc, [0.016, S.window.height, windowWidth], shutter, SURFACE.louvre);
        }
        const fan = sill + S.window.height + CH.fanlight.gap;
        if (fanlight) {
          // A louvred fanlight vent over the window (Phase 6I.3).
          box(
            leafU - 0.002,
            fan,
            zc,
            [0.014, CH.fanlight.height, windowWidth],
            door,
            SURFACE.louvre,
          );
        }
        // The sill projects on every tier: the line of shade under each opening.
        box(
          S.reveal / 2 + 0.006,
          sill - 0.012,
          zc,
          [S.reveal + 0.012, 0.024, windowWidth + s * 3 + 0.026],
          trim,
        );
        if (detail.facadeDetail) {
          // One framed opening: jambs, a head and, with a fanlight, a transom between
          // them, all standing `reveal` proud of the shutters.
          const R = S.reveal;
          const f = s * 1.5;
          const head = fanlight ? fan + CH.fanlight.height / 2 : sill + S.window.height;
          const jambH = head - sill;
          for (const side of [-1, 1]) {
            box(
              R / 2,
              sill + jambH / 2,
              zc + side * (windowWidth / 2 + f / 2),
              [R, jambH, f],
              trim,
            );
          }
          box(R / 2, head + f / 2, zc, [R, f, windowWidth + f * 2], trim);
          if (fanlight) {
            box(
              R / 2 - 0.006,
              sill + S.window.height + CH.fanlight.gap / 2 - 0.02,
              zc,
              [R - 0.012, 0.016, windowWidth],
              trim,
            );
          }
          if (hood) {
            box(
              R / 2 + 0.008,
              head + f + 0.011,
              zc,
              [R + 0.016, 0.022, windowWidth + f * 2 + 0.03],
              trim,
            );
          }
        }
      }
    };

    /**
     * A continuous band of narrow shutters across the frontage (the southern and deco
     * families): a dark timber frame behind the leaves, so the gaps between them read as
     * mullions, and a fanlight strip over them.
     */
    const windowBand = (
      unit: ShophouseUnit,
      storeyBase: number,
      zMid: number,
      w: number,
      shutter: Color,
      share: number,
      fanlight: boolean,
      opening: { sill: number; height: number } = S.window,
    ) => {
      const bandWidth = w * share;
      const sill = storeyBase + opening.sill;
      const height = opening.height;
      const h = sill + height / 2;
      const leaves = unit.bays * F.southern.leavesPerBay;
      box(0.004, h, zMid, [0.008, height + 0.012, bandWidth], door, SURFACE.boards);
      if (detail.shutterLeaves === 2) {
        const pitch = bandWidth / leaves;
        for (let k = 0; k < leaves; k += 1) {
          const zc = zMid + bandWidth / 2 - (k + 0.5) * pitch;
          box(0.012, h, zc, [0.012, height, pitch - 0.012], shutter, SURFACE.louvre);
        }
      } else {
        box(0.012, h, zMid, [0.012, height, bandWidth - 0.012], shutter, SURFACE.louvre);
      }
      const fan = sill + height + CH.fanlight.gap / 2 + CH.fanlight.height / 2;
      if (fanlight) {
        box(0.008, fan, zMid, [0.014, CH.fanlight.height, bandWidth], door, SURFACE.louvre);
      }
      const head = fanlight ? fan + CH.fanlight.height / 2 : sill + height;
      // Sill on every tier; a frame with façade detail.
      box(0.022, sill - 0.012, zMid, [0.044, 0.024, bandWidth + 0.05], trim);
      if (detail.facadeDetail) {
        const f = s * 1.5;
        for (const side of [-1, 1]) {
          box(
            0.017,
            (sill + head) / 2,
            zMid + side * (bandWidth / 2 + f / 2),
            [0.034, head - sill, f],
            trim,
          );
        }
        box(0.017, head + f / 2, zMid, [0.034, f, bandWidth + f * 2], trim);
      }
      return { sill, head, bandWidth };
    };

    let z0 = row.startZ;
    let lastTop = 0;
    let lastFamily: ShophouseFamily = 'early';
    let previousTop: number | null = null;
    row.units.forEach((unit, position) => {
      const w = unit.width;
      const zMid = z0 - w / 2;
      const family = unit.family;
      const storey = upperStoreyOf(family);
      const top = eaveLine(unit);
      const upper = top - S.groundStorey;
      const back = S.depth - S.walkwayDepth;
      // Architectural character (Phase 6I.3): neighbouring units never share shutters.
      const { tone, shutter: shutterTone } = shophouseCharacter(index, unit);
      const lightness = 1 + CH.lightness * vary(index, 37, 9);
      const wall = shade(tone, 0, lightness);
      // Fake the walkway's shade: the recessed ground floor is darker than the façade.
      const shaded = shade(tone, 0.3, lightness);
      const roofShift = vary(index, 5, 7);
      const roof = mixToward(
        shade(M.roof),
        roofShift > 0 ? M.roofLight : M.roofDark,
        0.12 * Math.abs(roofShift),
      );
      const shutter = shade(shutterTone, -0.15);
      const isEnd = position === 0;
      const parapet = hasParapet(unit);

      // Masses: upper storeys flush with the pillar line, ground floor set back.
      box(-S.depth / 2, S.groundStorey + upper / 2, zMid, [S.depth, upper, w], wall);
      box(-S.walkwayDepth - back / 2, S.groundStorey / 2, zMid, [back, S.groundStorey, w], shaded);
      pillar(z0, family, isEnd ? -1 : 0);

      // The five-foot way's structure, on every tier (Phase 8C.4; until then standard and
      // high): the beam the pillars carry under the upper façade, and the walkway floor
      // and kerb, continuous along the row at one level.
      if (family === 'deco') {
        // Beams de-emphasised into the façade: a flush band in the wall's colour.
        box(
          -B.depth / 2,
          S.groundStorey - B.height * 0.65,
          zMid,
          [B.depth, B.height * 1.3, w],
          wall,
        );
      } else {
        box(-B.depth / 2, S.groundStorey - B.height / 2, zMid, [B.depth, B.height, w], trim);
      }
      box(
        -S.walkwayDepth / 2 + 0.01,
        0.02,
        zMid,
        [S.walkwayDepth + 0.02, 0.04, w],
        floor,
        SURFACE.floor,
      );
      box(0.01, 0.025, zMid, [0.06, 0.05, w], kerb, SURFACE.stone);
      // The ledge over the walkway: a deep projecting string course (as photographed on
      // Armenian Street), a plain line on the early family.
      if (family === 'southern' || family === 'straits') {
        box(0.024, S.groundStorey + 0.03, zMid, [0.08, 0.05, w], trim);
      } else if (detail.facadeDetail) {
        box(0.008, S.groundStorey + 0.022, zMid, [0.05, 0.045, w], trim);
      }

      if (family === 'straits') {
        // Arched openings between the pillars (every tier; smoother on higher tiers).
        const springing = F.straits.springing;
        const height = S.groundStorey - B.height - springing;
        arches.push({
          position: [x(-p / 2), y(springing), zMid],
          size: [0.06, height, w - p],
          color: trim,
          surface: SURFACE.plaster,
        });
      }

      // Party-wall pier over the pillar, carrying the rhythm of the row up the façade
      // (every tier; until Phase 8C.4 a slimmer pilaster with façade detail).
      box(
        family === 'deco' ? 0.008 : 0.015,
        S.groundStorey + upper / 2,
        z0,
        family === 'deco' ? [0.03, upper, F.deco.pier] : [0.05, upper, 0.07],
        family === 'deco' ? wall : trim,
      );

      // Upper storeys, by family.
      for (let level = 1; level < unit.storeys; level += 1) {
        const base = S.groundStorey + (level - 1) * storey;
        const shelteredByEave = level === unit.storeys - 1 && !parapet;
        if (family === 'early') {
          framedWindows(unit, base, z0, w, shutter, false, false);
        } else if (family === 'straits') {
          framedWindows(unit, base, z0, w, shutter, true, !shelteredByEave);
        } else if (family === 'southern') {
          const { sill, bandWidth } = windowBand(
            unit,
            base,
            zMid,
            w,
            shutter,
            F.southern.band,
            true,
            F.southern.opening,
          );
          // A row of glazed ventilation grilles under the band, one per bay.
          const V = F.southern.vent;
          const ventY = sill - V.below - V.height / 2;
          if (ventY - V.height / 2 > base + 0.03) {
            const bay = bandWidth / unit.bays;
            if (detail.facadeDetail) {
              box(0.004, ventY, zMid, [0.008, V.height + 0.028, bandWidth], trim);
            }
            for (let k = 0; k < unit.bays; k += 1) {
              const zc = zMid + bandWidth / 2 - (k + 0.5) * bay;
              box(0.01, ventY, zc, [0.012, V.height, bay * V.share], grille, SURFACE.grille);
            }
          }
        } else {
          const { head, bandWidth } = windowBand(unit, base, zMid, w, shutter, F.deco.band, false);
          // A sunshade ledge over the band (every tier).
          box(F.deco.ledge / 2, head + 0.03, zMid, [F.deco.ledge, 0.024, bandWidth + 0.08], trim);
        }
      }

      // The eave line: a fascia, a frieze or a cornice, by family.
      if (family === 'early') {
        box(
          F.early.eave - 0.008,
          top - 0.014,
          zMid,
          [0.014, F.early.fascia, w - 0.02],
          door,
          SURFACE.boards,
        );
      } else if (family === 'southern') {
        // A plain frieze panel under the eave, framed by two fine lines.
        const fz = F.southern.frieze;
        box(
          0.003,
          top - fz / 2 - 0.012,
          zMid,
          [0.006, fz, w - 0.1],
          shade(tone, 0.08, lightness * 0.88),
        );
        if (detail.facadeDetail) {
          for (const level of [top - 0.008, top - fz - 0.018]) {
            box(0.008, level, zMid, [0.016, 0.012, w - 0.08], trim);
          }
        }
        box(S.roof.eave - 0.008, top - 0.012, zMid, [0.014, 0.03, w - 0.02], door, SURFACE.boards);
      } else if (family === 'straits') {
        box(0.018, top - 0.032, zMid, [0.07, 0.065, w], trim);
        if (detail.facadeDetail) {
          box(0.03, top - F.straits.cornice - 0.012, zMid, [0.06, 0.02, w], trim);
        }
        if (!parapet) {
          box(
            S.roof.eave - 0.008,
            top - 0.012,
            zMid,
            [0.014, 0.03, w - 0.02],
            door,
            SURFACE.boards,
          );
        }
      }

      if (parapet) {
        if (family === 'deco') {
          // A plain stepped parapet hides the roof; with façade detail, coping lines and two
          // incised horizontal bands.
          const D = F.deco;
          box(-0.02, top + D.parapet / 2, zMid, [0.06, D.parapet, w], wall);
          box(-0.02, top + D.parapet + D.step / 2, zMid, [0.06, D.step, w * D.stepShare], wall);
          if (detail.facadeDetail) {
            box(0.0, top + D.parapet + 0.006, zMid, [0.07, 0.016, w + 0.01], trim);
            box(
              0.0,
              top + D.parapet + D.step + 0.006,
              zMid,
              [0.07, 0.016, w * D.stepShare + 0.02],
              trim,
            );
            for (const level of [0.07, 0.12]) {
              box(0.012, top + level, zMid, [0.006, 0.01, w - 0.04], shaded);
            }
          }
        } else {
          // The three-storey straits front: a plain parapet over the cornice with a raised
          // centre panel (Phase 6I.3).
          const { height, panel, panelShare } = CH.parapet;
          box(-0.02, top + height / 2, zMid, [0.05, height, w], wall);
          box(0, top + height + 0.005, zMid, [0.08, 0.03, w + 0.02], trim);
          box(-0.02, top + height + panel / 2, zMid, [0.05, panel, w * panelShare], wall);
          box(0, top + height + panel + 0.005, zMid, [0.07, 0.02, w * panelShare + 0.04], trim);
        }
      }
      if (family === 'straits') {
        // Pilasters between the bays of the upper storeys, with simple capitals.
        for (let k = 1; k < unit.bays; k += 1) {
          const zk = z0 - k * (w / unit.bays);
          box(0.012, S.groundStorey + upper / 2, zk, [0.03, upper, 0.035], trim);
          box(0.018, top - 0.07, zk, [0.045, 0.03, 0.05], trim);
        }
      }

      // Terracotta roof, ridge parallel to the street, eaves overhanging front and back;
      // behind a parapet the roof stops short of it (Phase 8C.4: its eave no longer pokes
      // through the parapet).
      const roofFront = frontEave(unit);
      const roofBack = -S.depth - S.roof.eave;
      const roofCentre = (roofFront + roofBack) / 2;
      prism(
        roofCentre,
        top,
        zMid,
        [roofFront - roofBack, S.roof.rise, w - 0.02],
        roof,
        SURFACE.tile,
      );

      // Party walls. Where neighbours differ in height, the taller one's side wall rises
      // above the lower roof, so no roof ends open in the air.
      if (isEnd) {
        // Exposed end of the row: a full firebreak gable standing proud of the roof and
        // its eaves, in weathered plain lime wash like the party walls.
        prism(
          -S.depth / 2,
          top,
          z0 - 0.025,
          [S.depth + S.roof.eave * 2 + 0.03, S.roof.rise + 0.06, 0.07],
          partyWall,
          SURFACE.plaster,
        );
        // Lime-wash skin on the exposed party wall; the front corner keeps the façade colour.
        const skin = 0.008;
        const skinDepth = S.depth - 0.05;
        box(
          -0.05 - skinDepth / 2,
          S.groundStorey + upper / 2,
          z0 + skin / 2,
          [skinDepth, upper, skin],
          partyWall,
        );
        box(
          -S.walkwayDepth - back / 2,
          S.groundStorey / 2,
          z0 + skin / 2,
          [back, S.groundStorey, skin],
          shade(M.partyWall, 0.2),
        );
      } else {
        const high = Math.max(top, previousTop ?? top);
        const low = Math.min(top, previousTop ?? top);
        if (high - low > 0.001) {
          box(-S.depth / 2, high - (high - low) / 2, z0, [S.depth, high - low, 0.045], partyWall);
        }
        gable(z0, high);
      }

      // Entry: a boarded timber door in the recessed shopfront (every tier).
      const doorWidth = w * S.door.widthShare;
      const shopFront = -S.walkwayDepth;
      box(
        shopFront + 0.008,
        S.door.height / 2,
        zMid,
        [0.016, S.door.height, doorWidth],
        door,
        SURFACE.boards,
      );

      if (detail.facadeDetail) {
        // A cross beam on each party wall (Phase 7B.1) and, with street detail, timber
        // joists spanning the walkway, so its ceiling reads as built (deco: a plain slab).
        box(
          -S.walkwayDepth / 2,
          S.groundStorey - B.height * 0.4,
          z0,
          [S.walkwayDepth, B.height * 0.8, 0.05],
          trim,
        );
        if (detail.streetDetail && family !== 'deco') {
          const J = S.joists;
          const span = S.walkwayDepth - B.depth;
          for (let k = 1; k <= J.perUnit; k += 1) {
            box(
              -B.depth - span / 2,
              S.groundStorey - J.size / 2,
              z0 - (k * w) / (J.perUnit + 1),
              [span, J.size, J.size],
              door,
              SURFACE.boards,
            );
          }
        }
        if (isEnd) {
          // The mouldings return a short way along the exposed wall, framed by a corner
          // pilaster, and a plinth protects its base. No openings: it is a party wall.
          const returnLength = 0.42;
          box(0.053 - returnLength / 2, top - 0.032, z0, [returnLength, 0.065, 0.07], trim);
          box(
            0.033 - returnLength / 2,
            S.groundStorey + 0.022,
            z0,
            [returnLength, 0.045, 0.05],
            trim,
          );
          box(-0.03, S.groundStorey + upper / 2, z0 + 0.012, [0.08, upper, 0.024], trim);
          box(-S.walkwayDepth - back / 2, 0.06, z0 + 0.012, [back, 0.12, 0.024], shaded);
        }
        // Ridge cap (standard and high; until Phase 8C.4 high only).
        prism(
          roofCentre,
          top + S.roof.rise - 0.012,
          zMid,
          [0.07, 0.03, w - 0.02],
          mixToward(roof, M.roofDark, 0.25),
          SURFACE.tile,
        );
      }

      if (detail.streetDetail) {
        // Shop windows either side of the door, closed by solid boarded timber shutters
        // (under the five-foot way they are solid, not louvred: SAP fig. D3.1), a plaster
        // door surround and a granite threshold.
        const shopWidth = w * S.shopWindow.widthShare;
        const shopH = S.shopWindow.sill + S.shopWindow.height / 2;
        for (const side of [-1, 1]) {
          const zc = zMid + side * (w / 4 + doorWidth / 4);
          box(
            shopFront + 0.008,
            shopH,
            zc,
            [0.016, S.shopWindow.height, shopWidth],
            shutter,
            SURFACE.boards,
          );
          box(
            shopFront + 0.018,
            S.shopWindow.sill - 0.01,
            zc,
            [0.036, 0.022, shopWidth + 0.03],
            trim,
          );
          box(
            shopFront + S.reveal / 2,
            S.shopWindow.sill + S.shopWindow.height + 0.012,
            zc,
            [S.reveal, 0.024, shopWidth + 0.03],
            trim,
          );
        }
        // The doorway (Phase 7B.1): a framed opening standing proud of the door, a louvred
        // transom vent over it and a low granite threshold step onto the walkway.
        const R = S.reveal;
        const f = s * 1.6;
        const transom = 0.07;
        const openH = S.door.height + transom + 0.012;
        for (const side of [-1, 1]) {
          box(
            shopFront + R / 2,
            openH / 2,
            zMid + side * (doorWidth / 2 + f / 2),
            [R, openH, f],
            trim,
          );
        }
        box(shopFront + R / 2, openH + f / 2, zMid, [R, f, doorWidth + f * 2], trim);
        box(
          shopFront + R / 2 - 0.004,
          S.door.height + 0.006,
          zMid,
          [R - 0.008, 0.012, doorWidth],
          trim,
        );
        box(
          shopFront + 0.006,
          S.door.height + 0.012 + transom / 2,
          zMid,
          [0.012, transom, doorWidth],
          door,
          SURFACE.vent,
        );
        box(
          shopFront + 0.045,
          0.05,
          zMid,
          [0.09, 0.02, doorWidth + f * 2 + 0.02],
          kerb,
          SURFACE.stone,
        );
      }

      z0 -= w;
      lastTop = top;
      lastFamily = family;
      previousTop = top;
      index += 1;
    });
    // Closing pillar and gable at the far end of the row (it faces away from the camera).
    pillar(z0, lastFamily, 1);
    gable(z0, lastTop);
  };

  S.rows.forEach(placeRow);

  // The street between the rows (Phase 6I.3): the road, its top just below the kerbs,
  // and a shallow drain along each kerb.
  const R = S.road;
  const [x0, x1] = R.x;
  const [zNear, zFar] = R.z;
  const length = zNear - zFar;
  const zCentre = (zNear + zFar) / 2;
  boxes.push({
    position: [(x0 + x1) / 2, S.groundY - 0.012, zCentre],
    size: [x1 - x0, 0.02, length],
    // Lifted, because street level keeps a cool, low dusk shade (streetMaterial.ts): the
    // road sits just under the backdrop, so its edges dissolve.
    color: shade(R.tone, 0.25, R.lift),
    surface: SURFACE.plaster,
  });
  for (const x of [x0 + R.drainWidth / 2 + 0.02, x1 - R.drainWidth / 2 - 0.02]) {
    boxes.push({
      position: [x, S.groundY - 0.0015, zCentre],
      size: [R.drainWidth, 0.002, length],
      color: shade(R.drain),
      surface: SURFACE.plaster,
    });
  }
  return { boxes, prisms, arches };
}
