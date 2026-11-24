/**
 * Cinematic lighting and atmosphere (Phase 6I.1, approach B): each chapter's light rig,
 * grade and backdrop. The shader and the rig are in scenes/stageMaterials.ts and
 * scenes/ChapterAtmosphere.tsx. Kept apart from the chapter configs (penang.ts, perak.ts,
 * kualaLumpur.ts), which the initial bundle loads for the camera path, so these values
 * load only with the 3D stage.
 *
 * Every colour is a design token. No extra lights, passes, shadow maps or textures: one
 * ambient and one directional light whose colour and direction follow the visible
 * chapter, a short grade appended to each chapter's own shader, and one full-screen
 * backdrop quad drawn only while a chapter world is visible.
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
  /** Distance fog towards the chapter colour: [start, full] in world units, and strength. */
  fog: Tone;
  fogRange: readonly [number, number];
  fogAmount: number;
  /** Low mist or ground haze: up to `mistHeight` above the ground, from `mistNear` away. */
  mist: Tone;
  mistHeight: readonly [number, number];
  mistAmount: number;
  mistNear: number;
}

/** A soft glow behind the scene and a gentle edge falloff in the chapter's darker colour. */
export interface Backdrop {
  glow: Tone;
  /** Glow centre as a share of the screen, measured from the top left. */
  centre: { desktop: readonly [number, number]; portrait: readonly [number, number] };
  radius: number;
  strength: { desktop: number; portrait: number };
  shade: Tone;
  vignette: number;
}

export interface ChapterAtmosphere {
  rig: LightRig;
  grade: CinematicGrade;
  backdrop: Backdrop;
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

/**
 * Penang: an ochre key from the
 * open end of the street warms the façades, shaded faces fall into a muted indigo, and
 * fog and a low ground haze dissolve the far street into the dusk. A faint ochre and
 * terracotta glow sits behind the street, softer on portrait screens.
 */
export const PENANG_ATMOSPHERE = {
  rig: {
    ambient: { token: 'pg-indigo', amount: 0.35 },
    ambientIntensity: 0.6,
    direct: { token: 'pg-ochre', amount: 0.45 },
    directIntensity: 1.75,
    position: [8, 5, 4.5],
  },
  grade: {
    key: [0.8, 0.5, 0.45],
    keyMain: { token: 'pg-ochre', amount: 0.35, gain: 1.14 },
    fillMain: { token: 'pg-indigo', amount: 0.45, gain: 0.8 },
    keySelected: { token: 'pg-ochre', amount: 0.35, gain: 1.14 },
    fillSelected: { token: 'pg-indigo', amount: 0.45, gain: 0.8 },
    rim: { token: 'pg-ochre', amount: 0.6, gain: 0.12 },
    fog: { token: 'pg-indigo', toward: 'pg-sea', amount: 0.2, gain: 0.95 },
    fogRange: [8.5, 17],
    fogAmount: 0.5,
    mist: { token: 'pg-indigo', toward: 'pg-ochre', amount: 0.12 },
    mistHeight: [0, 0.9],
    mistAmount: 0.22,
    mistNear: 6,
  },
  backdrop: {
    glow: { token: 'pg-ochre', toward: 'pg-terracotta', amount: 0.25, gain: 0.85 },
    centre: { desktop: [0.74, 0.38], portrait: [0.55, 0.55] },
    radius: 0.42,
    strength: { desktop: 0.2, portrait: 0.12 },
    shade: { token: 'pg-indigo', gain: 0.45 },
    vignette: 0.2,
  },
} satisfies ChapterAtmosphere;

/**
 * Perak: a natural, warm shaft-coloured key from the right over a deep jade fill; the
 * bare limestone takes a stronger key over a darker fill so its lit and shaded walls
 * separate; a light, green mist lies in the valley beyond the near ground and the far
 * ridges step back in a gentle jade fog that keeps their colour.
 */
export const PERAK_ATMOSPHERE = {
  rig: {
    ambient: { token: 'pk-jade', amount: 0.3 },
    ambientIntensity: 0.58,
    direct: { token: 'pk-shaft', amount: 0.5 },
    directIntensity: 1.8,
    position: [7.2, 5, 1.8],
  },
  grade: {
    key: [0.72, 0.5, 0.18],
    keyMain: { token: 'pk-shaft', amount: 0.35, gain: 1.02 },
    fillMain: { token: 'pk-jade', amount: 0.75, gain: 0.62 },
    // Bare limestone keeps a stronger key, restrained in Phase 7D (from 1.36): brighter
    // read as pale, waxy patches.
    keySelected: { token: 'pk-shaft', amount: 0.35, gain: 1.12 },
    fillSelected: { token: 'pk-jade', amount: 0.5, gain: 0.52 },
    rim: { token: 'pk-shaft', amount: 0.5, gain: 0.1 },
    fog: { token: 'pk-jade', toward: 'pk-cave', amount: 0.3 },
    fogRange: [10, 26],
    fogAmount: 0.2,
    mist: { token: 'pk-jade', toward: 'pk-limestone', amount: 0.2, gain: 1.4 },
    mistHeight: [0, 0.9],
    mistAmount: 0.42,
    mistNear: 8,
  },
  backdrop: {
    glow: { token: 'pk-pond', toward: 'pk-shaft', amount: 0.3, gain: 0.75 },
    centre: { desktop: [0.72, 0.3], portrait: [0.55, 0.42] },
    radius: 0.42,
    strength: { desktop: 0.06, portrait: 0.06 },
    shade: { token: 'pk-cave', gain: 0.7 },
    vignette: 0.18,
  },
} satisfies ChapterAtmosphere;

/**
 * Kuala Lumpur: the kampung houses take a warm tungsten key, the towers a cool
 * glass-blue key over a deeper shade with a cool rim, and distance fog pushes the
 * skyline back from the village. A cool city glow sits behind the skyline.
 */
export const KL_ATMOSPHERE = {
  rig: {
    ambient: { token: 'kl-glass', amount: 0.45 },
    ambientIntensity: 0.6,
    direct: { token: 'kl-tungsten', amount: 0.3 },
    directIntensity: 1.6,
    position: [8.5, 4.2, -3.2],
  },
  grade: {
    key: [0.85, 0.42, -0.32],
    keyMain: { token: 'kl-tungsten', amount: 0.9, gain: 1.5 },
    fillMain: { token: 'kl-glass', amount: 0.2, gain: 0.82 },
    keySelected: { token: 'kl-glass', amount: 0.6, gain: 0.98 },
    fillSelected: { token: 'kl-glass', amount: 0.65, gain: 0.5 },
    rim: { token: 'kl-glass', amount: 0.7, gain: 0.14 },
    fog: { token: 'kl-night', toward: 'kl-glass', amount: 0.32 },
    fogRange: [11, 25],
    fogAmount: 0.55,
    mist: { token: 'kl-night', toward: 'kl-glass', amount: 0.25 },
    mistHeight: [0, 2.5],
    mistAmount: 0.18,
    mistNear: 12,
  },
  backdrop: {
    glow: { token: 'kl-glass', toward: 'kl-night', amount: 0.35 },
    centre: { desktop: [0.8, 0.22], portrait: [0.62, 0.38] },
    radius: 0.45,
    strength: { desktop: 0.17, portrait: 0.17 },
    shade: { token: 'kl-night', gain: 0.6 },
    vignette: 0.18,
  },
} satisfies ChapterAtmosphere;
