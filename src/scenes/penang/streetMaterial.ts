/**
 * Procedural surface treatment for the Penang street. One MeshStandardMaterial covers
 * every building part; a per-instance `aSurface` attribute selects how its colour is
 * modulated, so materials read differently without textures or extra draw calls:
 *
 * - plaster: soft lime-wash mottling and a darker, damp plinth near the ground;
 * - louvre: horizontal slats on timber shutters;
 * - boards: vertical boarding on timber doors;
 * - tile: V-tile ribs running down terracotta roofs, with gentle weathering;
 * - floor: a clay tile grid on the five-foot way.
 *
 * Fine patterns fade out with distance from the camera, so they never shimmer when small
 * on screen. Colour variation stays restrained; lighting is unchanged (Step 3.3).
 */
import type { WebGLProgramParametersWithUniforms } from 'three';
import { withFade, type FadeUniform, type OpacityUniform } from '../stageMaterials.ts';

export const SURFACE = { plaster: 0, louvre: 1, boards: 2, tile: 3, floor: 4 } as const;
export type Surface = (typeof SURFACE)[keyof typeof SURFACE];

const vertexHead = /* glsl */ `#include <common>
attribute float aSurface;
varying float vSurface;
varying vec3 vStreetWorld;`;

const vertexBody = /* glsl */ `#include <project_vertex>
vSurface = aSurface;
vec4 streetWorld = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  streetWorld = instanceMatrix * streetWorld;
#endif
vStreetWorld = (modelMatrix * streetWorld).xyz;`;

const fragmentHead = /* glsl */ `#include <common>
varying float vSurface;
varying vec3 vStreetWorld;
float streetHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float streetNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(streetHash(i), streetHash(i + vec3(1, 0, 0)), f.x),
        mix(streetHash(i + vec3(0, 1, 0)), streetHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(streetHash(i + vec3(0, 0, 1)), streetHash(i + vec3(1, 0, 1)), f.x),
        mix(streetHash(i + vec3(0, 1, 1)), streetHash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
// 1 on a thin line at every multiple of period, 0 elsewhere.
float streetLine(float value, float period, float width) {
  return smoothstep(0.5 - width, 0.5, abs(fract(value / period) - 0.5));
}`;

const fragmentBody = /* glsl */ `#include <color_fragment>
{
  vec3 p = vStreetWorld;
  float detail = 1.0 - smoothstep(5.5, 10.0, length(vViewPosition));
  float height = p.y - STREET_GROUND;
  float shade = 1.0;
  if (vSurface < 0.5) {
    // Lime-wash plaster: broad, soft mottling and a damp plinth.
    shade *= 0.93 + 0.11 * streetNoise(p * 7.0) + 0.04 * detail * (streetNoise(p * 31.0) - 0.5);
    shade *= mix(0.8, 1.0, smoothstep(0.02, 0.3, height));
  } else if (vSurface < 1.5) {
    // Louvred timber shutters.
    shade *= 1.0 - 0.3 * detail * streetLine(p.y, 0.026, 0.16);
  } else if (vSurface < 2.5) {
    // Timber boarded door leaves.
    shade *= 1.0 - 0.22 * detail * streetLine(p.z, 0.04, 0.08);
  } else if (vSurface < 3.5) {
    // V-tile courses down the roof slope, and uneven weathering.
    float rib = 0.5 + 0.5 * cos(p.z * 6.2831853 / 0.06);
    shade *= mix(1.0, 0.84 + 0.16 * rib, detail);
    shade *= 0.92 + 0.12 * streetNoise(p * vec3(3.0, 3.0, 1.2));
  } else {
    // Clay floor tiles.
    float grid = max(streetLine(p.x, 0.07, 0.07), streetLine(p.z, 0.07, 0.07));
    shade *= 1.0 - 0.2 * detail * grid;
  }
  diffuseColor.rgb *= shade;
}`;

/** onBeforeCompile for the street's colour pass: surfaces plus the shared fade. */
export function streetSurfaces(fade: FadeUniform, opacity: OpacityUniform, groundY: number) {
  const applyFade = withFade(fade, opacity);
  return (shader: WebGLProgramParametersWithUniforms) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', vertexHead)
      .replace('#include <project_vertex>', vertexBody);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', fragmentHead)
      .replace('#include <color_fragment>', fragmentBody)
      .replaceAll('STREET_GROUND', groundY.toFixed(4));
    applyFade(shader);
  };
}
