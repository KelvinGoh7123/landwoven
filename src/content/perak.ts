/**
 * Perak (Chapter 02) landscape blockout (Phase 4 Step 4.1): a valley the woven thread
 * runs along, in the spirit of the Lenggong Valley.
 *
 * An original, stylised interpretation, not a geographically exact model of the valley
 * or of any archaeological site. It keeps to the landscape's broad character only: a
 * broad valley floor with a river, enclosed by long forested granite ranges, and a few
 * steep-walled, round-topped limestone towers standing out of it, with pockets of forest
 * at their feet and on their tops. Two families of form are kept apart: the ranges are
 * long, soft, rounded ridges (granite under forest); the limestone towers are short,
 * near-vertical masses. No caves, artefacts, buildings or people.
 *
 * References: UNESCO World Heritage Centre, "Archaeological Heritage of the Lenggong
 * Valley" (https://whc.unesco.org/en/list/1396/), and its nomination dossier
 * (https://whc.unesco.org/uploads/nominations/1396.pdf), which describe a valley at about
 * 100 m above sea level between the higher, granitic Titiwangsa Range and the lower
 * Bintang Range (also granite), the Perak River with its little islands and tributaries
 * flowing through it, pockets of tropical rainforest around the limestone massifs, and
 * exposed limestone massifs with "steep-to-vertical walls with rounded tops".
 *
 * World layout: the Perak knot is at z = -22 (x ≈ 1.6). The camera looks down on it from
 * the +x side, so the higher range runs along the far (-x) side as the backdrop, the
 * lower range closes the valley beyond the knot on the +x side, and the limestone massifs
 * (Phase 8C.2; towers until then) stand on the valley floor behind the thread. Foreground hills stay low, at the frame
 * edges, so nothing rises between the camera and the knot or behind the headings.
 */
import type { ColorToken } from '../styles/tokens.ts';
import type { SceneWindow } from './cameraPath.ts';

/** A colour mixed from two tokens: `base` moved towards `toward` by `amount` (0 to 1). */
export interface ToneMix {
  base: ColorToken;
  toward: ColorToken;
  amount: number;
}

/**
 * A ridge: a crest line through [x, z, height above ground] points (smoothly
 * interpolated), with flanks falling to the valley floor `front` units towards the
 * valley (+side) and `back` units away from it.
 */
export interface RidgeSpec {
  crest: readonly (readonly [number, number, number])[];
  front: number;
  back: number;
  /** Which way the valley lies from the crest: 1 or -1 (flips the flank widths). */
  side: 1 | -1;
  /** Amplitude of the crest's undulation, world units. */
  roughness: number;
  /** Deterministic phase for the undulation, so ridges never repeat each other. */
  seed: number;
  foot: ToneMix;
  crestTone: ToneMix;
}

/** One lobe of a massif's plan: an ellipse offset from the massif's centre. */
export interface MassifLobe {
  /** Offset of the lobe's centre from the massif's centre (x, z), world units. */
  at: readonly [number, number];
  /** Radii along and across the lobe, world units. */
  radii: readonly [number, number];
  /** Rotation of the lobe about the vertical, radians. */
  angle: number;
}

/**
 * A limestone massif (Phase 8C.2): a broad, irregular hill of limestone on the valley
 * floor. Its plan is the union of a few elliptical lobes, cut by gullies; some of its
 * sides are sheer cliffs, the others steep forested slopes; it rises from a forested
 * talus apron to a knolled, forested crown. Not a lathe around one axis, so no two
 * massifs, or two sides of one massif, share a silhouette.
 */
export interface MassifSpec {
  /** Centre on the valley floor. */
  x: number;
  z: number;
  /** Height of the crown above the valley floor, world units. */
  height: number;
  lobes: readonly MassifLobe[];
  /** Deterministic phase for every variation, so massifs never repeat each other. */
  seed: number;
  /**
   * Share of the tier's facets and rings (0 to 1): the near massifs take the most, the
   * distant ones, seen small and through haze, far fewer.
   */
  detail: number;
  /** Gullies cutting into the plan: their directions (radians; 0 is +x). */
  gullies?: readonly number[];
  /** How deep the gullies cut, as a share of the radius (default 0.26). */
  gullyDepth?: number;
  /** Share of the height where the wall gives way to the crown (default 0.66). */
  cliffTop?: number;
  /** How much the crown's edge rises and falls around the massif (default 0.14). */
  rim?: number;
  /** Width of the forested talus apron, as a share of the radius (default 0.3). */
  talus?: number;
  /** How knolled the crown is (default 0.5). */
  knolls?: number;
  /** How much of the walls is sheer, bare cliff rather than forested slope (default 0.75). */
  cliffs?: number;
  /** Direction the main cliffs face (radians; default 0.15, towards the open valley and the key light). */
  face?: number;
}

