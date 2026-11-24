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
 * lower range closes the valley beyond the knot on the +x side, and the limestone towers
 * stand on the valley floor behind the thread. Foreground hills stay low, at the frame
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

/** A limestone tower: base centre on the valley floor, radius at the walls, height. */
export interface TowerSpec {
  x: number;
  z: number;
  radius: number;
  height: number;
  /** Slight lean of the top, world units along x and z. */
  lean: readonly [number, number];
  seed: number;
  /**
   * Karst form (Phase 6), each optional with a restrained default:
   * - wallTop: share of the height where the walls turn into the crown (default 0.74);
   * - taper: how much narrower the walls are at the top than at the foot (default 0.06);
   * - flare: how much broader the sloping, forested foot is than the walls (default 0.3);
   * - ledges: amplitude of the bulges and ledges up the walls (default 0.05);
   * - crown: how uneven the crown is, its summits and saddles (default 0.15);
   * - peak: offset of the highest point from the centre, as a share of the radius along
   *   x and z, for an asymmetric summit (default none).
   */
  wallTop?: number;
  taper?: number;
  flare?: number;
  ledges?: number;
  crown?: number;
  peak?: readonly [number, number];
  /**
   * How uneven the plan is (Phase 6I.3): an elongated, lopsided outline rather than a
   * drum (default 0.12).
   */
  irregular?: number;
  /**
   * Phase 7D: share of the landscape's `karst.rise` this tower takes (default 1), so the
   * towers do not all grow by the same proportion.
   */
  rise?: number;
}

