/**
 * Penang (Chapter 01) architectural blockout: a short George Town street.
 *
 * An original, stylised interpretation of the shophouse row, not a reconstruction of any
 * particular building or street. It keeps to one family of forms, the two- to
 * three-storey pitched-roof shophouse with square pillars along a covered five-foot way
 * (the Southern Chinese / early Straits Eclectic type), and reads through proportion and
 * rhythm only: narrow adjoining frontages sharing party walls, a sheltered walkway,
 * simple shuttered upper windows and repeated rooflines. No signage, inscriptions or
 * ornament.
 *
 * References: George Town World Heritage Incorporated, "Shophouses"
 * (https://gtwhi.com.my/our-work/shophouses/); "Special Area Plan, George Town, Historic
 * Cities of the Straits of Malacca" (GTWHI, 2016), which gives for these styles: walls of
 * lime-plastered clay brick in light indigo blue, ochre or white, timber joinery, unglazed
 * terracotta roof tiles (mostly V-shaped "Indian" tiles on shophouses) and, on later rows,
 * party walls rising above the roof tiles as firebreaks; UNESCO, "Melaka and George Town,
 * Historic Cities of the Straits of Malacca" (https://whc.unesco.org/en/list/1223/).
 *
 * World layout: the woven thread is the street's centre line (it runs almost straight
 * at x ≈ -1.15 between z = -4 and z = -15). The main row lines the far (-x) side from
 * just before the Penang knot, facing the camera's three-quarter view; a short row on the
 * near side starts only beyond the knot, so nothing stands between the camera and it.
 *
 * Phase 8C.4 (heritage streetscape): four shophouse families, modelling categories informed
 * by the six styles George Town World Heritage Incorporated describes (the GTWHI page
 * above: Early Penang, Southern Chinese Eclectic, Early and Late Straits Eclectic, Art Deco,
 * Early Modern) and by the approved Armenian Street and five-foot-way photographs. They
 * are artistic interpretations, not historical classifications or reconstructions:
 * - early: low and plain, two shuttered windows, projecting eaves on square pillars
 *   (GTWHI: "simple in detail and low", "projecting eaves");
 * - southern: a continuous band of narrow louvred shutters under a fanlight strip, a row
 *   of ventilation grilles below it and a frieze under the eave, pillars with a simple
 *   stepped bracket head (as in the Armenian Street photograph; GTWHI: "Chinese pillar
 *   head");
 * - straits: separate framed windows with fanlights, pilasters with capitals and a
 *   heavier cornice, arched openings between capitalled pillars (GTWHI: "mixture of
 *   Chinese and European decorations", "European pillar heads"); restrained, no ornament;
 * - deco: a plain stepped parapet hiding the roof, a horizontal window band under a
 *   sunshade ledge, broad flat piers (GTWHI: "simplified architectural features",
 *   "pillars and beams de-emphasised and incorporated into façade").
 * Families come in runs, as rows were built, and party walls carry the street's rhythm.
 *
 * Open visual-review notes:
 * - The Penang → Perak departure is busy on wide screens: the camera leaves along the
 *   street, so buildings sit behind the late beats until the fade-out completes.
 * - The chapter rail overlaps the street on wide screens; its readability wash stays.
 */
import type { ColorToken } from '../styles/tokens.ts';
import type { SceneWindow } from './cameraPath.ts';

/** A shophouse family (Phase 8C.4; modelling categories, see above). */
export type ShophouseFamily = 'early' | 'southern' | 'straits' | 'deco';

export interface ShophouseUnit {
  /** Frontage along the street, world units (≈ 3.5 m each). */
  width: number;
  storeys: 2 | 3;
  /** Windows per upper storey. */
  bays: 2 | 3;
  /** Façade plaster colour (index into PENANG_STREET.tones). */
  tone: number;
  family: ShophouseFamily;
}

/** A colour mixed from two tokens: `base` moved towards `toward` by `amount` (0 to 1). */
export interface ToneMix {
  base: ColorToken;
  toward: ColorToken;
  amount: number;
}

export interface ShophouseRow {
  /** x of the upper façade line (the five-foot way pillars stand on it). */
  frontX: number;
  /** 1: façades face +x; -1: façades face -x. */
  facing: 1 | -1;
  /** z where the first unit starts; units continue towards -z. */
  startZ: number;
  units: readonly ShophouseUnit[];
}

