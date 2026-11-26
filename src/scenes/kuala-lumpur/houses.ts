/**
 * Kampung Baru houses (Phase 8C.3C): the five archetypes of the Phase 8C.3A exploration,
 * built from one construction vocabulary so they read as related houses of one place:
 * posts on footings under a floor beam, timber or plastered walls, roofs whose planes
 * pass through the top of the walls (so the eaves overhang below them and nothing floats),
 * vented gable panels, verandas, stairs with treads on stringers, kitchen wings and lean-to
 * roofs tucked under the main eaves. See content/kualaLumpur.ts (`HouseArchetype`).
 *
 * Detail follows the camera's distance and the tier (`houseDetail`): every tier keeps each
 * family's footprint, roof form, foundations, verandas, stairs and wings; standard adds
 * fascia and barge boards, gable vents, balustrades, handrails and window sills; high adds
 * open shutters, window heads, corner posts and a fuller post grid. Openings, boards, tile
 * courses and shutters' louvres stay in the existing procedural material (cityMaterial.ts).
 * Deterministic: every variation comes from the house's own authored fields.
 */
import type { Color } from 'three';
import { KL_CITY, type HouseSpec } from '../../content/kualaLumpur.ts';
import {
  box,
  type Builder,
  type Detail,
  frame,
  type Frame,
  type Point,
  ROLE,
  SURFACE,
  type Surface,
  T,
  TIMBER,
  tone,
} from './cityBuilder.ts';

const C = KL_CITY;
const S = C.surface;

/** Local tints (content/kualaLumpur.ts `tones`): walls and roofs, by a house's tint. */
const V = {
  timber: [T.timber, tone(C.tones.timberDark), tone(C.tones.timberWarm)],
  wash: [T.plaster, tone(C.tones.washOchre), tone(C.tones.washSage)],
  tile: [T.roof, tone(C.tones.roofAged), T.roof.clone().lerp(tone(C.tones.roofAged), 0.5)],
  sheet: [T.sheet, tone(C.tones.sheetRust), tone(C.tones.sheetGrey)],
  footing: tone(C.tones.footing),
  trim: T.posts,
} as const;

/** Post half-width, footing half-width and height. */
const POST = 0.024;
const FOOT = 0.04;
const FOOT_H = 0.04;
/** Raised timber floors and their edge beam. */
const BEAM = 0.035;
/**
 * A point between the Kuala Lumpur camera stations B and C, in plan (content/cameraPath.ts
 * `KL_STATIONS`): window detail is built only on walls turned towards it, since the camera
 * route never sees the others (the walls' own openings stay in the material on all).
 */
const VIEW: readonly [number, number] = [1.6, -30.4];

interface House {
  b: Builder;
  at: Frame;
  spec: HouseSpec;
  level: 1 | 2 | 3;
  wood: Color;
  boards: Surface;
  roofColour: Color;
  roofSurface: Surface;
}

// ---------------------------------------------------------------- construction parts

/** A post on its masonry footing, from the ground to `top`. */
function post(h: House, at: Frame, u: number, w: number, top: number, r = POST) {
  box(h.b, at, [u - FOOT, u + FOOT], [0, FOOT_H], [w - FOOT, w + FOOT], V.footing, 1, TIMBER);
  box(h.b, at, [u - r, u + r], [FOOT_H, top], [w - r, w + r], T.posts, 1, TIMBER, false);
}

/** A grid of posts under a floor: `columns` across (±hu) by `rows` along (w0 to w1). */
function postGrid(
  h: House,
  at: Frame,
  hu: number,
  [w0, w1]: readonly [number, number],
  top: number,
  columns: number,
  rows: number,
) {
  for (let i = 0; i < columns; i += 1) {
    const u = columns === 1 ? 0 : -hu + (2 * hu * i) / (columns - 1);
    for (let j = 0; j < rows; j += 1) {
      const w = rows === 1 ? (w0 + w1) / 2 : w0 + ((w1 - w0) * j) / (rows - 1);
      post(h, at, u, w, top);
    }
  }
}

/** A floor platform's edge beam, a little proud of the walls above it. */
function beam(h: House, at: Frame, hu: number, [w0, w1]: readonly [number, number], y: number) {
  box(
    h.b,
    at,
    [-hu - 0.014, hu + 0.014],
    [y - BEAM, y],
    [w0 - 0.014, w1 + 0.014],
    V.trim,
    1,
    TIMBER,
  );
}

/** A quad from four points in a frame, with its own vertices (a plain timber surface). */
function panel(
  h: House,
  points: readonly [Point, Point, Point, Point],
  colour: Color,
  surface: Surface = TIMBER,
) {
  const [a, b, c, d] = points.map((p) => h.b.vertex(p, colour, 1, surface)) as [
    number,
    number,
    number,
    number,
  ];
  h.b.quad(a, b, c, d);
}

