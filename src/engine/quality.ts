/**
 * Rendering quality tiers (PROJECT_PLAN.md §1.2, §5).
 *
 * A tier is chosen once per visit, before the 3D chunk loads, from coarse device hints the
 * browser already exposes. Nothing is stored, logged or sent anywhere. The choice is
 * deliberately conservative and simple: there is no GPU benchmark and no live adjustment
 * yet. Viewport size is not used, and a phone is not assumed to be slow.
 *
 * The tier only changes rendering cost (pixel density and geometry detail). Every tier
 * renders the same journey: the woven thread, the three knots, the hero → Penang
 * arcade, the Penang street, the Perak valley and the Kuala Lumpur village and skyline,
 * along the same camera path. Reduced motion is
 * independent of the tier.
 *
 * Development / testing override: add `?quality=low|standard|high` to the URL. It's read
 * only, never written, and has no UI.
 */

export const QUALITY_TIERS = ['low', 'standard', 'high'] as const;
export type QualityTier = (typeof QUALITY_TIERS)[number];

/** Tier used when the device gives no useful hints (documented safe default). */
export const DEFAULT_TIER: QualityTier = 'standard';

export interface QualitySettings {
  /** Upper bound for the canvas device-pixel ratio (the lower bound is always 1). */
  dprCap: number;
  /**
   * Cinematic lighting (Phase 6I.1): every tier gets the same chapter light rig, grade,
   * fog, mist and backdrop; the faint rim on silhouettes is standard and high only.
   * A compile-time define, so tiers differ only in shader work, never in passes.
   */
  cinematicRim: boolean;
  /**
   * Environmental motion (Phase 6I.4, scenes/environmentalMotion.ts): Penang's light
   * passage, Perak's mist opening and Kuala Lumpur's awakening and river highlight.
   * Standard and high only; the low tier keeps the static scenes. Uniform-guarded shader
   * work only, never passes or geometry.
   */
  environmentalMotion: boolean;
  /**
   * Chapter preparation (Phase 7A, scenes/chapterPreparation.ts): compile each chapter's
   * shader programs in idle time before its first visible frame. Standard and high only;
   * the low tier keeps compiling on arrival, exactly as before.
   */
  prepareChapters: boolean;
  /**
   * Travelling camera (Phase 7A foundation for the Extended Thread Route,
   * engine/cameraJourney.ts): whether a chapter's extra camera stations are flown
   * through. The low tier holds each chapter's primary viewpoint instead. With today's
   * compatibility journey (one station per chapter) both give the same camera.
   */
  cameraTravel: boolean;
  /** Woven thread: tube segments per curve sample, and sides around each ply. */
  thread: { segmentsPerSample: number; radialSegments: number };
  /** Chapter knots (torus knot): segments along and around the tube. */
  knot: { tubularSegments: number; radialSegments: number };
  /** Hero → Penang arcade: segments along and around each arch tube. */
  arch: { tubularSegments: number; radialSegments: number };
  /**
   * Penang street. Every tier keeps every building and the procedural surface materials
   * (plaster, timber, terracotta). Lower tiers drop small secondary geometry:
   * - shutterLeaves: two-leaf shutters, or one panel per window.
   * - facadeDetail: window surrounds and sills, string courses, cornices, pilasters,
   *   pillar caps, eave fascias and the moulding returns on exposed party walls.
   * - streetDetail: ground-floor windows, door surrounds, the five-foot way's floor and
   *   kerb, and roof ridge caps.
   */
  penang: { shutterLeaves: 1 | 2; facadeDetail: boolean; streetDetail: boolean };
  /**
   * Perak valley. Every tier keeps every range, limestone massif and the river; lower
   * tiers sample the same forms more coarsely:
   * - ridgeSegmentsPerUnit / ridgeRows: samples along each ridge crest (and the river)
   *   per world unit, and across each ridge from foot to foot.
   * - massifSides / massifRings: facets around each limestone massif, and rings up it,
   *   for the nearest massifs; distant ones take a share (content/perak.ts `detail`).
   * - surfaceDetail: layers of procedural surface detail (1 broad mineral and canopy
   *   variation; 2 adds erosion runnels and canopy crowns; 3 adds a finer
   *   canopy layer; its fine rock pitting was removed in Phase 8C.2). Shader cost only, no geometry.
   */
  perak: {
    ridgeSegmentsPerUnit: number;
    ridgeRows: number;
    massifSides: number;
    massifRings: number;
    surfaceDetail: 1 | 2 | 3;
  };
  /**
   * Kuala Lumpur village and skyline. Every tier keeps every house, tree and tower with
   * its roof form and setbacks; lower tiers drop secondary geometry:
   * - houseDetail: 1 corner posts only; 2 adds middle posts, front steps, roof ridge
   *   caps and veranda balustrades; 3 adds a full post grid.
   * - towerDetail (Phase 8C.3B): 1 keeps every tower family's silhouette (setbacks,
   *   tapers, the pair's crowns and masts, lanterns, sheared and sloping tops) on simple
   *   plans; 2 adds chamfers, recesses and twelve-sided plans, setback bands, crown
   *   frames, blade fins, balconies on every fourth floor and roof plant; 3 adds corner
   *   fins, ring beams and balconies on every second floor.
   * - groundSegments: grid resolution of the village ground and its lanes.
   * - treeSides: facets around each tree canopy.
   * - surfaceDetail: procedural material layers (Step 5.2, cityMaterial.ts): 1 keeps the
   *   materials, openings and tower floors; 2 adds boards, roof courses and ribs,
   *   mullions and fins, footings and balusters; 3 adds shutters and pane variation.
   */
  kualaLumpur: {
    houseDetail: 1 | 2 | 3;
    towerDetail: 1 | 2 | 3;
    groundSegments: number;
    treeSides: number;
    surfaceDetail: 1 | 2 | 3;
  };
}