export const PERAK_LANDSCAPE = {
  /** Valley floor, just below the thread (which runs at y ≈ -1.8 here). */
  groundY: -2.3,
  /**
   * Like the Penang street, the landscape is a soft silhouette that dissolves into the
   * Perak palette behind the canvas and stays quieter than the thread; it is a little more
   * present than the Penang street (Phase 6), because its jade and limestone are darker.
   * Denser since Phase 6I.1, so the forest and the limestone read as solid forms.
   */
  opacity: 0.8,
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
      foot: { base: 'pk-jade', toward: 'pk-cave', amount: 0.7 },
      crestTone: { base: 'pk-pond', toward: 'pk-cave', amount: 0.35 },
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
      foot: { base: 'pk-jade', toward: 'pk-cave', amount: 0.7 },
      crestTone: { base: 'pk-pond', toward: 'pk-cave', amount: 0.3 },
    },
    {
      // Forested foothills between the valley floor and the higher range.
      crest: [
        [-4.6, -15, 0.9],
        [-5.8, -22, 1.5],
        [-5.4, -29, 1.3],
        [-3.8, -35, 1.1],
      ],
      front: 2.2,
      back: 2.6,
      side: 1,
      roughness: 0.25,
      seed: 4.1,
      foot: { base: 'pk-jade', toward: 'pk-cave', amount: 0.6 },
      crestTone: { base: 'pk-jade', toward: 'pk-cave', amount: 0.4 },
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
      foot: { base: 'pk-jade', toward: 'pk-cave', amount: 0.5 },
      crestTone: { base: 'pk-jade', toward: 'pk-cave', amount: 0.25 },
    },
  ] as const satisfies readonly RidgeSpec[],
  /**
   * Limestone towers on the valley floor, beyond the thread and clear of the knot. Their
   * proportions are stylised: tall enough to read as towers against the ranges. Phase 6
   * gives them irregular karst forms (steep, ledged walls and uneven crowns) and adds a
   * group in the middle distance, between the thread and the foothills, where the
   * Perak views on wide and narrow screens both see the valley floor (z -22 to -30): a
   * tall spire, a broad twin-summited massif, the tallest tower further back and a small
   * pinnacle, and one further forward (z -19.5) for the opening of the chapter.
   * The first four keep their places.
   */
  towers: [
    {
      x: -2.8,
      z: -26.2,
      radius: 0.62,
      height: 1.6,
      lean: [0.06, -0.04],
      seed: 0.4,
      crown: 0.28,
      peak: [0.3, -0.2],
    },
    {
      x: -4.4,
      z: -22.2,
      radius: 0.5,
      height: 1.15,
      lean: [-0.05, 0.03],
      seed: 1.9,
      wallTop: 0.68,
      taper: 0.14,
      crown: 0.26,
      peak: [0.2, 0.15],
    },
    {
      x: -3.6,
      z: -31.6,
      radius: 0.75,
      height: 1.9,
      lean: [0.04, 0.06],
      seed: 3.1,
      ledges: 0.08,
      crown: 0.3,
    },
    {
      x: -5.6,
      z: -35.6,
      radius: 0.5,
      height: 1.2,
      lean: [-0.04, -0.05],
      seed: 4.7,
      taper: 0.12,
      crown: 0.28,
      peak: [-0.2, 0.2],
    },
    // The middle-distance group (Phase 6).
    {
      x: -3.4,
      z: -23.8,
      radius: 0.56,
      height: 2.2,
      lean: [-0.08, -0.05],
      seed: 5.3,
      // Phase 7D: the spire of the middle group rises most, a clear vertical accent.
      rise: 1.4,
      wallTop: 0.74,
      taper: 0.24,
      flare: 0.4,
      ledges: 0.12,
      crown: 0.22,
      peak: [-0.12, 0.1],
    },
    {
      x: -5.5,
      z: -25.4,
      radius: 0.85,
      height: 1.9,
      lean: [0.05, -0.06],
      seed: 6.8,
      wallTop: 0.72,
      taper: 0.16,
      flare: 0.42,
      ledges: 0.13,
      crown: 0.45,
      peak: [0.35, 0.25],
    },
    {
      x: -6.8,
      z: -27.8,
      radius: 0.62,
      height: 2.7,
      lean: [0.07, 0.04],
      seed: 8.2,
      // Phase 7D: already the tallest; it grows least, so it does not crop the frame.
      rise: 0.6,
      wallTop: 0.78,
      taper: 0.14,
      ledges: 0.12,
      crown: 0.3,
      peak: [0.2, -0.3],
    },
    {
      // Moved forward (Phase 6 B.1) from the foothills behind the group, where it was
      // mostly hidden, onto the valley floor at the foot of the foothills, to give the
      // opening of the chapter a second tower.
      x: -4.1,
      z: -19.5,
      radius: 0.6,
      height: 1.9,
      lean: [-0.03, 0.05],
      seed: 9.6,
      // Phase 7D: the opening's foreground tower grows least, so it stays in frame.
      rise: 0.6,
      wallTop: 0.68,
      taper: 0.16,
      flare: 0.4,
      crown: 0.32,
      peak: [0.25, -0.15],
      // The largest tower at the chapter's opening: a stronger, lopsided plan and deeper
      // ledges (Phase 6I.3).
      ledges: 0.12,
      irregular: 0.22,
    },
    {
      // A smaller, secondary formation beside the largest tower of the opening (Phase
      // 6I.3), so it no longer stands alone as one pale mass.
      x: -3.35,
      z: -20.35,
      radius: 0.32,
      height: 1.0,
      lean: [0.04, 0.03],
      seed: 12.4,
      wallTop: 0.7,
      taper: 0.2,
      flare: 0.45,
      ledges: 0.1,
      crown: 0.32,
      peak: [0.25, 0.2],
      irregular: 0.18,
    },
    {
      x: -2,
      z: -29,
      radius: 0.42,
      height: 1.2,
      lean: [0.05, 0.02],
      seed: 11.1,
      wallTop: 0.8,
      taper: 0.25,
      crown: 0.3,
    },
  ] as const satisfies readonly TowerSpec[],
  /**
   * Karst refinements (Phase 6I.3), on every tower:
   * - erosion: depth of the vertical channels and buttresses down the walls (strongest
   *   mid-wall), and `bands` of the horizontal ledges and overhangs;
   * - skirt: how much wider and higher the forested, sloping foot is;
   * - cliffs: bare rock shows only on some faces of a tower, with forest hanging between
   *   them in vertical streaks, so no tower reads as one uniform pale face.
   * Phase 7D (geological scale) strengthened them, without adding vertices: deeper erosion
   * and bands, less forest at the foot and fewer bare faces, and:
   * - rise: how much taller the towers are (1.25, each scaled by its own `rise` share, so
   *   they range from about 1.15 to 1.35 times their Phase 6 height; 1.35 throughout
   *   cropped the opening on wide screens and hid a tower behind the title on phones);
   * - slender: their radius, so they read as steep towers rather than domes;
   * - walls: the least share of the height that is wall before the crown (straighter,
   *   higher walls); ledges: added to every tower's ledges.
   */
  karst: {
    erosion: 0.1,
    bands: 0.08,
    skirt: 1.5,
    footLine: 0.18,
    crown: 1.45,
    cliffs: 0.8,
    rise: 1.25,
    slender: 0.9,
    walls: 0.8,
    ledges: 0.03,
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
    meadow: { base: 'pk-jade', toward: 'pk-pond', amount: 0.35 } as ToneMix,
    woods: { base: 'pk-jade', toward: 'pk-cave', amount: 0.62 } as ToneMix,
  },
  /**
   * Rock and forest tones of the towers (forest at the foot and on the rounded top). The
   * rock is darker and more matte since Phase 7D (from 0.2), weathered rather than pale.
   */
  limestone: { base: 'pk-limestone', toward: 'pk-cave', amount: 0.5 } as ToneMix,
  forest: { base: 'pk-jade', toward: 'pk-cave', amount: 0.45 } as ToneMix,
  /**
   * Procedural surface detail (Step 4.2; see scenes/perak/landscapeMaterial.ts). Tints are
   * hue-only shifts towards a token (0 none, 1 full); the rest are shading strengths.
   */
  surface: {
    /**
     * Limestone: how much forest hangs down the walls in vertical streaks (Phase 6I.3),
     * breaking up the bare faces.
     */
    streaks: 0.85,
    /** Limestone: how far shadowed vertical erosion channels darken the rock (Phase 6I.3). */
    channels: 0.5,
    /**
     * Limestone: cool grey (pk-tin) to warm (pk-shaft) mineral variation. Restrained in
     * Phase 7D (from 0.45 each): the strong variation read as pale, waxy smears.
     */
    mineralGrey: 0.22,
    mineralWarm: 0.15,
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
    faceVariation: 0.16,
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
    haze: { base: 'pk-pond', toward: 'pk-cave', amount: 0.45 } as ToneMix,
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
