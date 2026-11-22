/**
 * Kuala Lumpur (Chapter 03) architectural contrast blockout (Phase 5 Step 5.1): a small
 * group of Malay houses at human scale, in the spirit of Kampung Baru, with a much larger
 * modern skyline rising beyond them. The two exist side by side: the village is a living
 * neighbourhood, not a museum piece set apart from the city.
 *
 * An original, stylised interpretation, not a geographically exact model of Kampung Baru,
 * of any particular house or of any identifiable tower. It keeps to broad architectural
 * character only:
 * - Houses: timber-walled bodies under steep pitched roofs, some raised on posts, some
 *   with the ground floor enclosed (the modernised vernacular house), a few with a lower
 *   front veranda (serambi). Roofs vary between the long gable roof and the hipped roof,
 *   and the houses differ in size, height and orientation. No ornament, carving,
 *   signage, sacred buildings or people.
 * - Towers: generic high-rise masses of different heights, plans and setbacks, with a
 *   few simple crowns. None reproduces a real building (PROJECT_PLAN.md §3.4 IP note).
 *
 * References: S. R. Ju, S. Omar and Y. E. Ko, "Modernization of the Vernacular Malay
 * House in Kampong Bharu, Kuala Lumpur", Journal of Asian Architecture and Building
 * Engineering 11(1), 2012, pp. 95–102 (https://doi.org/10.3130/jaabe.11.95), on the
 * traditional house's roof, wall and pillar elements and how residents have modernised
 * them; "Balancing tradition and development: preserving the skyline of Kampung Baru
 * Urban Village, Kuala Lumpur" (UiTM Institutional Repository,
 * https://ir.uitm.edu.my/id/eprint/146209/), on the village's low skyline beside the
 * surrounding high-rise development.
 *
 * World layout: the Kuala Lumpur knot is at z = -34 (x ≈ -0.4), seen from the +x side,
 * so the ground the camera sees lies beyond the knot towards -x and -z. The village sits
 * just beyond the knot, along the thread, in the middle distance; the towers stand in
 * two loose layers further back, so the houses stay readable in front of them. Nothing
 * stands between the camera and the knot.
 */
import type { SceneWindow } from './cameraPath.ts';
import type { ToneMix } from './perak.ts';

/** A house's roof form: the long gable roof, or the hipped roof. */
export type RoofForm = 'long' | 'limas';

/** A traditional house. Lengths are world units; `facing` turns it about the vertical. */
export interface HouseSpec {
  x: number;
  z: number;
  /** Rotation about y, radians (0: ridge along z). */
  facing: number;
  /** Across the ridge, and along it. */
  width: number;
  length: number;
  /** The ground floor: open, on posts, or enclosed (a modernised house). */
  ground: 'posts' | 'enclosed';
  /** Height of the floor above the ground (posts), or of the enclosed ground floor. */
  raise: number;
  /** Height of the timber walls of the main floor, and of the roof above them. */
  wall: number;
  roofHeight: number;
  roof: RoofForm;
  /** A lower veranda (serambi) across the front gable end. */
  veranda: boolean;
  /** Timber wall boards laid horizontally or vertically. */
  cladding: 'horizontal' | 'vertical';
  /** Roof covering: clay-toned tiles, or muted corrugated metal sheet. */
  roofing: 'tile' | 'sheet';
  /** How weathered the timber is: 0 renewed, 1 long-weathered. */
  weathering: number;
}

/** A crown on top of a tower (decorative silhouette only, never a real building's). */
export type CrownForm = 'flat' | 'step' | 'slant' | 'fin';

/** A modern tower: base centre on the ground, plan size, height and silhouette. */
export interface TowerSpec {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  /** Rotation about y, radians. */
  facing: number;
  /** Cut corners in plan (shown from the standard tier up). */
  chamfer: boolean;
  /** Setbacks: [share of the height where it steps in, plan scale above it]. */
  setbacks: readonly (readonly [number, number])[];
  crown: CrownForm;
  /**
   * Façade: a glass curtain wall with thin floor lines, horizontal concrete bands between
   * glazed floors, or vertical concrete fins between narrow glazed bays.
   */
  facade: 'curtain' | 'banded' | 'ribbed';
  /** Width of one glazed bay, world units (smaller is a denser façade). */
  bay: number;
}

/** A clump of village trees: centre, radius and height of the canopy. */
export interface TreeSpec {
  x: number;
  z: number;
  radius: number;
  height: number;
}