export const PENANG_STREET = {
  /**
   * Street level. At this scale the ground storey matches the pillar height of the
   * hero → Penang arcade, so the arcade reads as the start of the five-foot way.
   */
  groundY: -2.1,
  /** Ground storey including the five-foot way; upper storeys. */
  groundStorey: 0.75,
  upperStorey: 0.62,
  /**
   * Depth of the five-foot way behind the pillar line: about 1.5 m, the walkway's
   * namesake "five feet" (Phase 7B.1; was 0.28, which read as a shallow ledge at kerb level).
   */
  walkwayDepth: 0.38,
  /** Depth of the building mass (its rear is never in view). */
  depth: 1.6,
  /** The eave oversails the façade enough to read as a sheltering overhang (was 0.08). */
  roof: { rise: 0.31, eave: 0.12 },
  /** Square brick-and-plaster pillar of the five-foot way (was 0.08). */
  pillar: 0.095,
  window: { height: 0.34, widthShare: 0.5, sill: 0.12 },
  /** Plaster surround around each opening, and the projecting sill below a window. */
  surround: 0.018,
  /**
   * Depth (Phase 7B.1): how far window and door frames stand proud of the wall plane the
   * shutters close in, so each opening reads as a reveal rather than a flat panel; and the
   * walkway's ceiling structure, a beam over the pillars and timber joists across it.
   */
  reveal: 0.034,
  walkwayBeam: { height: 0.07, depth: 0.12 },
  joists: { perUnit: 3, size: 0.026 },
  door: { widthShare: 0.36, height: 0.5 },
  /** Ground-floor windows either side of the door (shuttered, with a low sill). */
  shopWindow: { widthShare: 0.18, height: 0.32, sill: 0.14 },
  /**
   * Settled opacity. Solid since Phase 8C.1 (Natural Light & Air; until then a soft
   * silhouette at 0.76 that dissolved into the chapter colour): the street stands in its
   * own sky. Its near dissolve, far fade and the chapter handover still fade it.
   */
  opacity: 1,
  /**
   * Lime-wash plaster colours of the period, from the environment palette (Phase 8C.1;
   * until then mixed towards the editorial indigo): pale sea blue, aged white, cream
   * ochre and white. Muted, never saturated; each unit also gets a small deterministic
   * shift in lightness so neighbours never match exactly.
   */
  tones: [
    { base: 'env-lime-sea', toward: 'pg-sea', amount: 0.14 },
    { base: 'env-lime', toward: 'bone', amount: 0.25 },
    { base: 'env-lime-cream', toward: 'pg-ochre', amount: 0.28 },
    { base: 'env-lime', toward: 'paper', amount: 0.3 },
  ] as const satisfies readonly ToneMix[],
  /**
   * Architectural character (Phase 6I.3). Neighbouring shophouses always differ:
   * - pastels: restrained lime-wash pastels (sea blue, jade, ochre) given to every
   *   `pastelEvery`-th unit, alongside the period tones above;
   * - shutters: aged shutter colours (green, blue-grey and the ochre-brown timber), in
   *   turn along the row;
   * - fronts (until Phase 8C.4, superseded by the families below): plain, parapet or
   *   pilasters in turn along the row; the parapet (a plain parapet over the cornice with a
   *   raised centre panel) is now the three-storey straits front;
   * - fanlight: a louvred vent panel over every upper window, `height` tall.
   */
  character: {
    pastels: [
      { base: 'paper', toward: 'pg-sea', amount: 0.3 },
      { base: 'paper', toward: 'pk-jade', amount: 0.22 },
      { base: 'bone', toward: 'pg-ochre', amount: 0.35 },
    ] as const satisfies readonly ToneMix[],
    pastelEvery: 4,
    shutters: [
      { base: 'pk-jade', toward: 'ink-soft', amount: 0.42 },
      { base: 'pg-sea', toward: 'ink-soft', amount: 0.38 },
      { base: 'pg-ochre', toward: 'ink-soft', amount: 0.52 },
    ] as const satisfies readonly ToneMix[],
    parapet: { height: 0.2, panel: 0.08, panelShare: 0.38 },
    fanlight: { height: 0.055, gap: 0.04 },
    /** Lightness spread from unit to unit (was 0.045). */
    lightness: 0.07,
  },
  /**
   * Shophouse families (Phase 8C.4). Dimensions in world units (about 4 m to a unit).
   * - early: a lower upper storey and a deeper eave on a plain timber fascia;
   * - southern: the window band's share of the frontage, its leaves per bay, its opening
   *   (set higher than other windows, over a deeper apron), the grille row in that apron
   *   (height, share of each bay, gap below the band) and the frieze under the eave;
   * - straits: the arched openings of the five-foot way (springing and crown, as heights
   *   above the street, under the beam) and the cornice;
   * - deco: the parapet over the roof, its raised centre step, the sunshade ledge over the
   *   window band, the broad flat piers and the band's share of the frontage.
   */
  families: {
    early: { upperStorey: 0.56, eave: 0.14, fascia: 0.04 },
    southern: {
      band: 0.8,
      leavesPerBay: 2,
      opening: { sill: 0.19, height: 0.28 },
      vent: { height: 0.07, share: 0.62, below: 0.03 },
      frieze: 0.055,
    },
    straits: { springing: 0.42, crown: 0.62, cornice: 0.05 },
    deco: { parapet: 0.26, step: 0.07, stepShare: 0.42, ledge: 0.09, pier: 0.13, band: 0.86 },
  },
  /**
   * The street between the rows (Phase 6I.3): a dusk-toned road just below the kerbs,
   * from `z[0]` to `z[1]`, with a shallow drain along each kerb. It runs on beyond both
   * ends of the rows into the scene's depth fades, so it has no exposed end, and its tone
   * stays close to the dusk sky, so where no row borders it its edge dissolves.
   */
  road: {
    x: [-2.05, -0.25] as const,
    z: [-4, -26] as const,
    tone: { base: 'env-road', toward: 'mist', amount: 0.15 } as ToneMix,
    drain: { base: 'ink-soft', toward: 'env-road', amount: 0.4 } as ToneMix,
    drainWidth: 0.05,
    /** Lightness of the road's tone, compensating for the dusk shade at street level. */
    lift: 4.2,
  },
  /**
   * Everything is toned towards the sky's air by this much (lighting comes in Step 3.3);
   * light since Phase 8C.1 (from 0.3 towards indigo), so materials keep their own colour.
   */
  dusk: 0.12,
  materials: {
    sky: 'env-pg-air',
    /** Unglazed terracotta tiles; each roof shifts slightly towards `roofLight` or `roofDark`. */
    roof: { base: 'pg-terracotta', toward: 'bone', amount: 0.08 },
    roofLight: 'pg-ochre',
    roofDark: 'ink-soft',
    /** Plaster mouldings, surrounds and pillars. */
    trim: { base: 'paper', toward: 'bone', amount: 0.4 },
    /** Weathered lime wash on exposed party walls. */
    partyWall: { base: 'bone', toward: 'mist', amount: 0.3 },
    /** Warm timber: louvred upper shutters and solid shop shutters, and the darker doors. */
    shutter: { base: 'pg-ochre', toward: 'ink-soft', amount: 0.52 },
    door: { base: 'pg-ochre', toward: 'ink-soft', amount: 0.68 },
    /** Worn clay floor tiles of the five-foot way, with a granite kerb. */
    floor: { base: 'pg-terracotta', toward: 'mist', amount: 0.55 },
    kerb: { base: 'mist', toward: 'bone', amount: 0.2 },
    /** Glazed green ceramic ventilation grilles (Phase 8C.4; as photographed on Armenian Street). */
    grille: { base: 'pk-jade', toward: 'bone', amount: 0.12 },
  } as const satisfies Record<string, ToneMix | ColorToken>,
  /**
   * Dusk grade (Step 3.3), applied in the street's own shader on top of the shared scene
   * lights. The key is a low evening light from the open end of the street, above the
   * camera's side, so the façades facing the thread catch amber and the far sides and
   * recesses fall into a cool indigo shade.
   */
  lighting: {
    /** Direction towards the warm key (world space, normalised in the shader). */
    key: [0.8, 0.5, 0.45],
    warm: 'env-pg-sun',
    cool: 'pg-sea',
    /** How far lit surfaces lean amber, and turned-away surfaces lean cool (0 to 1). */
    warmAmount: 0.75,
    coolAmount: 0.4,
    /** Brightness of fully lit surfaces relative to the shared lighting. */
    keyGain: 1.32,
    /** Brightness inside the five-foot way at the shopfront, and at wall bases. */
    recess: 0.5,
    contact: 0.82,
    /** Brightness on the undersides of eaves, sills and other projections (Phase 7B.1). */
    underside: 0.55,
    /** Lamplight through the louvred transoms over the shop doors (Phase 7B.1). */
    lamp: 0.85,
    /** Warm spill from the shopfronts (standard and high). */
    spill: 0.95,
    /** Warm edge on roofs and gables facing the key (high). */
    edge: 0.5,
    /** Aerial depth: how far distant façades ease towards the sky colour, and its level. */
    haze: 0.4,
    skyLevel: 0.9,
    /** Heritage feature highlight: the rest of the street dims, the chosen part lifts. */
    highlightDim: 0.78,
    highlightLift: 0.28,
  } as const satisfies {
    key: readonly [number, number, number];
    warm: ColorToken;
    cool: ColorToken;
    [setting: string]: unknown;
  },
  rows: [
    {
      // Far side, from just before the Penang knot to where the thread turns away.
      frontX: -2.05,
      facing: 1,
      startZ: -9.2,
      units: [
        // Phase 8C.4: families in runs; widths, storeys, bays and tones unchanged.
        { width: 0.88, storeys: 2, bays: 2, tone: 0, family: 'southern' },
        { width: 0.85, storeys: 2, bays: 2, tone: 1, family: 'southern' },
        { width: 0.94, storeys: 2, bays: 3, tone: 2, family: 'straits' },
        { width: 0.88, storeys: 3, bays: 2, tone: 3, family: 'straits' },
        { width: 0.85, storeys: 2, bays: 2, tone: 0, family: 'early' },
        { width: 0.91, storeys: 2, bays: 3, tone: 2, family: 'early' },
        { width: 0.85, storeys: 2, bays: 2, tone: 1, family: 'southern' },
        { width: 0.88, storeys: 2, bays: 2, tone: 3, family: 'southern' },
        { width: 0.94, storeys: 3, bays: 3, tone: 0, family: 'southern' },
        { width: 0.85, storeys: 2, bays: 2, tone: 2, family: 'deco' },
        { width: 0.88, storeys: 2, bays: 2, tone: 1, family: 'deco' },
      ],
    },
    {
      // Near side, beyond the Penang knot only, so nothing stands between it and the camera.
      frontX: -0.25,
      facing: -1,
      startZ: -11.4,
      units: [
        { width: 0.88, storeys: 2, bays: 2, tone: 2, family: 'southern' },
        { width: 0.85, storeys: 2, bays: 2, tone: 3, family: 'southern' },
        { width: 0.94, storeys: 3, bays: 3, tone: 0, family: 'straits' },
        { width: 0.85, storeys: 2, bays: 2, tone: 1, family: 'straits' },
      ],
    },
  ] as const satisfies readonly ShophouseRow[],
  /**
   * When the street fades in: over the camera's crossing of the threshold, before the
   * Penang pose held at 1.5. It fades out before the palette changes to Perak's (the top
   * of section 2; cameraPath.ts, HANDOVER), so the camera never flies past a half-faded
   * street and the thread alone leads on to Perak.
   */
  visible: { in: [0.6, 1.0], out: { boundary: 2 } },
} as const satisfies { visible: SceneWindow } & Record<string, unknown>;

/**
 * The architectural character of the `index`-th unit along the street (counted across
 * both rows): its plaster tone, family and shutter colour. Pastels and shutters vary in
 * turn, so neighbouring units never share shutters; the family is the unit's own
 * (Phase 8C.4; until then a front treatment in turn).
 */
export function shophouseCharacter(
  index: number,
  unit: ShophouseUnit,
): { tone: ToneMix; family: ShophouseFamily; shutter: ToneMix } {
  const { tones, character: C } = PENANG_STREET;
  const tone: ToneMix =
    index % C.pastelEvery === 1
      ? (C.pastels[index % C.pastels.length] ?? C.pastels[0])
      : (tones[unit.tone % tones.length] ?? tones[0]);
  const shutter = C.shutters[(index * 5) % C.shutters.length] ?? C.shutters[0];
  return { tone, family: unit.family, shutter };
}
