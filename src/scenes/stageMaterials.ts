/**
 * Shared shader helpers for the 3D stage: the camera-distance fade and per-group opacity
 * used by the thread, the threshold arcade and the chapter environments, the cinematic
 * lighting shared by the chapters (Phase 6I.1), and the chapter sky as a shader function
 * (Phase 8C.3D).
 */
import { Color, Vector3, Vector4, type WebGLProgramParametersWithUniforms } from 'three';
import {
  SCENE_LIGHTS,
  type CinematicGrade,
  type LightRig,
  type LightTint,
  type Tone,
  type Vec3,
} from '../content/atmosphere.ts';
import { colors } from '../styles/tokens.ts';

/** Fade distances from the camera: x→y fades in (near), z→w fades out (far). */
export type FadeUniform = { value: Vector4 };
/** Extra opacity for one group of meshes (0 hides it entirely). */
export type OpacityUniform = { value: number; set: (value: number) => void };

export function createOpacityUniform(initial = 0): OpacityUniform {
  const uniform: OpacityUniform = {
    value: initial,
    set: (value) => {
      uniform.value = value;
    },
  };
  return uniform;
}

/**
 * Adds the distance fade to a standard material (vViewPosition is built in), and
 * optionally a group opacity. Works with instanced meshes too.
 */