/**
 * Initial values, not measured thresholds. `high` keeps the geometry detail shipped before
 * tiers existed; lower tiers trade smoothness of the curves and pixel density, never
 * parts of the scene. Since Phase 6I.1 `high` shares the standard tier's DPR cap (1.25,
 * was 1.5): the cinematic lighting's fill cost left no frame headroom at 1.5 on an
 * integrated GPU, and the loss of sharpness is marginal (only the finest lines, seen at
 * 1:1). `high` still differs from `standard` in geometry and surface detail.
 */
export const QUALITY: Readonly<Record<QualityTier, QualitySettings>> = {
  low: {
    cinematicRim: false,
    environmentalMotion: false,
    prepareChapters: false,
    cameraTravel: false,
    dprCap: 1,
    thread: { segmentsPerSample: 1, radialSegments: 4 },
    knot: { tubularSegments: 48, radialSegments: 4 },
    arch: { tubularSegments: 60, radialSegments: 3 },
    penang: { shutterLeaves: 1, facadeDetail: false, streetDetail: false },
    perak: {
      ridgeSegmentsPerUnit: 1.6,
      ridgeRows: 6,
      massifSides: 30,
      massifRings: 14,
      surfaceDetail: 1,
    },
    kualaLumpur: {
      houseDetail: 1,
      towerDetail: 1,
      groundSegments: 12,
      treeSides: 4,
      surfaceDetail: 1,
    },
  },
  standard: {
    cinematicRim: true,
    environmentalMotion: true,
    prepareChapters: true,
    cameraTravel: true,
    dprCap: 1.25,
    thread: { segmentsPerSample: 1.5, radialSegments: 5 },
    knot: { tubularSegments: 72, radialSegments: 6 },
    arch: { tubularSegments: 90, radialSegments: 4 },
    penang: { shutterLeaves: 2, facadeDetail: true, streetDetail: false },
    perak: {
      ridgeSegmentsPerUnit: 2.6,
      ridgeRows: 8,
      massifSides: 44,
      massifRings: 22,
      surfaceDetail: 2,
    },
    kualaLumpur: {
      houseDetail: 2,
      towerDetail: 2,
      groundSegments: 18,
      treeSides: 6,
      surfaceDetail: 2,
    },
  },
  high: {
    cinematicRim: true,
    environmentalMotion: true,
    prepareChapters: true,
    cameraTravel: true,
    dprCap: 1.25,
    thread: { segmentsPerSample: 2, radialSegments: 5 },
    knot: { tubularSegments: 96, radialSegments: 6 },
    arch: { tubularSegments: 120, radialSegments: 4 },
    penang: { shutterLeaves: 2, facadeDetail: true, streetDetail: true },
    perak: {
      ridgeSegmentsPerUnit: 4,
      ridgeRows: 12,
      massifSides: 56,
      massifRings: 28,
      surfaceDetail: 3,
    },
    kualaLumpur: {
      houseDetail: 3,
      towerDetail: 3,
      groundSegments: 26,
      treeSides: 8,
      surfaceDetail: 3,
    },
  },
};

/**
 * Coarse hints; any of them may be unknown (undefined) in a given browser. Selection only
 * runs once WebGL 2 is confirmed (lib/webgl.ts): without it there is no 3D stage, so
 * neither detection nor an override can force rendering on an unsupported device.
 */
export interface DeviceCapabilities {
  /** Logical CPU cores (`navigator.hardwareConcurrency`). */
  cores?: number | undefined;
  /** Approximate device memory in GB (`navigator.deviceMemory`, Chromium only). */
  memoryGB?: number | undefined;
  /** The user asked to save data (Save-Data or prefers-reduced-data). */
  saveData?: boolean | undefined;
}

const known = (value: number | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

/**
 * Picks a tier for a WebGL 2 device. Rules, in order:
 *  1. A valid override wins (development and tests).
 *  2. Save-data requests, or a clearly weak device (≤ 2 cores or ≤ 2 GB) → low.
 *  3. ≥ 8 cores and ≥ 8 GB reported memory → high. Unknown memory never qualifies, so
 *     browsers without the memory hint (e.g. Safari, Firefox) stay on standard.
 *  4. Everything else, including "nothing known" → standard.
 */
export function selectQualityTier(
  capabilities: DeviceCapabilities,
  override?: string | null,
): QualityTier {
  if (override && (QUALITY_TIERS as readonly string[]).includes(override)) {
    return override as QualityTier;
  }
  const { cores, memoryGB, saveData } = capabilities;
  if (saveData) return 'low';
  if ((known(cores) && cores <= 2) || (known(memoryGB) && memoryGB <= 2)) return 'low';
  if (known(cores) && cores >= 8 && known(memoryGB) && memoryGB >= 8) return 'high';
  return DEFAULT_TIER;
}

/** Reads the hints from the current browser, tolerating anything missing or blocked. */
export function readDeviceCapabilities(): DeviceCapabilities {
  try {
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    const reducedData =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-data: reduce)').matches;
    return {
      cores: nav.hardwareConcurrency,
      memoryGB: nav.deviceMemory,
      saveData: nav.connection?.saveData === true || reducedData,
    };
  } catch {
    return {};
  }
}

/** The `?quality=` override from a location search string, if present. */
export function readQualityOverride(search: string): string | null {
  try {
    return new URLSearchParams(search).get('quality');
  } catch {
    return null;
  }
}