export const PERAK_LANDSCAPE = {
  /** Valley floor, just below the thread (which runs at y ≈ -1.8 here). */
  groundY: -2.3,
  /**
   * Settled opacity. Solid since Phase 8C.1 (Natural Light & Air; until then a soft
   * silhouette that dissolved into the chapter colour): the environment stands in its own
   * sky. Its near dissolve, far fade and the chapter handover still fade it.
   */
  opacity: 1,
  /**
   * Its own distance window from the camera, wider than the thread's: [start, end] of the
   * near dissolve (so nothing fills the lens on the way in) and of the far horizon.
   */
  depth: { near: [0.6, 2.4], far: [22, 34] },
  /** Ranges, back to front. */
  ridges: [
    {
      // The higher range: the long backdrop on the far side of the valley.
      crest: [
        [-10, -12, 2.4],
        [-12.5, -20, 3.4],
        [-13, -28, 3],
        [-11.5, -36, 3.6],
        [-8, -44, 2.8],
      ],
      front: 5.5,
      back: 4,
      side: 1,
      roughness: 0.55,
      seed: 0.7,
      foot: { base: 'env-canopy', toward: 'pk-cave', amount: 0.7 },
      crestTone: { base: 'env-meadow', toward: 'env-canopy', amount: 0.35 },
    },
    {
      // The lower range, closing the valley beyond the knot on the near side.
      crest: [
        [10, -26, 2.4],
        [9, -34, 3.2],
        [5, -41, 2.8],
        [-1, -46, 3],
      ],
      front: 4.5,
      back: 3,
      side: -1,
      roughness: 0.4,
      seed: 2.3,
      foot: { base: 'env-canopy', toward: 'pk-cave', amount: 0.7 },
      crestTone: { base: 'env-meadow', toward: 'env-canopy', amount: 0.3 },
    },
    {
      // Forested foothills between the valley floor and the higher range.
      crest: [
        [-4.6, -15, 0.45],
        [-5.8, -22, 0.6],
        [-5.4, -29, 0.55],
        [-3.8, -35, 0.5],
      ],
      front: 2.2,
      back: 2.6,
      side: 1,
      roughness: 0.25,
      seed: 4.1,
      foot: { base: 'env-canopy', toward: 'pk-cave', amount: 0.6 },
      crestTone: { base: 'env-meadow', toward: 'env-canopy', amount: 0.4 },
    },
    {
      // Low foreground hill at the right-hand edge, beyond the knot.
      crest: [
        [4.2, -24, 0.45],
        [5.6, -26.5, 0.65],
        [7.4, -28, 0.5],
      ],
      front: 1.4,
      back: 1.6,
      side: -1,
      roughness: 0.08,
      seed: 5.6,
      foot: { base: 'env-canopy', toward: 'pk-cave', amount: 0.5 },
      crestTone: { base: 'env-meadow', toward: 'env-canopy', amount: 0.25 },
    },
  ] as const satisfies readonly RidgeSpec[],
  /**
   * Limestone massifs on the valley floor (Phase 8C.2; until then ten narrow towers):
   * beyond the thread and clear of the knot, in three layers. Near the opening, a
   * forward massif and a low knoll; in the middle distance, the great massif, a long,
   * lobed wall of limestone across the valley, with two companions; and two distant
   * massifs dissolving into the haze behind. An interpretation of the valley's character,
   * not a model of any particular hill.
   */
  massifs: [
    {
      // The forward massif that frames the chapter opening.
      x: -4.6,
      z: -20.6,
      height: 2.6,
      seed: 4.4,
      detail: 0.7,
      cliffTop: 0.7,
      gullies: [1.1, 3.9],
      talus: 0.38,
      lobes: [
        { at: [0, 0], radii: [0.95, 0.7], angle: 0.6 },
        { at: [0.45, -0.5], radii: [0.6, 0.48], angle: 1.3 },
      ],
    },
    {
      // A low, forested knoll in front of the great massif.
      x: -2.4,
      z: -26.4,
      height: 1.3,
      seed: 8.3,
      detail: 0.35,
      cliffs: 0.5,
      lobes: [{ at: [0, 0], radii: [0.7, 0.5], angle: 0.3 }],
    },
    {
      x: -6.1,
      z: -23.6,
      height: 3.6,
      seed: 2.7,
      detail: 0.75,
      gullies: [0.9, 3.6],
      rim: 0.16,
      lobes: [
        { at: [0, 0], radii: [1.15, 0.85], angle: 1.4 },
        { at: [0.5, 0.65], radii: [0.75, 0.55], angle: 0.2 },
      ],
    },
    {
      // The great massif.
      x: -8.2,
      z: -28.4,
      height: 5,
      seed: 1.3,
      detail: 1,
      gullies: [0.3, 2.2, 4],
      rim: 0.12,
      knolls: 0.6,
      lobes: [
        { at: [0, 0], radii: [3.2, 1.8], angle: 1.25 },
        { at: [1.2, -2.4], radii: [1.8, 1.3], angle: 0.4 },
        { at: [-0.8, 2.6], radii: [1.5, 1.1], angle: 1.9 },
      ],
    },
    {
      x: -3.8,
      z: -31.2,
      height: 3.2,
      seed: 6.1,
      detail: 0.6,
      gullies: [2.6],
      knolls: 0.7,
      lobes: [
        { at: [0, 0], radii: [1.4, 0.9], angle: 0.9 },
        { at: [-0.6, 0.8], radii: [0.9, 0.7], angle: 0.2 },
      ],
    },
    {
      // Distant massifs, layers in the haze.
      x: -11.5,
      z: -40,
      height: 6.2,
      seed: 9.9,
      detail: 0.42,
      gullies: [0.5, 1.9, 3.3, 5],
      rim: 0.16,
      cliffs: 0.62,
      lobes: [
        { at: [0, 0], radii: [4, 2.2], angle: 1 },
        { at: [2.5, -1], radii: [2, 1.6], angle: 0.3 },
      ],
    },
    {
      x: 3.4,
      z: -42,
      height: 4,
      seed: 12.2,
      detail: 0.32,
      gullies: [3.9],
      cliffs: 0.6,
      lobes: [{ at: [0, 0], radii: [2.5, 1.4], angle: -0.3 }],
    },
  ] as const satisfies readonly MassifSpec[],
  /**
   * Surface relief of the massifs (Phase 8C.2), built into the geometry once per visit:
   * - canopy: lumps of forest canopy on the forested slopes, talus and crown;
   * - rock: angular blocks and buttresses on the bare cliffs, stretched up the wall, and
   *   irregular ledges between the beds;
   * - scale: world units per noise cell (larger is broader relief).
   * Deterministic value noise, so every visit and tier has the same forms.
   */
  karst: {
    canopy: 0.2,
    rock: 0.26,
    ledges: 0.06,
    scale: 0.75,
  },
  /**
   * The valley floor (Phase 6I.3): a broad, gently undulating plain under the towers and
   * ranges, so they stand on ground and the ranges' feet are hidden in it. Meadow along
   * the river and darker woods towards the ranges; it reaches beyond the scene's far fade
   * on every side the camera looks towards, so it has no visible edge. It has its own
   * surface kind with a light shading path (one noise lookup), because it covers much of
   * the screen. `cells` is its finest grid: standard and high sample it at half (the full
   * grid looked identical on high and cost frame time with Perak at its GPU budget), low at
   * a third.
   */
  floor: {
    x: [-26, 18] as const,
    z: [2, -60] as const,
    cells: [44, 62] as const,
    meadow: { base: 'env-meadow', toward: 'env-canopy', amount: 0.45 } as ToneMix,
    woods: { base: 'env-canopy', toward: 'pk-cave', amount: 0.4 } as ToneMix,
  },
  /**
   * Rock and forest tones of the towers (forest at the foot and on the rounded top). The
   * rock is darker and more matte since Phase 7D (from 0.2), weathered rather than pale.
   */
  limestone: { base: 'env-limestone', toward: 'env-limestone-shade', amount: 0.4 } as ToneMix,
  forest: { base: 'env-canopy', toward: 'pk-cave', amount: 0.25 } as ToneMix,
  /**
   * Procedural surface detail (Step 4.2; see scenes/perak/landscapeMaterial.ts). Tints are
   * hue-only shifts towards a token (0 none, 1 full); the rest are shading strengths.
   */
  surface: {
    /**
     * Limestone: how much forest hangs down the walls in vertical streaks (Phase 6I.3),
     * breaking up the bare faces. Light since Phase 8C.2 (from 0.85): over the massifs'
     * broad cliffs, strong streaks read as camouflage; the cliffs and forested slopes are
     * now separated by the geometry instead.
     */
    streaks: 0.25,
    /**
     * Limestone (Phase 8C.2): dark water and algae staining running down the cliffs, as
     * on tropical limestone. From the same stretched noise as the streaks (no extra lookup).
     */
    stains: 0.55,
    /** Limestone (Phase 8C.2): how far the rock is pulled towards a neutral grey. */
    neutral: 0.5,
    /** Limestone: how far shadowed vertical erosion channels darken the rock (Phase 6I.3). */
    channels: 0.5,
    /**
     * Limestone: cool grey (pk-tin) to warm (pk-shaft) mineral variation. Restrained in
     * Phase 7D (from 0.45 each): the strong variation read as pale, waxy smears.
     */
    mineralGrey: 0.22,
    mineralWarm: 0.08,
    /** Limestone: how far recessed pockets darken towards pk-cave. */
    pocketDepth: 0.55,
    /**
     * Limestone bedding (Phase 7D): seams per world unit of height, and how far they
     * darken. They replace the thin fractures of Phase 4.
     */
    strata: 3.2,
    strataDepth: 0.7,
    /** Limestone: darkening along vertical erosion runnels. */
    runnels: 0.4,
    /** Forest canopy: broad tonal range (plus or minus) and hue breakup towards pk-pond. */
    canopyBroad: 0.18,
    canopyHue: 0.35,
    /** Shade on steep forest slopes, and on rock faces turned downwards. */
    slopeShade: 0.78,
    overhangShade: 0.62,
    /**
     * Limestone (Phase 7D.1B): how far each flat rock face's tone varies with its
     * orientation (plus or minus), so cliffs read as broken faces.
     */
    faceVariation: 0.09,
  },
  /**
   * Atmosphere (Step 4.3; see scenes/perak/landscapeMaterial.ts): a grade on the
   * landscape's own lit colour, so the thread keeps the shared scene lights. A low key
   * raking across the valley from the right (Phase 6) warms the faces turned to it
   * (pk-shaft) and leaves those turned away in cool forest shade (pk-jade), so each
   * limestone tower shows a lit and a shaded wall. With distance, colour eases into a
   * misty grey-jade haze (pk-pond), paler than the forested ranges, so the ranges step
   * back in lighter layers before the far alpha fade.
   */
  lighting: {
    /** Direction towards the key light, world space (normalised in the shader). */
    key: [0.72, 0.5, 0.18] as const,
    /** Hue-only tint strengths, and the brightness of the lit and shaded sides. */
    warmAmount: 0.5,
    coolAmount: 0.5,
    keyGain: 1.3,
    shadeGain: 0.72,
    /** Standard and High: cooler, darker low ground on the valley floor. */
    valleyShade: 0.86,
    /** The haze colour: muted pk-pond, deepened slightly towards the pk-cave background. */
    haze: { base: 'env-pk-air', toward: 'env-pk-land', amount: 0.15 } as ToneMix,
    /** Distance from the camera over which the haze builds up, and its full strength. */
    hazeRange: [6, 26] as const,
    hazeAmount: 0.5,
    /** The river is only partly hazed, so its sheen stays readable along the valley. */
    riverHaze: 0.5,
  },
  /**
   * A restrained suggestion of the river: a thin flat ribbon on the valley floor that
   * winds near the thread, from beyond the Penang street to the far end of the valley.
   */
  river: {
    from: -17,
    to: -42,
    /** Offset from the thread's centre line, and the amplitude of its own meander. */
    offset: -1.1,
    meander: 0.4,
    width: 0.14,
    /**
     * Darker banks, and the centre of the channel (`deep`), which catches the light as a
     * pale sheen (Phase 6), so the river reads along the valley.
     */
    tone: { base: 'pk-pond', toward: 'pk-cave', amount: 0.35 } as ToneMix,
    deep: { base: 'pk-pond', toward: 'pk-limestone', amount: 0.28 } as ToneMix,
  },
  /**
   * The landscape rises after the palette changes to Perak's (the top of section 2) and
   * dissolves before it changes to Kuala Lumpur's (section 3; cameraPath.ts, HANDOVER).
   */
  visible: { in: { boundary: 2 }, out: { boundary: 3 } },
} as const satisfies { visible: SceneWindow } & Record<string, unknown>;
