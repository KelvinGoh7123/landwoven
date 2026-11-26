/**
 * Cinematic lighting and atmosphere (Phase 6I.1, approach B; Phase 8C.1 "Natural Light &
 * Air"): each chapter's light rig, grade and sky. The shader and the rig are in
 * scenes/stageMaterials.ts and scenes/ChapterAtmosphere.tsx. Kept apart from the chapter
 * configs (penang.ts, perak.ts, kualaLumpur.ts), which the initial bundle loads for the
 * camera path, so these values load only with the 3D stage.
 *
 * Every colour is a design token. Since Phase 8C.1 the light, fog and air come from the
 * environment palette (tokens.ts `environmentColors`), so surfaces read as plaster, rock
 * and timber in natural light; the chapter's editorial colour stays with the interface
 * and the upper sky. No extra lights, passes, shadow maps or textures: one ambient and one
 * directional light whose colour and direction follow the visible chapter, a short grade
 * appended to each chapter's own shader, and one full-screen sky quad drawn only while a
 * chapter world is visible.
 */
import type { ColorToken } from '../styles/tokens.ts';

/** A token's hue (peak channel 1) eased from white by `amount`, times `gain`. */
export interface LightTint {
  token: ColorToken;
  amount: number;
  gain?: number;
}

/** A token, optionally mixed `amount` of the way towards another, times `gain`. */
export interface Tone {
  token: ColorToken;
  toward?: ColorToken;
  amount?: number;
  gain?: number;
}

export type Vec3 = readonly [number, number, number];

/** The shared ambient and directional light while this chapter is visible. */
export interface LightRig {
  ambient: LightTint;
  ambientIntensity: number;
  direct: LightTint;
  directIntensity: number;
  position: Vec3;
}

/**
 * Grade on the chapter's lit colour, after its own grade. "Main" surfaces are the street,
 * the forest and the village; "selected" ones are the bare limestone (Perak) and the
 * towers (Kuala Lumpur). Penang uses the same values for both.
 */
export interface CinematicGrade {
  /** Direction towards the key (world space, normalised in the shader). */
  key: Vec3;
  keyMain: LightTint;
  fillMain: LightTint;
  keySelected: LightTint;
  fillSelected: LightTint;
  /** Faint rim on silhouettes facing the key (standard and high tiers only). */
  rim: LightTint;
  /**
   * Distance fog: [start, full] in world units, and strength. Its colour is the sky's
   * horizon (Phase 8C.1), so distance dissolves into air rather than into the page.
   */
  fog: Tone;
  fogRange: readonly [number, number];
  fogAmount: number;
  /** Low mist or ground haze: up to `mistHeight` above the ground, from `mistNear` away. */
  mist: Tone;
  mistHeight: readonly [number, number];
  mistAmount: number;
  mistNear: number;
}

/**
 * The sky (Phase 8C.1; until then a soft glow and vignette). Drawn on the existing
 * full-screen backdrop quad from the camera's own view ray, so its horizon follows the
 * camera exactly, scrolling forwards or backwards, on a chapter link and at any size.
 */
export interface Sky {
  /** Upper sky: the chapter's editorial colour, so the reading column meets it without a seam. */
  zenith: Tone;
  /** Air at the horizon; the grade's fog uses the same tone. */
  horizon: Tone;
  /** Distant land below the horizon, seen through the same air. */
  ground: Tone;
  /** A soft sun or urban glow (added light; its gain is the strength). */
  glow: Tone;
  /** Direction towards the glow, world space (normalised when blended). */
  glowDirection: Vec3;
  /** How wide the glow spreads (a lower exponent is wider). */
  glowSpread: number;
  /** Gentle darkening towards the screen corners (0 none). */
  vignette: number;
  /**
   * Phase 8C.3D, optional (the defaults, scenes/stageMaterials.ts, are the sky before it): the
   * half-width of the ground-to-sky step on the view ray, the distance below the horizon
   * over which the distant land darkens from the horizon air, and how much of the low
   * glow carries into that air below the horizon.
   */
  horizonSoftness?: number;
  groundFalloff?: number;
  groundGlow?: number;
  /**
   * Nightfall (Kuala Lumpur only, Phase 7C; configurable since 8C.3D): at full night the
   * zenith and horizon darken by these shares and the glow grows by `glow`.
   */
  night?: { zenith: number; horizon: number; glow: number };
}

