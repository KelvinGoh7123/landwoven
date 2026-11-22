/**
 * Shared shader helpers for the 3D stage: the camera-distance fade and per-group opacity
 * used by the thread, the threshold arcade and the chapter environments, and the
 * cinematic lighting shared by the chapters (Phase 6I.1).
 */
import { Color, type Vector4, type WebGLProgramParametersWithUniforms } from 'three';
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
    float cineFog = smoothstep(${n(grade.fogRange[0])}, ${n(grade.fogRange[1])}, cineDistance) * ${n(grade.fogAmount)};
    outgoingLight = mix(outgoingLight, ${glslColour(toneColor(grade.fog))}, clamp(cineFog, 0.0, 1.0));
    float cineMist = (1.0 - smoothstep(${n(grade.mistHeight[0])}, ${n(grade.mistHeight[1])}, ${height}))
      * smoothstep(${n(grade.mistNear)}, ${n(grade.mistNear + 4)}, cineDistance) * ${n(grade.mistAmount)};
    outgoingLight = mix(outgoingLight, ${glslColour(toneColor(grade.mist))}, clamp(cineMist, 0.0, 1.0));
  }`;
}