export function withFade(fade: FadeUniform, opacity?: OpacityUniform) {
  return (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uFade = fade;
    shader.uniforms.uOpacity = opacity ?? { value: 1, set: () => undefined };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform vec4 uFade;\nuniform float uOpacity;',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float fadeDistance = length(vViewPosition);
        diffuseColor.a *= uOpacity * smoothstep(uFade.x, uFade.y, fadeDistance)
          * (1.0 - smoothstep(uFade.z, uFade.w, fadeDistance));`,
      );
  };
}

/** A light colour: the token's hue (peak channel 1) eased from white, times its gain. */
export function lightTint({ token, amount, gain = 1 }: LightTint): Color {
  const colour = new Color(colors[token]);
  const peak = Math.max(colour.r, colour.g, colour.b) || 1;
  const hue = new Color(colour.r / peak, colour.g / peak, colour.b / peak);
  return new Color(1, 1, 1).lerp(hue, amount).multiplyScalar(gain);
}

/** A surface colour: the token, mixed towards another, times its gain. */
export function toneColor({ token, toward, amount = 0, gain = 1 }: Tone): Color {
  const colour = new Color(colors[token]);
  if (toward) colour.lerp(new Color(colors[toward]), amount);
  return colour.multiplyScalar(gain);
}

export interface BlendedLights {
  ambient: Color;
  direct: Color;
  position: [number, number, number];
}

/**
 * The shared lights for the current chapter visibilities: each chapter's rig weighted by
 * its visibility, and the remainder by the pre-6I.1 scene lights (SCENE_LIGHTS), so the
 * hero, the threshold, the 6H thread-only moments and the epilogue are lit exactly as
 * before. Intensities are folded into the colours.
 */
export function blendLights(rigs: readonly LightRig[], weights: readonly number[]): BlendedLights {
  const ambient = new Color(0, 0, 0);
  const direct = new Color(0, 0, 0);
  const position: [number, number, number] = [0, 0, 0];
  const add = (rig: LightRig, weight: number) => {
    if (weight <= 0) return;
    ambient.add(lightTint(rig.ambient).multiplyScalar(rig.ambientIntensity * weight));
    direct.add(lightTint(rig.direct).multiplyScalar(rig.directIntensity * weight));
    position[0] += rig.position[0] * weight;
    position[1] += rig.position[1] * weight;
    position[2] += rig.position[2] * weight;
  };
  let used = 0;
  rigs.forEach((rig, index) => {
    const weight = Math.min(1 - used, Math.max(0, Math.min(1, weights[index] ?? 0)));
    add(rig, weight);
    used += weight;
  });
  add(SCENE_LIGHTS, 1 - used);
  return { ambient, direct, position };
}

const glslNumber = (value: number) => value.toFixed(4);
const glslColour = ({ r, g, b }: Color) =>
  `vec3(${glslNumber(r)}, ${glslNumber(g)}, ${glslNumber(b)})`;
const unit = (v: Vec3) => {
  const length = Math.hypot(...v) || 1;
  return `vec3(${v.map((value) => glslNumber(value / length)).join(', ')})`;
};

/** GLSL expressions, in scope where the grade is inserted, that it reads. */
export interface GradeInputs {
  /** World position (vec3). */
  world: string;
  /** World normal (vec3, normalised). */
  normal: string;
  /** Height above the chapter's ground (float). */
  height: string;
  /** 0 for main surfaces, 1 for selected ones (float). */
  selected: string;
}

/**
 * Cinematic grade (Phase 6I.1), appended at the end of a chapter's own lighting grade,
 * just before `#include <opaque_fragment>`: a key-to-fill ratio in the chapter's colours,
 * a faint rim (only where the material defines CINEMATIC_RIM 1: standard and high
 * tiers), distance fog and low mist. Depends only on geometry and the camera, so it is
 * identical scrolling forwards or backwards. About 35-45 ALU per fragment, no texture
 * reads.
 */
export function cinematicGrade(grade: CinematicGrade, inputs: GradeInputs): string {
  const { world, normal, height, selected } = inputs;
  const n = glslNumber;
  return /* glsl */ `
  {
    float cineDistance = length(vViewPosition);
    float cineFacing = dot(${normal}, ${unit(grade.key)});
    float cineLit = smoothstep(-0.2, 0.9, cineFacing);
    vec3 cineKey = mix(${glslColour(lightTint(grade.keyMain))}, ${glslColour(lightTint(grade.keySelected))}, ${selected});
    vec3 cineFill = mix(${glslColour(lightTint(grade.fillMain))}, ${glslColour(lightTint(grade.fillSelected))}, ${selected});
    outgoingLight *= mix(cineFill, cineKey, cineLit);
#if defined(CINEMATIC_RIM) && CINEMATIC_RIM >= 1
    float cineRim = pow(1.0 - abs(dot(${normal}, normalize(cameraPosition - ${world}))), 3.0);
    outgoingLight += ${glslColour(lightTint(grade.rim))} * cineRim * smoothstep(-0.3, 0.5, cineFacing);
#endif
${
  // A chapter that draws its own distance haze (Kuala Lumpur since Phase 8C.3D, towards
  // its sky) sets fogAmount 0, and the fog is left out.
  grade.fogAmount > 0
    ? `    float cineFog = smoothstep(${n(grade.fogRange[0])}, ${n(grade.fogRange[1])}, cineDistance) * ${n(grade.fogAmount)};
    outgoingLight = mix(outgoingLight, ${glslColour(toneColor(grade.fog))}, clamp(cineFog, 0.0, 1.0));
`
    : ''
}    float cineMist = (1.0 - smoothstep(${n(grade.mistHeight[0])}, ${n(grade.mistHeight[1])}, ${height}))
      * smoothstep(${n(grade.mistNear)}, ${n(grade.mistNear + 4)}, cineDistance) * ${n(grade.mistAmount)};
    outgoingLight = mix(outgoingLight, ${glslColour(toneColor(grade.mist))}, clamp(cineMist, 0.0, 1.0));
  }`;
}

/**
 * The chapter sky as a shader function (Phase 8C.1; shared since Phase 8C.3D). The
 * backdrop quad (ChapterAtmosphere.tsx) draws it behind every chapter world; Kuala Lumpur's
 * city (cityMaterial.ts) samples the same function along its own view rays, so distance
 * haze dissolves the city into exactly the sky behind it rather than into a separate haze
 * colour, and the far ground meets the horizon without a band.
 *
 * The uniforms are one shared set: ChapterBackdrop blends them from the visible chapters
 * once per rendered frame (before the scene draws), and every material that includes
 * SKY_GLSL reads the same objects. Nothing here requests frames.
 */

/**
 * The sky's shape (Sky in content/atmosphere.ts): x glow spread, y the half-width of the
 * ground-to-sky step on the view ray, z the distance below the horizon over which the
 * distant land darkens from the horizon air, w how much of the low glow carries into the
 * air below the horizon. Defaults are the sky as it was before Phase 8C.3D.
 */
export const SKY_SHAPE_DEFAULTS = {
  horizonSoftness: 0.006,
  groundFalloff: 0.16,
  groundGlow: 0,
} as const;

export const SKY_UNIFORMS = {
  uZenith: { value: new Color() },
  uHorizon: { value: new Color() },
  uGround: { value: new Color() },
  uGlow: { value: new Color() },
  uGlowDirection: { value: new Vector3(1, 0, 0) },
  uSkyShape: {
    value: new Vector4(
      4,
      SKY_SHAPE_DEFAULTS.horizonSoftness,
      SKY_SHAPE_DEFAULTS.groundFalloff,
      SKY_SHAPE_DEFAULTS.groundGlow,
    ),
  },
};

/**
 * Declarations and `vec3 landwovenSky(vec3 ray)` (ray normalised, world space), in linear
 * colour before tone mapping. With the default shape it is exactly the pre-8C.3D sky.
 */
export const SKY_GLSL = /* glsl */ `
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uGround;
uniform vec3 uGlow;
uniform vec3 uGlowDirection;
uniform vec4 uSkyShape;
vec3 landwovenSky(vec3 ray) {
  float up = ray.y;
  // Air at the horizon rising into the upper sky; the curve keeps the haze band low.
  vec3 sky = mix(uHorizon, uZenith, pow(smoothstep(0.0, 0.62, up), 0.62));
  // A soft sun or urban glow, wide and low, strongest just above the horizon.
  float towards = max(dot(ray, uGlowDirection), 0.0);
  vec3 glow = uGlow * pow(towards, uSkyShape.x) * (1.0 - smoothstep(0.02, 0.5, up));
  sky += glow * smoothstep(-0.03, 0.02, up);
  // Distant land below the horizon, through the same air (and, where the sky carries it,
  // the low glow fading into that air).
  float below = smoothstep(0.0, uSkyShape.z, -up);
  vec3 ground = mix(uHorizon, uGround, below) + glow * (uSkyShape.w * (1.0 - below));
  return mix(ground, sky, smoothstep(-uSkyShape.y, uSkyShape.y, up));
}`;

export interface SkyShape {
  spread: number;
  horizonSoftness?: number;
  groundFalloff?: number;
  groundGlow?: number;
}

/**
 * The blended sky shape (uSkyShape) for the visible chapters' shares (summing to 1): with
 * only chapters that keep the defaults visible, it is exactly the pre-8C.3D shape.
 */
export function blendSkyShape(
  skies: readonly SkyShape[],
  shares: readonly number[],
  target: Vector4,
) {
  target.set(0, 0, 0, 0);
  skies.forEach((sky, index) => {
    const w = shares[index] ?? 0;
    target.x += sky.spread * w;
    target.y += (sky.horizonSoftness ?? SKY_SHAPE_DEFAULTS.horizonSoftness) * w;
    target.z += (sky.groundFalloff ?? SKY_SHAPE_DEFAULTS.groundFalloff) * w;
    target.w += (sky.groundGlow ?? SKY_SHAPE_DEFAULTS.groundGlow) * w;
  });
  return target;
}

/**
 * Kuala Lumpur's nightfall on the sky (Phase 7C): at `night` (0 dusk, 1 night, already
 * weighted by the city's share of the sky) the zenith and horizon darken and the glow
 * grows by the chapter's `night` shares. 0 leaves the colours untouched; the result
 * depends only on `night`, so it is the same scrolling either way.
 */
export function darkenSkyForNight(
  colours: { zenith: Color; horizon: Color; glow: Color },
  darken: { zenith: number; horizon: number; glow: number } | undefined,
  night: number,
) {
  if (!(night > 0) || !darken) return;
  const k = Math.min(1, night);
  colours.zenith.multiplyScalar(1 - darken.zenith * k);
  colours.horizon.multiplyScalar(1 - darken.horizon * k);
  colours.glow.multiplyScalar(1 + darken.glow * k);
}