export interface ChapterAtmosphere {
  rig: LightRig;
  grade: CinematicGrade;
  sky: Sky;
}

/**
 * The shared lights used before Phase 6I.1, and whenever no chapter world is visible (the
 * hero, the threshold, the 6H thread-only moments and the epilogue).
 */
export const SCENE_LIGHTS = {
  ambient: { token: 'paper', amount: 0, gain: 1 },
  ambientIntensity: 0.7,
  direct: { token: 'paper', amount: 0, gain: 1 },
  directIntensity: 1.4,
  position: [3, 6, 4],
} as const satisfies LightRig;

/** Penang's late-afternoon air: warm grey dust, never a solid orange band. */
const PENANG_AIR = { token: 'env-pg-air' } as const satisfies Tone;

/**
 * Penang: warm late-afternoon sun from the open end of the street over a soft, cool sky
 * fill, so lit plaster reads cream and shaded walls cool without turning indigo. The
 * street recedes into warm grey air. The sky rises from that air into the chapter's
 * indigo, with the sun's glow low towards the street end.
 */
export const PENANG_ATMOSPHERE = {
  rig: {
    ambient: { token: 'pg-sea', amount: 0.25 },
    ambientIntensity: 0.6,
    direct: { token: 'env-pg-sun', amount: 0.5 },
    directIntensity: 1.75,
    position: [8, 5, 4.5],
  },
  grade: {
    key: [0.8, 0.5, 0.45],
    keyMain: { token: 'env-pg-sun', amount: 0.45, gain: 1.16 },
    fillMain: { token: 'pg-sea', amount: 0.3, gain: 0.8 },
    keySelected: { token: 'env-pg-sun', amount: 0.45, gain: 1.16 },
    fillSelected: { token: 'pg-sea', amount: 0.3, gain: 0.8 },
    rim: { token: 'env-pg-sun', amount: 0.6, gain: 0.1 },
    fog: PENANG_AIR,
    fogRange: [8.5, 19],
    fogAmount: 0.5,
    mist: { token: 'env-pg-air', toward: 'env-road', amount: 0.3 },
    mistHeight: [0, 0.9],
    mistAmount: 0.18,
    mistNear: 6,
  },
  sky: {
    zenith: { token: 'pg-indigo' },
    horizon: PENANG_AIR,
    ground: { token: 'env-pg-land' },
    glow: { token: 'env-pg-sun', gain: 0.35 },
    glowDirection: [0.8, 0.1, 0.45],
    glowSpread: 4,
    vignette: 0.16,
  },
} satisfies ChapterAtmosphere;

/** Perak's humid air: a muted grey-green haze, kept darker than the rock it veils. */
const PERAK_AIR = { token: 'env-pk-air' } as const satisfies Tone;

/**
 * Perak: a restrained, warm key from the right over a soft grey-green fill; the bare
 * limestone takes a stronger key over a darker fill so its lit and shaded walls separate.
 * Near hills keep their forest green and the far ranges step back in layers of humid
 * haze, into a low sky that darkens to the chapter's deep green above.
 */
