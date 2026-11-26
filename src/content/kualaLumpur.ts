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
 * - Towers: generic high-rise forms in five families (Phase 8C.3B: a principal pair,
 *   stepped, tapered, glass and residential towers), with mid-rise buildings on the far
 *   riverbank and simplified distant masses. None reproduces a real building
 *   (PROJECT_PLAN.md §3.4 IP note): the pair has no star plan, skybridge or pinnacle rings.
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

/**
 * A house's architectural family (Phase 8C.3C, the five archetypes of the Phase 8C.3A
 * exploration). Related houses of one vernacular, not five styles; none reproduces a
 * particular house:
 * - `panjang` (H1): the long-gable timber house on posts, with vented gable panels, a
 *   front veranda (serambi) under its own lower roof, an external stair and, on some, a
 *   kitchen wing;
 * - `modest` (H2): a smaller gable house on lower posts, plainer, entered from a small
 *   landing and stair on its long side;
 * - `limas` (H3): a raised timber house under a hipped roof, with a hipped serambi;
 * - `transitional` (H4): a plastered masonry ground floor under a timber upper floor, a
 *   hipped roof with small vented gables at its ridge, and an external side stair (the
 *   modernisation described by Ju et al. 2012; no particular history is implied);
 * - `bungalow` (H5): a single-storey plastered house on a low plinth under a hipped tile
 *   roof, with a porch on two columns.
 */
export type HouseArchetype = 'panjang' | 'modest' | 'limas' | 'transitional' | 'bungalow';

/** A traditional house. Lengths are world units; `facing` turns it about the vertical. */
export interface HouseSpec {
  x: number;
  z: number;
  /** Rotation about y, radians (0: ridge along z). */
  facing: number;
  /** Across the ridge, and along it. */
  width: number;
  length: number;
  /** Its architectural family (Phase 8C.3C). */
  archetype: HouseArchetype;
  /** The ground floor: open, on posts, or enclosed (a modernised house). */
  ground: 'posts' | 'enclosed';
  /**
   * Height of the floor above the ground (posts), or of the enclosed ground floor; for a
   * bungalow, which has one storey, the height of its plinth.
   */
  raise: number;
  /**
   * Height of the walls of the main floor, and the rise of the roof's ridge above their
   * top (since Phase 8C.3C the roof's planes pass through the top of the walls, so its
   * pitch is `roofHeight` over the half-width, and its eaves overhang below that line).
   */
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
  /**
   * Deterministic variation within the family (Phase 8C.3C): the entrance (the front
   * gable end, or the long wall to the house's left (-u) or right (+u)); the veranda's
   * depth; a kitchen wing behind (under its own gable roof) or beside (under a lean-to);
   * and the wall and roof tints (0 to 2: timber or wash, and tile or sheet, see `tones`).
   */
  entrance: 'front' | 'left' | 'right';
  verandaDepth?: number;
  /** The veranda stair's offset across it: a share of its half-width, towards +u. */
  stairOffset?: number;
  kitchen?: 'rear' | 'left' | 'right';
  wallTint: 0 | 1 | 2;
  roofTint: 0 | 1 | 2;
}

/**
 * A tower's architectural family (Phase 8C.3B). Each is a different way of building a
 * high-rise, not a different height or colour, and none reproduces a real building:
 * - `pair`: one of the skyline's principal pair, a faceted round plan that steps in
 *   through tiers and tapers to a slender crown and mast (`variant` 0 or 1 gives each
 *   tower of the pair its own setback rhythm and crown);
 * - `stepped`: a chamfered tower stepping in at its setbacks, crowned by a glazed lantern
 *   between corner fins;
 * - `tapered`: a chamfered shaft narrowing as it rises, crowned by an open concrete
 *   frame (`variant` 0) or a sloping cap (`variant` 1);
 * - `glass`: a slender glass office tower, recessed at the middle of its long faces,
 *   with a sheared top and a blade fin;
 * - `residential`: a broad slab with balconies on its long faces and plant on its roof.
 */
