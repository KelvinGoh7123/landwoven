/**
 * Cinematic lighting and atmosphere (Phase 6I.1): the shared scene lights and one soft
 * backdrop, both following the chapter worlds' visibility (the Phase 6H handover).
 *
 * - ChapterLights: one ambient and one directional light whose colour, intensity and
 *   direction blend each visible chapter's rig. Whenever no chapter world is visible
 *   (the hero, the threshold, the 6H thread-only moments and the epilogue) they are
 *   exactly the pre-6I.1 lights, so the thread and the arcade are lit as before.
 * - ChapterBackdrop: one full-screen quad behind everything (renderOrder -10, no depth).
 *   Since Phase 8C.1 it is the chapter's sky: horizon, air, distant land and a soft sun or
 *   city glow, from the camera's own view ray, faded with the chapter's visibility.
 *   Hidden, so not drawn, while no world is visible.
 *
 * Both update only inside frames the stage already renders (frameloop "demand"); neither
 * requests frames of its own.
 */
import { PREPARE_KEY } from './chapterPreparation.ts';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  Color,
  NoBlending,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
  type AmbientLight,
  type DirectionalLight,
  type Mesh,
} from 'three';
import type { ChapterAtmosphere, Sky, Tone } from '../content/atmosphere.ts';
import { ENVIRONMENTAL_MOTION } from './environmentalMotion.ts';
import { blendLights, toneColor, type OpacityUniform } from './stageMaterials.ts';

export interface AtmosphereProps {
  /** Each chapter's atmosphere, in the same order as its visibility. */
  chapters: readonly ChapterAtmosphere[];
  visibility: readonly OpacityUniform[];
}

/** Kuala Lumpur's place in the chapter order (StageCanvas ATMOSPHERES). */
const KL_INDEX = 2;

const level = (uniform: OpacityUniform | undefined) =>
  Math.max(0, Math.min(1, uniform?.value ?? 0));

export function ChapterLights({ chapters, visibility }: AtmosphereProps) {
  const ambient = useRef<AmbientLight>(null);
  const direct = useRef<DirectionalLight>(null);
  const rigs = useMemo(() => chapters.map(({ rig }) => rig), [chapters]);
  // Before the scene renders (a negative priority never takes over rendering).
  useFrame(() => {
    if (!ambient.current || !direct.current) return;
    const lights = blendLights(rigs, visibility.map(level));
    ambient.current.color.copy(lights.ambient);
    direct.current.color.copy(lights.direct);
    direct.current.position.set(...lights.position);
  }, -1);
  return (
    <>
      <ambientLight ref={ambient} intensity={1} />
      <directionalLight ref={direct} intensity={1} />
    </>
  );
}

// The view ray through each corner of the screen, in world space, from the camera's own
// matrices at draw time (so it can never lag a camera moved outside the render loop).
// The projection's off-centre terms keep it exact under setViewOffset; the interpolated,
// unnormalised ray stays on the far plane, so normalising per pixel is exact.
const vertexShader = /* glsl */ `
varying vec2 vUv;
varying vec3 vRay;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  vec3 viewRay = vec3(
    (position.x + projectionMatrix[2][0]) / projectionMatrix[0][0],
    (position.y + projectionMatrix[2][1]) / projectionMatrix[1][1],
    -1.0);
  // The view rotation is orthonormal: row-vector multiplication applies its inverse.
  vRay = (vec4(viewRay, 0.0) * viewMatrix).xyz;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const fragmentShader = /* glsl */ `