/** A gable panel: a triangle of boards under the roof, flush with the end wall. */
function gablePanel(
  h: House,
  at: Frame,
  half: number,
  [y0, y1]: readonly [number, number],
  w: number,
  vent: boolean,
  out: number,
) {
  const { b } = h;
  b.tri(
    b.vertex(at(-half, y0, w), h.wood, 1, h.boards, -half, 0, half),
    b.vertex(at(half, y0, w), h.wood, 1, h.boards, half, 0, half),
    b.vertex(at(0, y1, w), h.wood, 1, h.boards, 0, 0, half),
  );
  if (!vent) return;
  // A ventilation grille (tebar layar) in the upper gable, just proud of the boards: the
  // balusters of the existing rail material.
  const rail: Surface = { kind: SURFACE.rail };
  const v0 = y0 + (y1 - y0) * 0.42;
  const vh = half * 0.5;
  const wv = w + out * 0.006;
  b.tri(
    b.vertex(at(-vh, v0, wv), h.wood, 1, rail, -vh, 0, vh),
    b.vertex(at(vh, v0, wv), h.wood, 1, rail, vh, 0, vh),
    b.vertex(at(0, y1 - 0.025, wv), h.wood, 1, rail, 0, 0.6, vh),
  );
}

interface GableRoof {
  /** Half-width of the walls under it (across the ridge) and half-length (along it). */
  hu: number;
  hw: number;
  /** Top of the walls, and the ridge's rise above it. */
  top: number;
  rise: number;
  /** Eave overhang beyond the long walls, and overhang beyond each gable end (-w, +w). */
  over: number;
  ends: readonly [number, number];
  /** Centre of the roof along w. */
  w0?: number;
  /** Gable panels at the ends (-w, +w), and whether they carry a vent. */
  gables: readonly [boolean, boolean];
  vent: boolean;
  /** Barge boards, ridge cap and eave fascia (decided by the caller per tier). */
  trim: boolean;
}

/**
 * A gable roof whose planes pass through the top of the long walls, so the eaves overhang
 * below that line and the gable panels fill the ends exactly. Returns the eave height.
 */
function gableRoof(h: House, at: Frame, r: GableRoof) {
  const { b } = h;
  const w0 = r.w0 ?? 0;
  const pitch = r.rise / r.hu;
  const ridge = r.top + r.rise;
  const eave = r.top - r.over * pitch;
  const U = r.hu + r.over;
  const wa = w0 - r.hw - r.ends[0];
  const wb = w0 + r.hw + r.ends[1];
  const half = (wb - wa) / 2;
  const mid = (wa + wb) / 2;
  const colour = h.roofColour;
  const surface = h.roofSurface;
  const vtx = (u: number, y: number, w: number, v: number) =>
    b.vertex(at(u, y, w), colour, 1, surface, w - mid, v, half);
  for (const side of [-1, 1]) {
    const e0 = vtx(side * U, eave, wa, 0);
    const e1 = vtx(side * U, eave, wb, 0);
    const r1 = vtx(0, ridge, wb, 1);
    const r0 = vtx(0, ridge, wa, 1);
    if (side < 0) b.quad(e0, r0, r1, e1);
    else b.quad(e1, r1, r0, e0);
  }
  r.gables.forEach((shown, end) => {
    if (!shown) return;
    const out = end === 0 ? -1 : 1;
    gablePanel(h, at, r.hu, [r.top, ridge - 0.012], w0 + out * r.hw, r.vent, out);
  });
  // The ridge cap, on every tier: the roof's top line.
  box(
    b,
    at,
    [-0.018, 0.018],
    [ridge - 0.012, ridge + 0.02],
    [wa - 0.01, wb + 0.01],
    V.trim,
    1,
    TIMBER,
  );
  if (!r.trim) return eave;
  // Fascia boards along the eaves, and barge boards along the raked gable edges: they give
  // the roof its edge thickness in silhouette.
  for (const side of [-1, 1]) {
    const u = side * U;
    box(b, at, [u - 0.011, u + 0.011], [eave - 0.032, eave + 0.004], [wa, wb], V.trim, 1, TIMBER);
    for (const w of [wa, wb]) {
      panel(
        h,
        [
          at(u, eave - 0.032, w),
          at(0, ridge - 0.032, w),
          at(0, ridge + 0.006, w),
          at(u, eave + 0.006, w),
        ],
        V.trim,
      );
    }
  }
  return eave;
}

interface HipRoof {
  hu: number;
  hw: number;
  top: number;
  rise: number;
  over: number;
  w0?: number;
  /** Which ends are hipped (-w, +w); an end that is not runs flush to the wall's line. */
  hips: readonly [boolean, boolean];
  /**
   * Small vented gables at the ridge (a limas roof with tebar layar): the share of the
   * rise at which the hips stop; 0 for a plain hipped roof.
   */
  gablet: number;
  trim: boolean;
}

