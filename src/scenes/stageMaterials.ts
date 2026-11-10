/**
 * Shared shader helpers for the 3D stage: the camera-distance fade and per-group opacity
 * used by the thread, the threshold arcade and the chapter environments.
 */
import type { Vector4, WebGLProgramParametersWithUniforms } from 'three';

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