export const PERAK_ATMOSPHERE = {
  rig: {
    ambient: { token: 'env-pk-air', amount: 0.3 },
    ambientIntensity: 0.58,
    direct: { token: 'env-pk-sun', amount: 0.5 },
    directIntensity: 1.8,
    position: [7.2, 5, 1.8],
  },
  grade: {
    key: [0.72, 0.5, 0.18],
    keyMain: { token: 'env-pk-sun', amount: 0.35, gain: 1.02 },
    fillMain: { token: 'env-pk-air', amount: 0.45, gain: 0.66 },
    // Bare limestone keeps a stronger key, restrained in Phase 7D (from 1.36): brighter
    // rock read as pale, waxy patches.
    keySelected: { token: 'env-pk-sun', amount: 0.35, gain: 1.1 },
    fillSelected: { token: 'env-pk-air', amount: 0.4, gain: 0.56 },
    rim: { token: 'env-pk-sun', amount: 0.5, gain: 0.08 },
    fog: PERAK_AIR,
    fogRange: [9, 30],
    fogAmount: 0.42,
    mist: { token: 'env-pk-air', toward: 'env-pk-sun', amount: 0.12 },
    mistHeight: [0, 0.9],
    // Lighter since Phase 8C.2 (from 0.36): the massifs' feet stay grounded, never afloat.
    mistAmount: 0.3,
    mistNear: 8,
  },
  sky: {
    zenith: { token: 'pk-cave', toward: 'env-pk-air', amount: 0.18 },
    horizon: PERAK_AIR,
    ground: { token: 'env-pk-land' },
    glow: { token: 'env-pk-sun', gain: 0.14 },
    glowDirection: [0.72, 0.25, 0.18],
    glowSpread: 4,
    vignette: 0.16,
  },
} satisfies ChapterAtmosphere;

/** Kuala Lumpur's blue-hour air at the horizon. */
const KL_AIR = { token: 'env-kl-air' } as const satisfies Tone;

/**
 * Kuala Lumpur: the kampung houses take a warm tungsten key, the towers a cool
 * glass-blue key over a deeper shade with a cool rim, and distance fog sets the skyline
 * back from the village in blue-hour air. A low urban glow sits on the horizon beyond the
 * towers; it strengthens as night falls (environmentalMotion.ts), while the upper sky
 * deepens into the chapter's night.
 */
export const KL_ATMOSPHERE = {
  rig: {
    ambient: { token: 'kl-glass', amount: 0.45 },
    ambientIntensity: 0.6,
    direct: { token: 'kl-tungsten', amount: 0.3 },
    directIntensity: 1.6,
    position: [8.5, 4.2, -3.2],
  },
  // The rig (shared lights) is unchanged since Phase 6I.1, so the gold thread is lit as
  // before; Phase 8C.3D's blue-hour balance is in the city's own grade below.
  grade: {
    key: [0.85, 0.42, -0.32],
    keyMain: { token: 'kl-tungsten', amount: 0.55, gain: 1.15 },
    fillMain: { token: 'kl-glass', amount: 0.3, gain: 1.45 },
    keySelected: { token: 'kl-glass', amount: 0.6, gain: 0.98 },
    fillSelected: { token: 'kl-glass', amount: 0.6, gain: 0.8 },
    rim: { token: 'kl-glass', amount: 0.7, gain: 0.14 },
    // Distance haze is the city's own, towards its sky (cityMaterial.ts, Phase 8C.3D).
    fog: KL_AIR,
    fogRange: [11, 26],
    fogAmount: 0,
    mist: { token: 'env-kl-air', toward: 'kl-glass', amount: 0.2 },
    mistHeight: [0, 2.5],
    mistAmount: 0.16,
    mistNear: 12,
  },
  sky: {
    zenith: { token: 'kl-night' },
    horizon: KL_AIR,
    ground: { token: 'env-kl-land', toward: 'env-kl-air', amount: 0.35 },
    glow: { token: 'env-kl-glow', gain: 0.22 },
    glowDirection: [-0.15, 0.04, -1],
    glowSpread: 6,
    vignette: 0.14,
    // Phase 8C.3D: a soft horizon, distant land that darkens slowly from the air, and the
    // city glow carried into that air, so the far ground meets the sky without a band.
    horizonSoftness: 0.05,
    groundFalloff: 0.35,
    groundGlow: 0.6,
    night: { zenith: 0.35, horizon: 0.3, glow: 0.5 },
  },
} satisfies ChapterAtmosphere;