/**
 * A hipped roof with equal pitch on every side, through the top of the walls, optionally
 * stopping its hips below the ridge with small vertical gables. Returns the eave height.
 */
function hipRoof(h: House, at: Frame, r: HipRoof) {
  const { b } = h;
  const w0 = r.w0 ?? 0;
  const pitch = r.rise / r.hu;
  const ridge = r.top + r.rise;
  const eave = r.top - r.over * pitch;
  const U = r.hu + r.over;
  const W = r.hw + r.over;
  // Where each hip meets the ridge, or the foot of a gablet.
  const yg = r.gablet > 0 ? eave + (ridge - eave) * r.gablet : ridge;
  const d = (yg - eave) / pitch;
  const ug = U - d;
  const end = (k: 0 | 1) => (k === 0 ? -1 : 1);
  // Along w: where the hip line reaches yg (hipped end), or the roof's end (flush end).
  const wg = (k: 0 | 1) => (r.hips[k] ? Math.max(0.02, W - d) : r.hw);
  const wEave = (k: 0 | 1) => (r.hips[k] ? W : r.hw);
  const colour = h.roofColour;
  const surface = h.roofSurface;
  const v = (y: number) => (y - eave) / (ridge - eave);
  const vtx = (u: number, y: number, w: number, s: number, span: number) =>
    b.vertex(at(u, y, w0 + w), colour, 1, surface, s, v(y), span);
  const span = (wEave(0) + wEave(1)) / 2;
  const mid = (wEave(1) - wEave(0)) / 2;
  // The two long slopes: eave, hip, (gablet edge), ridge on each end.
  for (const side of [-1, 1]) {
    const ring: number[] = [];
    const corner = (k: 0 | 1) => {
      const e = end(k);
      const list: number[] = [vtx(side * U, eave, e * wEave(k), e * wEave(k) - mid, span)];
      if (r.hips[k]) {
        if (r.gablet > 0) list.push(vtx(side * ug, yg, e * wg(k), e * wg(k) - mid, span));
        list.push(vtx(0, ridge, e * wg(k), e * wg(k) - mid, span));
      } else {
        list.push(vtx(0, ridge, e * wg(k), e * wg(k) - mid, span));
      }
      return list;
    };
    const a = corner(0);
    const c = corner(1);
    ring.push(...a, ...c.reverse());
    // Fan from the first eave corner (the polygon is convex).
    for (let i = 1; i < ring.length - 1; i += 1) {
      if (side < 0) b.tri(ring[0] as number, ring[i] as number, ring[i + 1] as number);
      else b.tri(ring[0] as number, ring[i + 1] as number, ring[i] as number);
    }
  }
  // Hipped ends: a trapezoid up to the gablet, or a triangle to the ridge.
  for (const k of [0, 1] as const) {
    if (!r.hips[k]) continue;
    const e = end(k);
    const a = vtx(-U, eave, e * W, -U, U);
    const c = vtx(U, eave, e * W, U, U);
    if (r.gablet > 0) {
      const p = vtx(ug, yg, e * wg(k), ug, U);
      const q = vtx(-ug, yg, e * wg(k), -ug, U);
      if (e > 0) b.quad(a, c, p, q);
      else b.quad(c, a, q, p);
      gablePanel(
        h,
        (u, y, w) => at(u, y, w0 + w),
        ug,
        [yg, ridge - 0.01],
        e * wg(k),
        h.level >= 2,
        e,
      );
    } else {
      const p = vtx(0, ridge, e * wg(k), 0, U);
      if (e > 0) b.tri(a, c, p);
      else b.tri(c, a, p);
    }
  }
  const ridge0 = -wg(0);
  const ridge1 = wg(1);
  box(
    b,
    at,
    [-0.018, 0.018],
    [ridge - 0.012, ridge + 0.02],
    [w0 + ridge0 - 0.01, w0 + ridge1 + 0.01],
    V.trim,
    1,
    TIMBER,
  );
  if (!r.trim) return eave;
  // Fascia all round the eaves.
  for (const side of [-1, 1]) {
    const u = side * U;
    box(
      b,
      at,
      [u - 0.011, u + 0.011],
      [eave - 0.032, eave + 0.004],
      [w0 - wEave(0), w0 + wEave(1)],
      V.trim,
      1,
      TIMBER,
    );
  }
  for (const k of [0, 1] as const) {
    if (!r.hips[k]) continue;
    const w = w0 + end(k) * W;
    box(b, at, [-U, U], [eave - 0.032, eave + 0.004], [w - 0.011, w + 0.011], V.trim, 1, TIMBER);
  }
  return eave;
}