export type TowerFamily = 'pair' | 'stepped' | 'tapered' | 'glass' | 'residential';

/** A modern tower: base centre on the ground, plan size, height and family. */
export interface TowerSpec {
  x: number;
  z: number;
  width: number;
  depth: number;
  /** Height of the main shaft; crowns and masts rise above it (see `skyline.maxHeight`). */
  height: number;
  /** Rotation about y, radians. */
  facing: number;
  family: TowerFamily;
  /** A second form within the family (see `TowerFamily`). */
  variant?: 0 | 1;
  /** Setbacks: [share of the height where it steps in, plan scale above it]. */
  setbacks: readonly (readonly [number, number])[];
  /**
   * Façade: a glass curtain wall with thin floor lines, horizontal concrete bands between
   * glazed floors, or vertical concrete fins between narrow glazed bays.
   */
  facade: 'curtain' | 'banded' | 'ribbed';
  /** Width of one glazed bay, world units (smaller is a denser façade). */
  bay: number;
}

/**
 * A plain city block (Phase 8C.3B): a mid-rise building on the far riverbank, or one of
 * the simplified distant masses. `setback` steps its top storeys in: [share of the
 * height, plan scale above it].
 */
export interface BlockSpec {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  facing: number;
  setback?: readonly [number, number];
  facade: 'curtain' | 'banded' | 'ribbed';
  bay: number;
}

/** A coconut palm: foot on the ground, height of its crown, and the lean of its trunk. */
export interface PalmSpec {
  x: number;
  z: number;
  height: number;
  lean: readonly [number, number];
}

/**
 * A village tree: centre, radius and height of the canopy (Phase 8C.3C: a trunk under
 * several canopy lobes). `form`: a rounded fruit tree, or a broad spreading shade tree.
 */
export interface TreeSpec {
  x: number;
  z: number;
  radius: number;
  height: number;
  form: 'rounded' | 'spreading';
}

/** A banana clump (Phase 8C.3C): a few broad leaves on short stems, by the houses. */
export interface BananaSpec {
  x: number;
  z: number;
  height: number;
}