export const KL_CITY = {
  /** Ground level, below the thread (which runs at y ≈ -1.25 at the knot). */
  groundY: -1.95,
  /**
   * Like Penang and Perak, a soft silhouette that stays quieter than the thread; denser
   * since Phase 6I.1, so the village and the skyline separate as forms.
   */
  opacity: 0.72,
  /** Its own distance window from the camera: near dissolve, and the far horizon. */
  depth: { near: [0.6, 2.4], far: [26, 40] },
  /** The village ground: an irregular patch that fades into the night at its edges. */
  village: {
    centre: [-4.4, -37.6] as const,
    radius: [3.6, 3.9] as const,
    /** Lanes through the village, as polylines of [x, z]. */
    lanes: [
      [
        [-1.6, -35.2],
        [-3.4, -36.4],
        [-5.2, -37.2],
        [-7.6, -37.4],
      ],
      [
        [-3.8, -33.8],
        [-4.0, -36.6],
        [-3.6, -39.4],
        [-4.2, -41.2],
      ],
    ] as const,
    laneWidth: 0.22,
  },
  /** Houses, near to far. */
  houses: [
    {
      x: -2.7,
      z: -35.5,
      facing: 0.5,
      width: 0.74,
      length: 0.95,
      ground: 'posts',
      raise: 0.22,
      wall: 0.3,
      roofHeight: 0.38,
      roof: 'long',
      veranda: true,
      cladding: 'horizontal',
      roofing: 'tile',
      weathering: 0.7,
    },
    {
      x: -4.1,
      z: -34.6,
      facing: -0.35,
      width: 0.7,
      length: 0.84,
      ground: 'posts',
      raise: 0.2,
      wall: 0.27,
      roofHeight: 0.3,
      roof: 'limas',
      veranda: false,
      cladding: 'vertical',
      roofing: 'sheet',
      weathering: 0.5,
    },
    {
      x: -4.9,
      z: -36.4,
      facing: 1.25,
      width: 0.8,
      length: 1.05,
      ground: 'enclosed',
      raise: 0.28,
      wall: 0.28,
      roofHeight: 0.36,
      roof: 'long',
      veranda: true,
      cladding: 'horizontal',
      roofing: 'sheet',
      weathering: 0.2,
    },
    {
      x: -2.9,
      z: -38.2,
      facing: 0.1,
      width: 0.7,
      length: 0.9,
      ground: 'posts',
      raise: 0.24,
      wall: 0.28,
      roofHeight: 0.34,
      roof: 'long',
      veranda: false,
      cladding: 'vertical',
      roofing: 'tile',
      weathering: 0.8,
    },
    {
      x: -6.2,
      z: -38.2,
      facing: -0.6,
      width: 0.84,
      length: 0.95,
      ground: 'posts',
      raise: 0.2,
      wall: 0.3,
      roofHeight: 0.32,
      roof: 'limas',
      veranda: true,
      cladding: 'horizontal',
      roofing: 'tile',
      weathering: 0.4,
    },
    {
      x: -4.8,
      z: -40.0,
      facing: 0.9,
      width: 0.76,
      length: 0.98,
      ground: 'enclosed',
      raise: 0.3,
      wall: 0.27,
      roofHeight: 0.34,
      roof: 'long',
      veranda: false,
      cladding: 'vertical',
      roofing: 'sheet',
      weathering: 0.15,
    },
    {
      x: -7.1,
      z: -35.6,
      facing: 0.2,
      width: 0.62,
      length: 0.8,
      ground: 'posts',
      raise: 0.18,
      wall: 0.26,
      roofHeight: 0.32,
      roof: 'long',
      veranda: true,
      cladding: 'vertical',
      roofing: 'sheet',
      weathering: 0.9,
    },
    {
      x: -0.1,
      z: -39.4,
      facing: -0.2,
      width: 0.72,
      length: 0.9,
      ground: 'posts',
      raise: 0.22,
      wall: 0.28,
      roofHeight: 0.34,
      roof: 'limas',
      veranda: true,
      cladding: 'horizontal',
      roofing: 'tile',
      weathering: 0.6,
    },
  ] as readonly HouseSpec[],
  trees: [
    { x: -3.5, z: -36.8, radius: 0.36, height: 0.7 },
    { x: -5.6, z: -35.0, radius: 0.42, height: 0.8 },
    { x: -2.0, z: -37.1, radius: 0.3, height: 0.6 },
    { x: -6.0, z: -40.0, radius: 0.45, height: 0.85 },
    { x: -3.8, z: -39.4, radius: 0.32, height: 0.62 },
    { x: -7.6, z: -37.5, radius: 0.4, height: 0.75 },
    { x: -5.6, z: -33.6, radius: 0.34, height: 0.66 },
  ] as readonly TreeSpec[],
  /**
   * Towers: a first row at the village's edge, then taller rows further back. Seen from
   * the chapter's high viewpoint, the taller towers rise out of the frame.
   */
  towers: [
    {
      x: -9.2,
      z: -38.4,
      width: 1.4,
      depth: 0.6,
      height: 3.2,
      facing: 0.6,
      chamfer: false,
      setbacks: [],
      crown: 'flat',
      facade: 'banded',
      bay: 0.22,
    },
    {
      x: -10.8,
      z: -40.6,
      width: 0.95,
      depth: 0.9,
      height: 5.2,
      facing: 0.1,
      chamfer: true,
      setbacks: [[0.7, 0.82]],
      crown: 'step',
      facade: 'curtain',
      bay: 0.16,
    },
    {
      x: -8.6,
      z: -42.6,
      width: 0.75,
      depth: 0.75,
      height: 6.6,
      facing: -0.15,
      chamfer: true,
      setbacks: [
        [0.35, 0.86],
        [0.8, 0.72],
      ],
      crown: 'fin',
      facade: 'ribbed',
      bay: 0.14,
    },
    {
      x: -12.6,
      z: -38.6,
      width: 0.7,
      depth: 0.7,
      height: 4.2,
      facing: 0.4,
      chamfer: false,
      setbacks: [],
      crown: 'flat',
      facade: 'banded',
      bay: 0.2,
    },
    {
      x: -12.4,
      z: -43.4,
      width: 1.0,
      depth: 1.0,
      height: 7.6,
      facing: 0.05,
      chamfer: true,
      setbacks: [
        [0.6, 0.86],
        [0.86, 0.7],
      ],
      crown: 'step',
      facade: 'curtain',
      bay: 0.18,
    },
    {
      x: -14.6,
      z: -40.8,
      width: 1.3,
      depth: 0.8,
      height: 5.6,
      facing: 0.5,
      chamfer: false,
      setbacks: [[0.8, 0.82]],
      crown: 'slant',
      facade: 'banded',
      bay: 0.24,
    },
    {
      x: -10.2,
      z: -46.0,
      width: 1.1,
      depth: 1.0,
      height: 9.2,
      facing: 0.25,
      chamfer: false,
      setbacks: [
        [0.3, 0.84],
        [0.75, 0.74],
      ],
      crown: 'fin',
      facade: 'ribbed',
      bay: 0.17,
    },
    {
      x: -7.2,
      z: -46.8,
      width: 0.9,
      depth: 0.9,
      height: 7.0,
      facing: 0.1,
      chamfer: false,
      setbacks: [[0.75, 0.84]],
      crown: 'flat',
      facade: 'curtain',
      bay: 0.15,
    },
    {
      x: -17.0,
      z: -38.8,
      width: 0.9,
      depth: 0.9,
      height: 3.8,
      facing: 0.4,
      chamfer: true,
      setbacks: [],
      crown: 'flat',
      facade: 'banded',
      bay: 0.19,
    },
    {
      x: -13.8,
      z: -48.4,
      width: 1.05,
      depth: 1.05,
      height: 10.0,
      facing: 0.0,
      chamfer: true,
      setbacks: [
        [0.62, 0.86],
        [0.84, 0.72],
      ],
      crown: 'step',
      facade: 'curtain',
      bay: 0.2,
    },
    {
      x: -6.0,
      z: -43.6,
      width: 1.2,
      depth: 0.7,
      height: 4.6,
      facing: -0.4,
      chamfer: false,
      setbacks: [],
      crown: 'slant',
      facade: 'ribbed',
      bay: 0.18,
    },
  ] as readonly TowerSpec[],
  /** Restrained tones from the Kuala Lumpur palette (timber, roofs, glass) and the night. */
  tones: {
    timber: { base: 'kl-river', toward: 'kl-dome', amount: 0.25 } as ToneMix,
    posts: { base: 'kl-river', toward: 'kl-night', amount: 0.35 } as ToneMix,
    roof: { base: 'kl-brick', toward: 'kl-river', amount: 0.55 } as ToneMix,
    plaster: { base: 'kl-dome', toward: 'kl-river', amount: 0.45 } as ToneMix,
    ground: { base: 'kl-river', toward: 'kl-night', amount: 0.62 } as ToneMix,
    lane: { base: 'kl-river', toward: 'kl-night', amount: 0.3 } as ToneMix,
    night: { base: 'kl-night', toward: 'kl-night', amount: 0 } as ToneMix,
    trees: { base: 'pk-jade', toward: 'kl-night', amount: 0.45 } as ToneMix,
    towerFoot: { base: 'kl-night', toward: 'kl-glass', amount: 0.38 } as ToneMix,
    towerTop: { base: 'kl-glass', toward: 'kl-dome', amount: 0.15 } as ToneMix,
    crown: { base: 'kl-glass', toward: 'kl-dome', amount: 0.35 } as ToneMix,
    /** Corrugated metal roofing: the glass blue muted towards the earth tone. */
    sheet: { base: 'kl-glass', toward: 'kl-river', amount: 0.72 } as ToneMix,
    /** Window and door openings: dark, recessed. */
    opening: { base: 'kl-night', toward: 'kl-river', amount: 0.3 } as ToneMix,
    /** Tower structure (floor slabs, fins, frames, ledges) and post footings. */
    concrete: { base: 'kl-dome', toward: 'kl-night', amount: 0.5 } as ToneMix,
    /** Weathered timber turns towards this grey-brown. */
    weathered: { base: 'kl-river', toward: 'kl-night', amount: 0.25 } as ToneMix,
  },
  /**
   * Procedural surface detail (Step 5.2), in world units: drawn in the colour pass from
   * each face's own coordinates, with no textures or extra draw calls. See
   * scenes/kuala-lumpur/cityMaterial.ts.
   */
  surface: {
    /** Spacing of horizontal weatherboards, and of vertical boards. */
    boardHorizontal: 0.032,
    boardVertical: 0.045,
    /** House windows: spacing along a wall, half-width, and band (share of wall height). */
    windowSpacing: 0.24,
    windowHalf: 0.036,
    windowBand: [0.3, 0.78] as const,
    /** Modernised (plastered) ground floors: fewer, wider windows. */
    plasterWindowSpacing: 0.34,
    plasterWindowHalf: 0.065,
    plasterWindowBand: [0.36, 0.74] as const,
    /** Door half-width and height (share of wall height), on the front wall. */
    doorHalf: 0.048,
    doorTop: 0.86,
    /** Roof tile courses, and corrugation pitch of metal sheet. */
    tileCourse: 0.034,
    corrugation: 0.04,
    /** Veranda baluster spacing. */
    baluster: 0.032,
    /** Tower floor-to-floor height. */
    floor: 0.36,
  },
  /**
   * Cinematic light and depth (Step 5.3), a grade on the city's own lit colour in its
   * colour pass: no extra lights, passes or shadow maps, so the thread keeps the shared
   * scene lights. A low, warm late-afternoon key from the +x side (towards the camera's
   * right) warms the house faces turned to it, while faces turned away keep a cool,
   * subdued shade. The towers take a cooler version of the same light, so the warm
   * village stands inside a cooler city. Distance eases colour into a haze drawn from the
   * night background lifted towards tower glass, ahead of the far alpha fade (`depth`).
   */
  lighting: {
    /** Direction towards the key light, world space (normalised in the shader). */
    key: [0.85, 0.42, -0.32] as const,
    /** Village: warm key tint (from kl-tungsten) and cool shade (from kl-glass), with gains. */
    villageWarm: 0.3,
    villageCool: 0.32,
    villageKeyGain: 1.14,
    villageShadeGain: 0.8,
    /** Towers: a cooler key (kl-glass) and a deeper cool shade. */
    towerKey: 0.18,
    towerShade: 0.45,
    towerKeyGain: 1.04,
    towerShadeGain: 0.72,
    /** Height over which the village darkens towards the ground (standard and high). */
    contactHeight: 0.24,
    contactShade: 0.78,
    /** Slight tonal difference from tower to tower (standard and high). */
    towerSpread: 0.1,
    /** The haze colour, and the distance over which it builds up to its full strength. */
    haze: { base: 'kl-night', toward: 'kl-glass', amount: 0.3 } as ToneMix,
    hazeRange: [10, 24] as const,
    hazeAmount: 0.5,
  },
  /**
   * The city rises after the palette changes to Kuala Lumpur's (the top of section 3;
   * cameraPath.ts, HANDOVER) and dissolves over camera progress 3.75 to 4.2, as the camera
   * rises towards the epilogue (held at 4.5).
   */
  visible: { in: { boundary: 3 }, out: [3.75, 4.2] },
} as const satisfies { visible: SceneWindow } & Record<string, unknown>;