/**
 * A lean-to roof sloping away from a wall: its high edge at `high` along the wall line
 * (u = u0), down to the eave `depth` beyond it, from w = w0 to w1, overhanging by `over`.
 * `out` is the direction away from the wall (±1 along u).
 */
function leanTo(
  h: House,
  at: Frame,
  u0: number,
  out: number,
  [w0, w1]: readonly [number, number],
  high: number,
  depth: number,
  pitch: number,
  over: number,
) {
  const { b } = h;
  const reach = depth + over;
  const low = high - reach * pitch;
  const half = (w1 - w0) / 2 + over;
  const mid = (w0 + w1) / 2;
  const vtx = (u: number, y: number, w: number, v: number) =>
    b.vertex(at(u, y, w), h.roofColour, 1, h.roofSurface, w - mid, v, half);
  const a = vtx(u0, high, w0 - over, 1);
  const c = vtx(u0, high, w1 + over, 1);
  const d = vtx(u0 + out * reach, low, w1 + over, 0);
  const e = vtx(u0 + out * reach, low, w0 - over, 0);
  if (out > 0) b.quad(a, e, d, c);
  else b.quad(a, c, d, e);
  if (h.level >= 2) {
    const u = u0 + out * reach;
    box(
      b,
      at,
      [u - 0.01, u + 0.01],
      [low - 0.03, low + 0.004],
      [w0 - over, w1 + over],
      V.trim,
      1,
      TIMBER,
    );
  }
  return low;
}

/**
 * External stairs with treads on two stringers, from a landing at `top` at (u, w) down
 * to the ground along the direction (du, dw), `width` wide; handrails from the standard
 * tier, a newel post on high.
 */
function stairs(
  h: House,
  [u, w]: readonly [number, number],
  [du, dw]: readonly [number, number],
  top: number,
  width = 0.15,
) {
  const at: Frame = (x, y, d) => h.at(u + d * du - x * dw, y, w + d * dw + x * du);
  const steps = h.level === 1 ? 3 : Math.min(5, Math.max(3, Math.round(top / 0.075)));
  const rise = top / (steps + 1);
  const run = (rise * steps) / 0.62;
  const going = run / steps;
  const half = width / 2;
  for (let i = 0; i < steps; i += 1) {
    const y = top - rise * (i + 1);
    box(
      h.b,
      at,
      [-half + 0.01, half - 0.01],
      [y - 0.022, y],
      [i * going, (i + 1) * going + 0.004],
      V.trim,
      1,
      TIMBER,
    );
  }
  // Stringers: sloped boards from the landing to the ground, carrying the treads.
  for (const side of [-1, 1]) {
    const x = side * half;
    panel(
      h,
      [at(x, top - 0.065, 0), at(x, 0, run - 0.02), at(x, 0.045, run + 0.02), at(x, top, 0)],
      V.trim,
    );
  }
  if (h.level < 2) return;
  for (const side of h.level >= 3 ? [-1, 1] : [1]) {
    const x = side * (half + 0.004);
    panel(
      h,
      [at(x, top + 0.1, 0), at(x, 0.1 + rise, run), at(x, 0.12 + rise, run), at(x, top + 0.12, 0)],
      V.trim,
    );
    if (h.level >= 3) {
      box(h.b, at, [x - 0.012, x + 0.012], [0, 0.13 + rise], [run - 0.024, run], V.trim, 1, TIMBER);
    }
  }
}

/**
 * Window sills (standard), heads and open shutters (high) on one wall, at the same
 * places the material draws the openings (cityMaterial.ts, `surface`). The wall is given
 * as a map from (s across it, height, distance out from it).
 */
