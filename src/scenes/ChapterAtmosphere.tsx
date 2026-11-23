/**
 * Cinematic lighting and atmosphere (Phase 6I.1): the shared scene lights and one soft
 * backdrop, both following the chapter worlds' visibility (the Phase 6H handover).
 *
 * - ChapterLights: one ambient and one directional light whose colour, intensity and
 *   direction blend each visible chapter's rig. Whenever no chapter world is visible
 *   (the hero, the threshold, the 6H thread-only moments and the epilogue) they are
 *   exactly the pre-6I.1 lights, so the thread and the arcade are lit as before.
 * - ChapterBackdrop: one full-screen quad behind everything (renderOrder -10, no depth),
 *   a chapter-coloured glow and a gentle edge falloff in the chapter's own darker colour,
 *   faded with the chapter's visibility. Hidden, so not drawn, while no world is visible.
 *
 * Both update only inside frames the stage already renders (frameloop "demand"); neither
 * requests frames of its own.
 */
import { PREPARE_KEY } from './chapterPreparation.ts';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  Color,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  type AmbientLight,
  type DirectionalLight,
  type Mesh,
} from 'three';
import type { ChapterAtmosphere } from '../content/atmosphere.ts';
import { viewportComposition } from '../engine/cameraPath.ts';
import { blendLights, toneColor, type OpacityUniform } from './stageMaterials.ts';

export interface AtmosphereProps {
  /** Each chapter's atmosphere, in the same order as its visibility. */
  chapters: readonly ChapterAtmosphere[];
  visibility: readonly OpacityUniform[];
}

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

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const fragmentShader = /* glsl */ `
uniform float uOpacity;
uniform vec3 uGlow;
uniform vec2 uCentre;
uniform float uRadius;
uniform float uStrength;
uniform vec3 uShade;
uniform float uVignette;
uniform float uAspect;
varying vec2 vUv;
void main() {
  vec2 d = (vUv - uCentre) * vec2(uAspect, 1.0);
  float glow = exp(-dot(d, d) / (uRadius * uRadius)) * uStrength;
  vec2 e = (vUv - 0.5) * vec2(1.0, 1.15);
  float edge = smoothstep(0.3, 0.85, length(e)) * uVignette;
  float alpha = clamp(glow + edge * (1.0 - glow), 0.0, 1.0);
  vec3 colour = (uGlow * glow + uShade * edge * (1.0 - glow)) / max(alpha, 1e-4);
  gl_FragColor = vec4(colour, alpha * uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function ChapterBackdrop({ chapters, visibility }: AtmosphereProps) {
  const mesh = useRef<Mesh>(null);
  const specs = useMemo(
    () =>
      chapters.map(({ backdrop }) => ({
        ...backdrop,
        glowColour: toneColor(backdrop.glow),
        shadeColour: toneColor(backdrop.shade),
      })),
    [chapters],
  );
  const resources = useMemo(() => {
    const geometry = new PlaneGeometry(2, 2);
    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uOpacity: { value: 0 },
        uGlow: { value: new Color() },
        uCentre: { value: new Vector2() },
        uRadius: { value: 1 },
        uStrength: { value: 0 },
        uShade: { value: new Color() },
        uVignette: { value: 0 },
        uAspect: { value: 1 },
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

  useFrame(({ size }) => {
    if (!mesh.current) return;
    const weights = specs.map((_, index) => level(visibility[index]));
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    mesh.current.visible = total > 0.001;
    if (!mesh.current.visible) return;
    // Portrait screens move the glow (and may soften it) with the camera composition.
    const k = viewportComposition();
    const u = (mesh.current.material as ShaderMaterial).uniforms;
    const glow = (u.uGlow!.value as Color).setRGB(0, 0, 0);
    const shade = (u.uShade!.value as Color).setRGB(0, 0, 0);
    let x = 0;
    let y = 0;
    let radius = 0;
    let strength = 0;
    let vignette = 0;
    specs.forEach((spec, index) => {
      const w = (weights[index] ?? 0) / total;
      if (w === 0) return;
      glow.add(spec.glowColour.clone().multiplyScalar(w));
      shade.add(spec.shadeColour.clone().multiplyScalar(w));
      const [dx, dy] = spec.centre.desktop;
      const [px, py] = spec.centre.portrait;
      x += (dx + (px - dx) * k) * w;
      // The centre is given from the top of the screen; uv runs from the bottom.
      y += (1 - (dy + (py - dy) * k)) * w;
      radius += spec.radius * w;
      strength +=
        (spec.strength.desktop + (spec.strength.portrait - spec.strength.desktop) * k) * w;
      vignette += spec.vignette * w;
    });
    (u.uCentre!.value as Vector2).set(x, y);
    u.uRadius!.value = radius;
    u.uStrength!.value = strength;
    u.uVignette!.value = vignette;
    u.uOpacity!.value = Math.min(1, total);
    u.uAspect!.value = size.width / Math.max(1, size.height);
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