uniform float uOpacity;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uGround;
uniform vec3 uGlow;
uniform vec3 uGlowDirection;
uniform float uGlowSpread;
uniform float uVignette;
varying vec2 vUv;
varying vec3 vRay;
void main() {
  vec3 ray = normalize(vRay);
  float up = ray.y;
  // Air at the horizon rising into the upper sky; the curve keeps the haze band low.
  vec3 sky = mix(uHorizon, uZenith, pow(smoothstep(0.0, 0.62, up), 0.62));
  // A soft sun or urban glow, wide and low, strongest just above the horizon.
  float towards = max(dot(ray, uGlowDirection), 0.0);
  sky += uGlow * pow(towards, uGlowSpread) * (1.0 - smoothstep(0.02, 0.5, up))
    * smoothstep(-0.03, 0.02, up);
  // Distant land below the horizon, through the same air.
  vec3 ground = mix(uHorizon, uGround, smoothstep(0.0, 0.16, -up));
  vec3 colour = mix(ground, sky, smoothstep(-0.006, 0.006, up));
  vec2 e = (vUv - 0.5) * vec2(1.0, 1.15);
  colour *= 1.0 - smoothstep(0.35, 0.95, length(e)) * uVignette;
  gl_FragColor = vec4(colour, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // Drawn first with blending off: premultiplied, so a partly visible sky (a handover)
  // shows the page through the transparent canvas exactly as a blended quad would.
  gl_FragColor = vec4(gl_FragColor.rgb * uOpacity, uOpacity);
}`;

const blend = (target: Color, sources: readonly Color[], weights: readonly number[]) => {
  target.setRGB(0, 0, 0);
  sources.forEach((source, index) => {
    const w = weights[index] ?? 0;
    target.r += source.r * w;
    target.g += source.g * w;
    target.b += source.b * w;
  });
  return target;
};

/**
 * The chapter sky (Phase 8C.1): the full-screen backdrop quad of Phase 6I.1, now an
 * opaque sky, horizon and distant land behind every chapter world, blended by the worlds'
 * visibility and drawn only while one is visible (so never on the hero or the epilogue).
 * Kuala Lumpur's nightfall deepens its sky and strengthens the city glow.
 */
export function ChapterBackdrop({ chapters, visibility }: AtmosphereProps) {
  const mesh = useRef<Mesh>(null);
  const weights = useRef<number[]>([]);
  const specs = useMemo(() => {
    const colours = (pick: (sky: Sky) => Tone) => chapters.map(({ sky }) => toneColor(pick(sky)));
    return {
      zenith: colours((sky) => sky.zenith),
      horizon: colours((sky) => sky.horizon),
      ground: colours((sky) => sky.ground),
      glow: colours((sky) => sky.glow),
      direction: chapters.map(({ sky }) => new Vector3(...sky.glowDirection).normalize()),
      spread: chapters.map(({ sky }) => sky.glowSpread),
      vignette: chapters.map(({ sky }) => sky.vignette),
    };
  }, [chapters]);
  const resources = useMemo(() => {
    const geometry = new PlaneGeometry(2, 2);
    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      // Opaque and first (renderOrder -10), without depth: nothing is ever drawn under it.
      blending: NoBlending,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uOpacity: { value: 0 },
        uZenith: { value: new Color() },
        uHorizon: { value: new Color() },
        uGround: { value: new Color() },
        uGlow: { value: new Color() },
        uGlowDirection: { value: new Vector3(1, 0, 0) },
        uGlowSpread: { value: 4 },
        uVignette: { value: 0 },
      },
    });
    return { geometry, material };
  }, []);
  useEffect(
    () => () => {
      resources.geometry.dispose();
      resources.material.dispose();
    },
    [resources],
  );

  useFrame(() => {
    if (!mesh.current) return;
    // Per-frame scratch (no allocation): each chapter's share of the visible worlds.
    const shares = weights.current;
    shares.length = chapters.length;
    let total = 0;
    for (let index = 0; index < shares.length; index += 1) {
      const weight = level(visibility[index]);
      shares[index] = weight;
      total += weight;
    }
    mesh.current.visible = total > 0.001;
    if (!mesh.current.visible) return;
    for (let index = 0; index < shares.length; index += 1) {
      shares[index] = (shares[index] ?? 0) / total;
    }
    const u = (mesh.current.material as ShaderMaterial).uniforms;
    blend(u.uZenith!.value as Color, specs.zenith, shares);
    blend(u.uHorizon!.value as Color, specs.horizon, shares);
    blend(u.uGround!.value as Color, specs.ground, shares);
    blend(u.uGlow!.value as Color, specs.glow, shares);
    const direction = (u.uGlowDirection!.value as Vector3).set(0, 0, 0);
    let spread = 0;
    let vignette = 0;
    shares.forEach((w, index) => {
      direction.addScaledVector(specs.direction[index]!, w);
      spread += specs.spread[index]! * w;
      vignette += specs.vignette[index]! * w;
    });
    direction.normalize();
    // Nightfall (Phase 7C): 0 at dusk (the approved frame), 1 at night.
    const night = (shares[KL_INDEX] ?? 0) * ENVIRONMENTAL_MOTION.uniforms.kl.value.w;
    if (night > 0) {
      (u.uZenith!.value as Color).multiplyScalar(1 - 0.35 * night);
      (u.uHorizon!.value as Color).multiplyScalar(1 - 0.3 * night);
      (u.uGlow!.value as Color).multiplyScalar(1 + 0.5 * night);
    }
    u.uGlowSpread!.value = spread;
    u.uVignette!.value = vignette;
    u.uOpacity!.value = Math.min(1, total);
  }, -1);

  return (
    <mesh
      ref={mesh}
      geometry={resources.geometry}
      material={resources.material}
      frustumCulled={false}
      renderOrder={-10}
      visible={false}
      userData={{ [PREPARE_KEY]: 'shared' }}
    />
  );
}