function windowDetail(
  h: House,
  place: (s: number, y: number, o: number) => Point,
  half: number,
  [y0, height]: readonly [number, number],
  role: number,
  plaster: boolean,
  doorOnly = false,
) {
  if (h.level < 2 || role === ROLE.none) return;
  const [px, , pz] = place(0, 0, 0);
  const [qx, , qz] = place(0, 0, 1);
  if ((qx - px) * (VIEW[0] - px) + (qz - pz) * (VIEW[1] - pz) <= 0) return;
  const spacing = plaster ? S.plasterWindowSpacing : S.windowSpacing;
  const halfWidth = plaster ? S.plasterWindowHalf : S.windowHalf;
  const band = plaster ? S.plasterWindowBand : S.windowBand;
  const margin = plaster ? 0.04 : 0.03;
  const count = Math.floor((half - halfWidth - margin) / spacing);
  const ledge = (s0: number, s1: number, y: number, depth: number, colour: Color) => {
    panel(h, [place(s0, y, 0), place(s1, y, 0), place(s1, y, depth), place(s0, y, depth)], colour);
    panel(
      h,
      [
        place(s0, y - 0.014, depth),
        place(s1, y - 0.014, depth),
        place(s1, y, depth),
        place(s0, y, depth),
      ],
      colour,
    );
  };
  for (let k = -count; k <= count; k += 1) {
    const s = k * spacing;
    if (role === ROLE.door && Math.abs(s) < spacing * 0.5) {
      // The door: a head over it.
      const top = y0 + (plaster ? 0.8 : S.doorTop) * height + 0.014;
      const dh = S.doorHalf * (plaster ? 1.2 : 1) + 0.016;
      ledge(-dh, dh, top, 0.026, V.trim);
      continue;
    }
    if (doorOnly) continue;
    const bottom = y0 + band[0] * height;
    const top = y0 + band[1] * height;
    const colour = plaster ? V.footing : V.trim;
    ledge(s - halfWidth - 0.014, s + halfWidth + 0.014, bottom - 0.004, 0.024, colour);
    if (h.level < 3) continue;
    ledge(s - halfWidth - 0.01, s + halfWidth + 0.01, top + 0.016, 0.016, colour);
    if (plaster) continue;
    // Two shutter leaves standing open on their hinges.
    for (const side of [-1, 1]) {
      const hinge = s + side * (halfWidth + 0.004);
      const tip = hinge + side * halfWidth * 0.42;
      const o = halfWidth * 0.86;
      panel(
        h,
        [
          place(hinge, bottom, 0.004),
          place(tip, bottom, o),
          place(tip, top, o),
          place(hinge, top, 0.004),
        ],
        h.wood.clone().multiplyScalar(0.82),
      );
    }
  }
}

/** The four walls of a box (in the order of `Surface.roles`) as maps for windowDetail. */
function walls(at: Frame, hu: number, hw: number, w0 = 0) {
  return [
    { half: hu, place: (s: number, y: number, o: number) => at(s, y, w0 - hw - o) },
    { half: hw, place: (s: number, y: number, o: number) => at(hu + o, y, w0 + s) },
    { half: hu, place: (s: number, y: number, o: number) => at(-s, y, w0 + hw + o) },
    { half: hw, place: (s: number, y: number, o: number) => at(-hu - o, y, w0 - s) },
  ] as const;
}

/** A walled storey (timber boards or plaster), with its window detail. */
function storey(
  h: House,
  at: Frame,
  hu: number,
  [wa, wb]: readonly [number, number],
  [y0, y1]: readonly [number, number],
  surface: Surface,
  colour: Color,
  sheltered = -1,
) {
  box(h.b, at, [-hu, hu], [y0, y1], [wa, wb], colour, 1, surface, false);
  const hw = (wb - wa) / 2;
  const w0 = (wa + wb) / 2;
  const plaster = surface.kind === SURFACE.plaster;
  walls(at, hu, hw, w0).forEach(({ half, place }, i) =>
    windowDetail(
      h,
      place,
      half,
      [y0, y1 - y0],
      surface.roles?.[i] ?? ROLE.none,
      plaster,
      i === sheltered,
    ),
  );
  if (h.level >= 3 && !plaster) {
    // Corner posts: the timber frame shows at the corners of the walls.
    for (const [su, sw] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const) {
      const u = su * hu;
      const w = w0 + sw * hw;
      box(
        h.b,
        at,
        [u - 0.016, u + 0.016],
        // Stopping just under the roof line, which passes through the walls' top edge.
        [y0, y1 - 0.03],
        [w - 0.016, w + 0.016],
        V.trim,
        1,
        TIMBER,
        false,
      );
    }
  }
}

/** Roles of a box's walls with the door on the given side (front: the +w gable end). */
const rolesFor = (entrance: HouseSpec['entrance']) => {
  const { windows, door } = ROLE;
  if (entrance === 'right') return [windows, door, windows, windows] as const;
  if (entrance === 'left') return [windows, windows, windows, door] as const;
  return [windows, windows, door, windows] as const;
};

/** The +u / -u side, or the front (+w), as a unit direction in the house's plan. */
const outward = (entrance: HouseSpec['entrance']): readonly [number, number] =>
  entrance === 'right' ? [1, 0] : entrance === 'left' ? [-1, 0] : [0, 1];

/** A veranda's balustrade (standard and high), open at the stair. */
function balustrade(
  h: House,
  at: Frame,
  vu: number,
  [w0, w1]: readonly [number, number],
  y: number,
  gap: readonly [number, number],
) {
  if (h.level < 2) return;
  const rail: Surface = { kind: SURFACE.rail };
  const r: readonly [number, number] = [y, y + 0.09];
  const t = 0.018;
  box(h.b, at, [-vu, gap[0]], r, [w1 - t, w1], h.wood, 1, rail, false);
  box(h.b, at, [gap[1], vu], r, [w1 - t, w1], h.wood, 1, rail, false);
  box(h.b, at, [-vu, -vu + t], r, [w0, w1], h.wood, 1, rail, false);
  box(h.b, at, [vu - t, vu], r, [w0, w1], h.wood, 1, rail, false);
}