export const KL_CITY = {
  /** Ground level, below the thread (which runs at y ≈ -1.25 at the knot). */
  groundY: -1.95,
  /**
   * Settled opacity. Solid since Phase 8C.1 (Natural Light & Air; until then a soft
   * silhouette that dissolved into the chapter colour): the environment stands in its own
   * sky. Its near dissolve, far fade and the chapter handover still fade it.
   */
  opacity: 1,
  /** Its own distance window from the camera: near dissolve, and the far horizon. */
  depth: { near: [0.6, 2.4], far: [26, 40] },
  /** The village ground: an irregular patch that fades into the night at its edges. */
  village: {
    centre: [-5.15, -37.25] as const,
    radius: [3.6, 3.9] as const,
    /** Lanes through the village, as polylines of [x, z]. */
    lanes: [
      [
        [-2.35, -34.85],
        [-4.15, -36.05],
        [-5.95, -36.85],
        [-8.35, -37.05],
      ],
      [
        [-4.55, -33.45],
        [-4.75, -36.25],
        [-4.35, -39.05],
        [-4.95, -40.85],
      ],
    ] as const,
    laneWidth: 0.22,
  },
  /**
   * The city's ground (Phase 6I.3): a broad, dark paved patch under the towers that fades
   * at its edges, so the towers stand on ground rather than float, meeting the river.
   */
  cityGround: { centre: [-7.6, -46.4] as const, radius: [10.5, 6.8] as const },
  /**
   * A river between the kampung and the city (Phase 6I.3): the two worlds meet across
   * water. Its course as a polyline of [x, z], the water's width, and grassy banks that
   * blend it into both grounds; it fades out at both ends, and low concrete embankments
   * line its channel (standard and high).
   */
  river: {
    path: [
      [2.8, -40.9],
      [-0.8, -41.5],
      [-4.0, -41.3],
      [-7.4, -40.8],
      [-11.0, -40.2],
      [-14.6, -40.0],
    ] as const,
    width: 0.62,
    bank: 0.5,
  },
  /**
   * Coconut palms among the houses (Phase 6I.3): a few only, taller than the roofs, so
   * the kampung's own verticals answer the towers'.
   */
  palms: [
    { x: -3.95, z: -35.75, height: 1.55, lean: [0.12, -0.05] },
    { x: -6.35, z: -36.65, height: 1.35, lean: [-0.1, 0.04] },
    // At (-2.35, -38.25) leaning [0.15, 0.08] before Phase 8C.3C: moved and turned a
    // little away from the gold thread's path.
    { x: -2.43, z: -38.25, height: 1.7, lean: [0.08, 0.1] },
    { x: -7.55, z: -39.05, height: 1.45, lean: [-0.08, -0.1] },
    // At x -1.05 before Phase 8C.3C: its fuller, drooping crown is kept clear of the thread.
    { x: -0.92, z: -37.55, height: 1.4, lean: [0.1, -0.06] },
    // Phase 8C.3C: one more, at the kampung's west edge.
    { x: -8.9, z: -36.2, height: 1.5, lean: [-0.09, 0.05] },
  ] as readonly PalmSpec[],
  /** Banana clumps beside the houses (Phase 8C.3C). */
  bananas: [
    { x: -6.1, z: -37.4, height: 0.5 },
    { x: -3.0, z: -38.65, height: 0.46 },
    { x: -7.45, z: -36.45, height: 0.52 },
    { x: -5.0, z: -38.6, height: 0.44 },
  ] as readonly BananaSpec[],
  /**
   * House refinements (Phase 6I.3, Phase 8C.3C): eaves overhang the walls this far, and a
   * gable roof overhangs its gable ends by `gableEaves`.
   */
  eaves: 0.14,
  gableEaves: 0.19,
  /**
   * Tower opacity at the foot (rising to 1 over the lowest floors). Higher since Phase
   * 6I.3, with a podium on every tier, so the towers are grounded.
   */
  towerFootAlpha: 0.55,
  /**
   * Houses, near to far (positions and orientations unchanged since Phase 5). Phase 8C.3C
   * assigns the five archetypes by hand, following the 8C.3A study: H1 (panjang) to the
   * nearest house and to #4, H2 (modest) to #2 and #7, H3 (limas) to #5 and #8, H4
   * (transitional) to #3, the enclosed house, and H5 (bungalow) to #6.
   */
  houses: [
    {
      x: -3.45,
      z: -35.15,
      facing: 0.5,
      archetype: 'panjang',
      width: 0.72,
      length: 1.04,
      ground: 'posts',
      raise: 0.3,
      wall: 0.3,
      roofHeight: 0.37,
      roof: 'long',
      veranda: true,
      verandaDepth: 0.3,
      entrance: 'front',
      kitchen: 'rear',
      cladding: 'horizontal',
      roofing: 'tile',
      weathering: 0.7,
      wallTint: 0,
      roofTint: 0,
    },
    {
      x: -4.85,
      z: -34.25,
      facing: -0.35,
      archetype: 'modest',
      width: 0.6,
      length: 0.78,
      ground: 'posts',
      raise: 0.24,
      wall: 0.26,
      roofHeight: 0.25,
      roof: 'long',
      veranda: false,
      entrance: 'right',
      cladding: 'vertical',
      roofing: 'sheet',
      weathering: 0.5,
      wallTint: 1,
      roofTint: 1,
    },
    {
      x: -5.65,
      z: -36.05,
      facing: 1.25,
      archetype: 'transitional',
      width: 0.78,
      length: 1.0,
      ground: 'enclosed',
      raise: 0.34,
      wall: 0.28,
      roofHeight: 0.33,
      roof: 'limas',
      veranda: false,
      entrance: 'left',
      cladding: 'horizontal',
      roofing: 'sheet',
      weathering: 0.2,
      wallTint: 0,
      roofTint: 2,
    },
    {
      x: -3.65,
      z: -37.85,
      facing: 0.1,
      archetype: 'panjang',
      width: 0.68,
      length: 1.0,
      ground: 'posts',
      raise: 0.3,
      wall: 0.28,
      roofHeight: 0.35,
      roof: 'long',
      veranda: true,
      verandaDepth: 0.26,
      entrance: 'front',
      kitchen: 'left',
      cladding: 'vertical',
      roofing: 'tile',
      weathering: 0.8,
      wallTint: 2,
      roofTint: 1,
    },
    {
      x: -6.95,
      z: -37.85,
      facing: -0.6,
      archetype: 'limas',
      width: 0.76,
      length: 1.02,
      ground: 'posts',
      raise: 0.28,
      wall: 0.3,
      roofHeight: 0.34,
      roof: 'limas',
      veranda: true,
      verandaDepth: 0.3,
      entrance: 'front',
      cladding: 'horizontal',
      roofing: 'tile',
      weathering: 0.4,
      wallTint: 1,
      roofTint: 2,
    },
    {
      x: -5.55,
      z: -39.65,
      facing: 0.9,
      archetype: 'bungalow',
      width: 0.8,
      length: 0.98,
      ground: 'enclosed',
      raise: 0.07,
      wall: 0.36,
      roofHeight: 0.26,
      roof: 'limas',
      veranda: true,
      verandaDepth: 0.24,
      entrance: 'front',
      cladding: 'vertical',
      roofing: 'tile',
      weathering: 0.15,
      wallTint: 1,
      roofTint: 0,
    },
    {
      x: -7.85,
      z: -35.25,
      facing: 0.2,
      archetype: 'modest',
      width: 0.58,
      length: 0.76,
      ground: 'posts',
      raise: 0.22,
      wall: 0.25,
      roofHeight: 0.24,
      roof: 'long',
      veranda: false,
      entrance: 'right',
      cladding: 'vertical',
      roofing: 'sheet',
      weathering: 0.9,
      wallTint: 2,
      roofTint: 0,
    },
    // House #8, nearest the gold thread: at x -0.85 before Phase 8C.3C, moved 0.2 away
    // from the thread's path; its stair keeps to the side away from it (`stairOffset`).
    {
      x: -0.65,
      z: -39.05,
      facing: -0.2,
      archetype: 'limas',
      width: 0.7,
      length: 0.92,
      ground: 'posts',
      raise: 0.28,
      wall: 0.28,
      roofHeight: 0.32,
      roof: 'limas',
      veranda: true,
      verandaDepth: 0.26,
      stairOffset: 0.5,
      entrance: 'front',
      cladding: 'horizontal',
      roofing: 'tile',
      weathering: 0.6,
      wallTint: 0,
      roofTint: 1,
    },
  ] as readonly HouseSpec[],
  /** Village trees (Phase 8C.3C: three more along the near riverbank, behind the houses). */
  trees: [
    { x: -4.25, z: -36.45, radius: 0.36, height: 0.7, form: 'rounded' },
    { x: -6.35, z: -34.65, radius: 0.42, height: 0.8, form: 'spreading' },
    { x: -2.75, z: -36.75, radius: 0.3, height: 0.6, form: 'rounded' },
    { x: -6.75, z: -39.65, radius: 0.45, height: 0.85, form: 'spreading' },
    { x: -4.55, z: -39.05, radius: 0.32, height: 0.62, form: 'rounded' },
    { x: -8.35, z: -37.15, radius: 0.4, height: 0.75, form: 'rounded' },
    { x: -6.35, z: -33.25, radius: 0.34, height: 0.66, form: 'rounded' },
    { x: -9.4, z: -40.0, radius: 0.46, height: 0.9, form: 'spreading' },
    { x: -3.75, z: -40.65, radius: 0.38, height: 0.78, form: 'rounded' },
    { x: -7.9, z: -40.55, radius: 0.42, height: 0.84, form: 'spreading' },
  ] as readonly TreeSpec[],
  /**
   * Towers (Phase 6I.3, rebuilt in Phase 8C.3B): a composed skyline set along the
   * sightline behind the village, with residential slabs at its river edge rising to the
   * principal pair at its centre, and layered flanks. Families are assigned by hand, not
   * at random. Every crown and mast stays below `skyline.maxHeight`, so the crowns stay in
   * the frame on short landscape screens. None reproduces a real building.
   */
  towers: [
    // The principal pair: two coordinated towers, each with its own setbacks and crown.
    {
      x: -7.85,
      z: -45.55,
      width: 0.86,
      depth: 0.86,
      height: 5.2,
      facing: 0.4,
      family: 'pair',
      setbacks: [],
      facade: 'ribbed',
      bay: 0.12,
    },
    {
      x: -9.15,
      z: -44.75,
      width: 0.86,
      depth: 0.86,
      height: 5.0,
      facing: 0.4,
      family: 'pair',
      variant: 1,
      setbacks: [],
      facade: 'ribbed',
      bay: 0.12,
    },
    // Residential slabs at the city's edge, nearest the river and the kampung.
    {
      x: -6.2,
      z: -43,
      width: 1.7,
      depth: 0.7,
      height: 3.5,
      facing: 0.62,
      family: 'residential',
      setbacks: [],
      facade: 'banded',
      bay: 0.24,
    },
    // Slender glass offices.
    {
      x: -4.2,
      z: -46.4,
      width: 1.0,
      depth: 0.85,
      height: 4.9,
      facing: 0.3,
      family: 'glass',
      setbacks: [],
      facade: 'curtain',
      bay: 0.16,
    },
    {
      x: -11.6,
      z: -43.6,
      width: 0.85,
      depth: 0.85,
      height: 4.6,
      facing: 0.45,
      family: 'glass',
      setbacks: [],
      facade: 'curtain',
      bay: 0.15,
    },
    {
      x: -9.6,
      z: -41.7,
      width: 1.2,
      depth: 0.7,
      height: 3.4,
      facing: 0.7,
      family: 'residential',
      setbacks: [],
      facade: 'banded',
      bay: 0.22,
    },
    // At (-1.8, -43.4) before Phase 8C.3B; moved clear of the gold thread's path.
    {
      x: -2.2,
      z: -44.0,
      width: 0.9,
      depth: 0.9,
      height: 3.6,
      facing: 0.2,
      family: 'residential',
      setbacks: [],
      facade: 'banded',
      bay: 0.2,
    },
    // Stepped and tapered towers in the second rank and on the flanks.
    {
      x: -13.8,
      z: -47.6,
      width: 1.1,
      depth: 1.1,
      height: 5.15,
      facing: 0.45,
      family: 'stepped',
      setbacks: [
        [0.55, 0.84],
        [0.8, 0.66],
      ],
      facade: 'curtain',
      bay: 0.19,
    },
    {
      x: -1.2,
      z: -48.6,
      width: 1.3,
      depth: 0.8,
      height: 4.4,
      facing: 0.15,
      family: 'tapered',
      setbacks: [],
      facade: 'banded',
      bay: 0.23,
    },
    {
      x: -15.6,
      z: -42.8,
      width: 0.9,
      depth: 0.9,
      height: 3.8,
      facing: 0.45,
      family: 'tapered',
      variant: 1,
      setbacks: [],
      facade: 'curtain',
      bay: 0.18,
    },
    {
      x: -10.8,
      z: -50.4,
      width: 1.0,
      depth: 1.0,
      height: 4.8,
      facing: 0.45,
      family: 'tapered',
      setbacks: [],
      facade: 'ribbed',
      bay: 0.16,
    },
    {
      x: 1.6,
      z: -46.2,
      width: 0.85,
      depth: 0.85,
      height: 3.5,
      facing: 0.45,
      family: 'stepped',
      setbacks: [[0.7, 0.8]],
      facade: 'curtain',
      bay: 0.17,
    },
    {
      x: -6.4,
      z: -51.6,
      width: 1.2,
      depth: 0.9,
      height: 4.2,
      facing: 0.45,
      family: 'tapered',
      variant: 1,
      setbacks: [],
      facade: 'banded',
      bay: 0.22,
    },
  ] as readonly TowerSpec[],
  /**
   * Mid-rise buildings on the far riverbank (Phase 8C.3B): the city's lower fringe, which
   * steps up from the river to the towers, so they no longer stand on an empty floor.
   * Kept clear of the towers, the river and the gold thread's path.
   */
  midrise: [
    {
      x: 1.2,
      z: -43.4,
      width: 0.75,
      depth: 0.55,
      height: 0.9,
      facing: 0.25,
      facade: 'banded',
      bay: 0.2,
    },
    {
      x: -3.5,
      z: -42.75,
      width: 0.8,
      depth: 0.55,
      height: 1.05,
      facing: 0.1,
      setback: [0.75, 0.82],
      facade: 'banded',
      bay: 0.22,
    },
    {
      x: -4.65,
      z: -42.6,
      width: 0.65,
      depth: 0.5,
      height: 0.7,
      facing: 0.1,
      facade: 'curtain',
      bay: 0.18,
    },
    {
      x: -7.9,
      z: -42.5,
      width: 0.85,
      depth: 0.5,
      height: 1.2,
      facing: 0.2,
      setback: [0.7, 0.8],
      facade: 'banded',
      bay: 0.24,
    },
    {
      x: -11.0,
      z: -42.25,
      width: 0.8,
      depth: 0.55,
      height: 0.85,
      facing: 0.3,
      facade: 'curtain',
      bay: 0.2,
    },
    {
      x: -13.35,
      z: -41.95,
      width: 1.0,
      depth: 0.5,
      height: 1.3,
      facing: 0.35,
      setback: [0.78, 0.84],
      facade: 'banded',
      bay: 0.22,
    },
  ] as readonly BlockSpec[],
  /**
   * Distant masses (Phase 8C.3B): simplified buildings behind the skyline, within the
   * city's far fade and haze, for depth. They are not a fix for the horizon band.
   */
  distant: [
    {
      x: -3.2,
      z: -55.2,
      width: 1.2,
      depth: 0.9,
      height: 3.1,
      facing: 0.4,
      facade: 'curtain',
      bay: 0.24,
    },
    {
      x: -8.6,
      z: -56.4,
      width: 1.0,
      depth: 1.0,
      height: 3.9,
      facing: 0.45,
      setback: [0.72, 0.8],
      facade: 'ribbed',
      bay: 0.22,
    },
    {
      x: -12.6,
      z: -54.6,
      width: 1.4,
      depth: 0.9,
      height: 2.6,
      facing: 0.35,
      facade: 'banded',
      bay: 0.26,
    },
    {
      x: -16.4,
      z: -53.4,
      width: 1.0,
      depth: 0.9,
      height: 3.4,
      facing: 0.5,
      setback: [0.8, 0.78],
      facade: 'curtain',
      bay: 0.22,
    },
    {
      x: -1.0,
      z: -57.4,
      width: 1.1,
      depth: 0.9,
      height: 2.7,
      facing: 0.3,
      facade: 'banded',
      bay: 0.26,
    },
    {
      x: 4.6,
      z: -54.2,
      width: 1.3,
      depth: 0.9,
      height: 2.2,
      facing: 0.4,
      facade: 'curtain',
      bay: 0.26,
    },
    {
      x: -6.0,
      z: -58.6,
      width: 1.5,
      depth: 1.0,
      height: 3.3,
      facing: 0.45,
      facade: 'banded',
      bay: 0.28,
    },
    {
      x: -19.5,
      z: -51.8,
      width: 1.2,
      depth: 0.9,
      height: 2.4,
      facing: 0.5,
      setback: [0.7, 0.82],
      facade: 'curtain',
      bay: 0.24,
    },
  ] as readonly BlockSpec[],
  /**
   * The skyline's height limit (Phase 8C.3B): the top of the tallest crown before Phase
   * 8C.3B (a 5.8 shaft and its 0.58 stepped crown, above the ground). No tower, crown or
   * mast is taller, because the raised view (C) on short landscape screens has little
   * room above the skyline.
   */
  skyline: { maxHeight: 6.38 },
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
    towerFoot: { base: 'kl-night', toward: 'kl-glass', amount: 0.55 } as ToneMix,
    towerTop: { base: 'kl-glass', toward: 'kl-dome', amount: 0.32 } as ToneMix,
    crown: { base: 'kl-glass', toward: 'kl-dome', amount: 0.55 } as ToneMix,
    /** The city's paved ground under the towers. */
    pavement: { base: 'kl-night', toward: 'kl-glass', amount: 0.22 } as ToneMix,
    /** River water (darker at its edges, lighter where it reflects the sky), and banks. */
    water: { base: 'kl-night', toward: 'kl-glass', amount: 0.42 } as ToneMix,
    waterLight: { base: 'kl-glass', toward: 'kl-dome', amount: 0.25 } as ToneMix,
    bank: { base: 'pk-jade', toward: 'kl-night', amount: 0.62 } as ToneMix,
    /** Palm trunks and fronds. */
    palmTrunk: { base: 'kl-river', toward: 'kl-night', amount: 0.45 } as ToneMix,
    palmFrond: { base: 'pk-jade', toward: 'kl-night', amount: 0.3 } as ToneMix,
    /** Corrugated metal roofing: the glass blue muted towards the earth tone. */
    sheet: { base: 'kl-glass', toward: 'kl-river', amount: 0.72 } as ToneMix,
    /** Window and door openings: dark, recessed. */
    opening: { base: 'kl-night', toward: 'kl-river', amount: 0.3 } as ToneMix,
    /** Tower structure (floor slabs, fins, frames, ledges) and post footings. */
    concrete: { base: 'kl-dome', toward: 'kl-night', amount: 0.5 } as ToneMix,
    /** Weathered timber turns towards this grey-brown. */
    weathered: { base: 'kl-river', toward: 'kl-night', amount: 0.25 } as ToneMix,
    /**
     * Phase 8C.3C, local variation from the existing palette (no new tokens): two more
     * timber tints, two plaster washes, aged tile and two sheet tints, footings, and the
     * vegetation's lighter and deeper foliage, dry fronds and banana leaves.
     */
    timberDark: { base: 'kl-river', toward: 'kl-night', amount: 0.12 } as ToneMix,
    timberWarm: { base: 'kl-river', toward: 'kl-brick', amount: 0.16 } as ToneMix,
    washOchre: { base: 'kl-dome', toward: 'kl-tungsten', amount: 0.28 } as ToneMix,
    washSage: { base: 'kl-dome', toward: 'pk-jade', amount: 0.28 } as ToneMix,
    roofAged: { base: 'kl-brick', toward: 'kl-river', amount: 0.72 } as ToneMix,
    sheetRust: { base: 'kl-river', toward: 'kl-glass', amount: 0.4 } as ToneMix,
    sheetGrey: { base: 'kl-glass', toward: 'kl-river', amount: 0.6 } as ToneMix,
    footing: { base: 'kl-dome', toward: 'kl-river', amount: 0.55 } as ToneMix,
    foliageLight: { base: 'env-canopy', toward: 'kl-night', amount: 0.32 } as ToneMix,
    foliageDeep: { base: 'pk-jade', toward: 'kl-night', amount: 0.58 } as ToneMix,
    frondDry: { base: 'kl-river', toward: 'pk-jade', amount: 0.45 } as ToneMix,
    banana: { base: 'env-meadow', toward: 'kl-night', amount: 0.38 } as ToneMix,
    /** Phase 8C.3D: painted window and door frames on timber walls. */
    trim: { base: 'kl-dome', toward: 'kl-river', amount: 0.4 } as ToneMix,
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
    /**
     * Tower floor-to-floor height: finer since Phase 8C.3B (0.36 before), so the towers
     * read at their intended scale against the kampung.
     */
    floor: 0.2,
    /**
     * Lit windows (Phase 6I.3), a restrained scatter, never whole floors: the share of
     * tower panes that are lit, and the share of house windows with a warm light.
     */
    litPanes: 0.11,
    litHouseWindows: 0.45,
    /**
     * Materials (Phase 8C.3D): how far window frames move towards the painted trim tone;
     * the share of its saturation clay tile keeps; how strongly metal sheet catches the
     * sky, relative to glass; and the glass tone between a tower's slabs and fins.
     */
    trim: 0.45,
    tileSaturation: 0.68,
    /**
     * Plain surfaces higher than this above the ground are leaves and fronds, which take
     * their own light (Phase 8C.3D); the ground, lanes, banks and river lie below it.
     */
    foliageAbove: 0.06,
    sheetSheen: 0.6,
    glassTone: 0.86,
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
    villageWarm: 0.22,
    villageCool: 0.32,
    villageKeyGain: 1.06,
    villageShadeGain: 1.4,
    /** Towers: a cooler key (kl-glass) and a deeper cool shade. */
    towerKey: 0.18,
    towerShade: 0.4,
    towerKeyGain: 1.1,
    towerShadeGain: 0.8,
    /**
     * Foliage (Phase 8C.3D): a key with little of the tungsten warmth, so leaves stay
     * green rather than olive, over a shade tinted towards jade.
     */
    foliageWarm: 0.1,
    foliageCool: 0.25,
    /** Phase 8C.3D: plaster's shade is lifted this far towards its key's neutral. */
    plasterLift: 0.15,
    /** Height over which the village darkens towards the ground (standard and high). */
    contactHeight: 0.24,
    contactShade: 0.82,
    /** Slight tonal difference from tower to tower (standard and high). */
    towerSpread: 0.1,
    /**
     * The distance over which haze builds up to its full strength. Since Phase 8C.3D its
     * colour is the sky behind each surface (scenes/stageMaterials.ts), and it carries the chapter's
     * distance fog too (KL_ATMOSPHERE.grade.fogAmount is 0).
     */
    hazeRange: [10, 26] as const,
    hazeAmount: 0.68,
    /**
     * Glass and sheet catch the sky (Phase 8C.3D): a small share face on, rising towards
     * grazing angles.
     */
    reflectBase: 0.05,
    reflectGrazing: 0.28,
    /** The river highlight's strength (0.48 before Phase 8C.3D). */
    riverGlint: 0.34,
    /** Lit windows' warm glow (kl-tungsten) on towers and houses, thinned by haze. */
    litTower: 0.32,
    litHouse: 0.42,
  },
  /**
   * Nightfall (Phase 7C, environmentalMotion.ts): from the arrival (dusk, the approved
   * frame) to the skyline reveal (night), a further share of tower panes lights up, one
   * by one at fixed points, never whole floors; the daylit surfaces dim to `dim`; and the
   * house windows' warm light grows by `houseGlow`.
   */
  nightfall: { panes: 0.12, dim: 0.64, cool: 0.25, houseGlow: 1.6 },
  /**
   * The city rises after the palette changes to Kuala Lumpur's (the top of section 3;
   * cameraPath.ts, HANDOVER) and dissolves over camera progress 3.75 to 4.2, as the camera
   * rises towards the epilogue (held at 4.5).
   */
  visible: { in: { boundary: 3 }, out: [3.75, 4.2] },
} as const satisfies { visible: SceneWindow } & Record<string, unknown>;