/**
 * A serambi: a veranda across the front gable end, a step below the floor, on its own
 * posts, under its own lower roof (a gable for H1, a front hip for H3) carried on two
 * posts, with a balustrade and the stair down from it.
 */
function serambi(h: House, hu: number, hw: number, floor: number, wall: number, hipped: boolean) {
  const { at, spec } = h;
  const depth = spec.verandaDepth ?? 0.28;
  const vu = hu * 0.84;
  const vFloor = floor - 0.05;
  const front = hw;
  const end = front + depth;
  box(h.b, at, [-vu, vu], [vFloor - 0.03, vFloor], [front, end], h.wood, 1, TIMBER);
  for (const u of [-vu + POST, vu - POST]) post(h, at, u, end - POST, vFloor - 0.03);
  const vTop = vFloor + wall * 0.8;
  // The roof's two posts at the veranda's front corners.
  for (const u of [-vu + 0.018, vu - 0.018]) {
    box(
      h.b,
      at,
      [u - 0.014, u + 0.014],
      [vFloor, vTop],
      [end - 0.03, end - 0.002],
      V.trim,
      1,
      TIMBER,
      false,
    );
  }
  const rise = vu * (hipped ? 0.62 : 0.7);
  if (hipped) {
    hipRoof(h, at, {
      hu: vu,
      hw: depth / 2,
      w0: front + depth / 2,
      top: vTop,
      rise,
      over: 0.06,
      hips: [false, true],
      gablet: 0,
      trim: h.level >= 2,
    });
  } else {
    gableRoof(h, at, {
      hu: vu,
      hw: depth / 2,
      w0: front + depth / 2,
      top: vTop,
      rise,
      over: 0.06,
      ends: [0, 0.07],
      gables: [false, true],
      vent: h.level >= 3,
      trim: h.level >= 2,
    });
  }
  // The stair: centred, or to the house's right (+u, house #8 keeps it off the thread side).
  const stairU = vu * (spec.stairOffset ?? 0);
  balustrade(h, at, vu, [front, end], vFloor, [stairU - 0.09, stairU + 0.09]);
  stairs(h, [stairU, end], [0, 1], vFloor - 0.03);
}

/**
 * A kitchen wing (rumah dapur): behind the house under its own lower gable roof, or
 * beside it under a lean-to tucked below the main eave, on its own posts.
 */
function kitchen(
  h: House,
  hu: number,
  hw: number,
  floor: number,
  wall: number,
  top: number,
  pitch: number,
) {
  const { at, spec } = h;
  const kFloor = floor - 0.06;
  if (spec.kitchen === 'rear') {
    const ku = hu * 0.68;
    const length = 0.42;
    const wa = -hw - length;
    const kTop = kFloor + wall * 0.82;
    postGrid(h, at, ku - POST, [wa + POST, -hw - POST], kFloor - BEAM, 2, 2);
    beam(h, at, ku, [wa, -hw], kFloor);
    storey(
      h,
      at,
      ku,
      [wa, -hw],
      [kFloor, kTop],
      { ...h.boards, roles: [ROLE.windows, ROLE.windows, ROLE.none, ROLE.windows] },
      h.wood,
    );
    gableRoof(h, at, {
      hu: ku,
      hw: length / 2,
      w0: wa + length / 2,
      top: kTop,
      rise: ku * 0.85,
      over: 0.08,
      ends: [0.1, 0],
      gables: [true, false],
      vent: false,
      trim: h.level >= 2,
    });
    return;
  }
  if (!spec.kitchen) return;
  // Beside: towards -u (left) or +u (right), at the back half of the long wall.
  const side = spec.kitchen === 'right' ? 1 : -1;
  const depth = 0.34;
  const wa = -hw + 0.04;
  const wb = -hw * 0.05;
  const kh = (wb - wa) / 2;
  const kw = (wa + wb) / 2;
  // In the wing's own frame: u' along the house (w), w' outward from the wall.
  const wing: Frame = (u2, y, w2) => at(side * (hu + depth / 2 + w2), y, kw - side * u2);
  postGrid(h, wing, kh - POST, [-depth / 2 + POST, depth / 2 - POST], kFloor - BEAM, 2, 2);
  beam(h, wing, kh, [-depth / 2, depth / 2], kFloor);
  // The lean-to's high edge sits under the main roof's overhang.
  const over = C.eaves;
  const lp = 0.42;
  const high = top - over * (pitch - lp) - 0.05;
  const low = high - depth * lp;
  // Walls follow the slope: a box up to the low eave, and a sloped infill above it.
  storey(
    h,
    wing,
    kh,
    [-depth / 2, depth / 2],
    [kFloor, low],
    { ...h.boards, roles: [ROLE.none, ROLE.windows, ROLE.windows, ROLE.windows] },
    h.wood,
  );
  for (const u of [-kh, kh]) {
    h.b.tri(
      h.b.vertex(wing(u, low, -depth / 2), h.wood, 1, h.boards, 0, 0, depth / 2),
      h.b.vertex(wing(u, high, -depth / 2), h.wood, 1, h.boards, 0, 0, depth / 2),
      h.b.vertex(wing(u, low, depth / 2), h.wood, 1, h.boards, 0, 0, depth / 2),
    );
  }
  leanTo(h, (u2, y, w2) => wing(w2, y, u2 - depth / 2), 0, 1, [-kh, kh], high, depth, lp, 0.06);
}

// ------------------------------------------------------------------------ archetypes

/** H1 panjang and H3 limas: raised timber houses with a serambi. H2 modest: plainer. */
function raised(h: House) {
  const { at, spec, level } = h;
  const hu = spec.width / 2;
  const hw = spec.length / 2;
  const floor = spec.raise;
  const top = floor + spec.wall;
  const [columns, rows] = level === 1 ? [2, 2] : [2, 3];
  postGrid(h, at, hu - POST, [-hw + POST, hw - POST], floor - BEAM, columns, rows);
  beam(h, at, hu, [-hw, hw], floor);
  storey(
    h,
    at,
    hu,
    [-hw, hw],
    [floor, top],
    { ...h.boards, roles: rolesFor(spec.entrance) },
    h.wood,
    // Under the serambi's roof the front wall keeps only its door head.
    spec.veranda ? 2 : -1,
  );
  const pitch = spec.roofHeight / hu;
  if (spec.archetype === 'limas') {
    hipRoof(h, at, {
      hu,
      hw,
      top,
      rise: spec.roofHeight,
      over: C.eaves,
      hips: [true, true],
      gablet: 0,
      trim: level >= 2,
    });
  } else {
    const panjang = spec.archetype === 'panjang';
    gableRoof(h, at, {
      hu,
      hw,
      top,
      rise: spec.roofHeight,
      over: C.eaves,
      ends: panjang ? [C.gableEaves, C.gableEaves] : [C.eaves, C.eaves],
      gables: [true, true],
      vent: panjang && level >= 2,
      trim: level >= 2,
    });
  }
  if (spec.veranda) serambi(h, hu, hw, floor, spec.wall, spec.archetype === 'limas');
  else entrance(h, hu, hw, floor);
  kitchen(h, hu, hw, floor, spec.wall, top, pitch);
}

/** A small entrance landing and stair at a side door (H2), under the main eave. */
function entrance(h: House, hu: number, hw: number, floor: number) {
  const { at, spec } = h;
  const [du, dw] = outward(spec.entrance);
  if (dw !== 0) {
    stairs(h, [0, hw], [0, 1], floor);
    return;
  }
  const depth = 0.17;
  const half = 0.12;
  const u0 = du * hu;
  const u1 = du * (hu + depth);
  box(
    h.b,
    at,
    [Math.min(u0, u1), Math.max(u0, u1)],
    [floor - 0.03, floor],
    [-half, half],
    h.wood,
    1,
    TIMBER,
  );
  for (const w of [-half + POST, half - POST]) post(h, at, u1 - du * POST, w, floor - 0.03);
  // In the landing's own frame: u' along the wall, w' outward from it.
  const landing: Frame = (u, y, w) => at(du * (hu + w), y, -du * u);
  balustrade(h, landing, half, [0, depth], floor, [-0.09, 0.09]);
  stairs(h, [u1, 0], [du, 0], floor - 0.03);
}

/** H4 transitional: plastered masonry ground floor, timber upper floor, limas with gablets. */
function transitional(h: House) {
  const { at, spec, level } = h;
  const hu = spec.width / 2;
  const hw = spec.length / 2;
  const floor = spec.raise;
  const top = floor + spec.wall;
  const wash = V.wash[spec.wallTint];
  // A low plinth, the plastered ground floor (door at the front), a floor band.
  box(h.b, at, [-hu - 0.02, hu + 0.02], [0, 0.035], [-hw - 0.02, hw + 0.02], V.footing, 1, TIMBER);
  storey(
    h,
    at,
    hu,
    [-hw, hw],
    [0.035, floor],
    { kind: SURFACE.plaster, variant: spec.weathering, roles: rolesFor('front') },
    wash,
  );
  beam(h, at, hu, [-hw, hw], floor + 0.01);
  storey(
    h,
    at,
    hu,
    [-hw, hw],
    [floor + 0.01, top],
    { ...h.boards, roles: rolesFor(spec.entrance) },
    h.wood,
  );
  hipRoof(h, at, {
    hu,
    hw,
    top,
    rise: spec.roofHeight,
    over: C.eaves,
    hips: [true, true],
    gablet: 0.62,
    trim: level >= 2,
  });
  // The external stair along the side wall up to the upper floor's side door, with a
  // landing on a post.
  const [du] = outward(spec.entrance);
  const side = du === 0 ? 1 : du;
  const landing = 0.15;
  const u0 = side * hu;
  const u1 = side * (hu + landing);
  box(
    h.b,
    at,
    [Math.min(u0, u1), Math.max(u0, u1)],
    [floor - 0.02, floor + 0.01],
    [-0.1, 0.08],
    h.wood,
    1,
    TIMBER,
  );
  post(h, at, u1 - side * POST, -0.1 + POST, floor - 0.02);
  stairs(h, [side * (hu + landing / 2), 0.08], [0, 1], floor - 0.02, landing - 0.01);
  if (level >= 2) {
    // Rails along the landing's outer edge and its back, open to the stair.
    const rail: Surface = { kind: SURFACE.rail };
    const r: readonly [number, number] = [floor + 0.01, floor + 0.1];
    const outer = side * (hu + landing);
    box(
      h.b,
      at,
      [Math.min(outer, outer - side * 0.018), Math.max(outer, outer - side * 0.018)],
      r,
      [-0.1, 0.08],
      h.wood,
      1,
      rail,
      false,
    );
    box(h.b, at, [Math.min(u0, u1), Math.max(u0, u1)], r, [-0.1, -0.082], h.wood, 1, rail, false);
  }
}

/** H5 bungalow: one plastered storey on a plinth, hipped tile roof, porch on columns. */
function bungalow(h: House) {
  const { at, spec, level } = h;
  const hu = spec.width / 2;
  const hw = spec.length / 2;
  const plinth = spec.raise;
  const top = plinth + spec.wall;
  const wash = V.wash[spec.wallTint];
  const depth = spec.verandaDepth ?? 0.24;
  // Plinth under the house and the porch, the walls, and a front step.
  box(
    h.b,
    at,
    [-hu - 0.03, hu + 0.03],
    [0, plinth],
    [-hw - 0.03, hw + depth],
    V.footing,
    1,
    TIMBER,
  );
  storey(
    h,
    at,
    hu,
    [-hw, hw],
    [plinth, top],
    { kind: SURFACE.plaster, variant: spec.weathering, roles: rolesFor(spec.entrance) },
    wash,
  );
  const pitch = spec.roofHeight / hu;
  hipRoof(h, at, {
    hu,
    hw,
    top,
    rise: spec.roofHeight,
    over: C.eaves,
    hips: [true, true],
    gablet: 0,
    trim: level >= 2,
  });
  // The porch: a lean-to on two plastered columns, its high edge under the main eave.
  const pu = hu * 0.62;
  const lp = 0.3;
  const high = top - C.eaves * (pitch - lp) - 0.03;
  leanTo(h, (u, y, w) => at(w, y, u), hw, 1, [-pu, pu], high, depth, lp, 0.05);
  // The columns reach the porch roof's underside above them.
  const column = high - (depth - 0.032) * lp;
  for (const u of [-pu + 0.03, pu - 0.03]) {
    box(
      h.b,
      at,
      [u - 0.028, u + 0.028],
      [plinth, column],
      [hw + depth - 0.06, hw + depth - 0.004],
      wash,
      1,
      TIMBER,
      false,
    );
  }
  box(
    h.b,
    at,
    [-0.12, 0.12],
    [0, plinth * 0.5],
    [hw + depth, hw + depth + 0.07],
    V.footing,
    1,
    TIMBER,
  );
  if (level >= 2) {
    // A low wall at each side of the porch.
    for (const u of [-pu, pu]) {
      box(
        h.b,
        at,
        [u - 0.012, u + 0.012],
        [plinth, plinth + 0.08],
        [hw, hw + depth - 0.06],
        wash,
        1,
        TIMBER,
      );
    }
  }
}

/** Builds one house in its family. */
export function house(b: Builder, spec: HouseSpec, detail: Detail) {
  const h: House = {
    b,
    at: frame(spec.x, spec.z, spec.facing),
    spec,
    level: detail.houseDetail,
    wood: V.timber[spec.wallTint],
    boards: {
      kind: spec.cladding === 'vertical' ? SURFACE.boardsVertical : SURFACE.boardsHorizontal,
      variant: spec.weathering,
    },
    roofColour: (spec.roofing === 'sheet' ? V.sheet : V.tile)[spec.roofTint],
    roofSurface: {
      kind: spec.roofing === 'sheet' ? SURFACE.sheet : SURFACE.tile,
      variant: spec.weathering,
    },
  };
  if (spec.archetype === 'transitional') transitional(h);
  else if (spec.archetype === 'bungalow') bungalow(h);
  else raised(h);
}
