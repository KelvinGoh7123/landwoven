/**
 * Kuala Lumpur (Chapter 03) environment (Phase 5 Steps 5.1–5.2): a small group of Malay
 * village houses beside the thread, with a modern skyline rising beyond them. See
 * content/kualaLumpur.ts for the layout and references, city.ts for the geometry and
 * cityMaterial.ts for the procedural materials (colour pass only).
 *
 * Like the Perak valley, the whole city is one merged geometry, built once per visit and
 * tier, drawn with a depth-only pre-pass and a flat-shaded colour pass: two draw calls.
 * It is a translucent silhouette: the pre-pass keeps only the nearest surfaces, so the
 * buildings read as solid masses rather than blending through each other, and both
 * passes draw after the thread, so the thread shows through, dimmed, wherever a
 * building stands in front of it. Vertex alpha fades the village ground and the tower
 * feet into the night. Its opacity follows scroll progress; the camera, not the scene,
 * moves. It loads as its own chunk and disposes its GPU resources on unmount.
 */
import { PREPARE_KEY } from '../chapterPreparation.ts';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  DoubleSide,
  Mesh,
  MeshLambertMaterial,
  MeshStandardMaterial,
  type Group,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import { KL_CITY } from '../../content/kualaLumpur.ts';
import type { QualitySettings } from '../../engine/quality.ts';
import type { OpacityUniform } from '../stageMaterials.ts';
import { buildCity } from './city.ts';
import { withCitySurfaces, withPalmStir } from './cityMaterial.ts';

const f = (value: number) => value.toFixed(3);

/**
 * The city's own distance window (wider than the thread's, so the skyline stays in view)
 * and the group opacity, applied to alpha after the vertex colour (and its alpha).
 */
function withCityFade(opacity: OpacityUniform) {
  const [near0, near1] = KL_CITY.depth.near;
  const [far0, far1] = KL_CITY.depth.far;
  return (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uOpacity = opacity;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uOpacity;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float cityDistance = length(vViewPosition);
        diffuseColor.a *= uOpacity
          * smoothstep(${f(near0)}, ${f(near1)}, cityDistance)
          * (1.0 - smoothstep(${f(far0)}, ${f(far1)}, cityDistance));`,
      );
  };
}

export default function KualaLumpurCity({
  opacity,
  detail,
}: {
  opacity: OpacityUniform;
  detail: QualitySettings;
}) {
  const group = useRef<Group>(null);
  const invalidate = useThree((state) => state.invalidate);
  const { houseDetail, towerDetail, groundSegments, treeSides, surfaceDetail } = detail.kualaLumpur;
  const { cinematicRim } = detail;

  const city = useMemo(() => {
    const { geometry } = buildCity({ houseDetail, towerDetail, groundSegments, treeSides });
    const fade = withCityFade(opacity);
    const material = new MeshStandardMaterial({
      vertexColors: true,
      flatShading: true, // faceted masses; silhouette over texture
      roughness: 1,
      metalness: 0,
      side: DoubleSide,
      transparent: true,
      opacity: KL_CITY.opacity,
      // One pass for both faces (see PerakLandscape): the depth pre-pass already keeps
      // only the nearest surface.
      forceSinglePass: true,
    });
    material.defines = { KL_DETAIL: surfaceDetail, CINEMATIC_RIM: cinematicRim ? 1 : 0 };
    material.onBeforeCompile = (shader) => {
      withCitySurfaces(shader);
      fade(shader);
      withPalmStir(false)(shader);
    };
    // Depth only, where the city is substantially visible (vertex alpha included, so the
    // faded ground and tower feet never hide the thread). Transparent, so it sorts after
    // the thread.
    const depth = new MeshLambertMaterial({
      vertexColors: true,
      colorWrite: false,
      side: DoubleSide,
      transparent: true,
      alphaTest: 0.35,
      forceSinglePass: true,
    });
    depth.onBeforeCompile = (shader) => {
      fade(shader);
      withPalmStir(true)(shader);
    };
    const depthMesh = new Mesh(geometry, depth);
    depthMesh.renderOrder = 1;
    const colourMesh = new Mesh(geometry, material);
    colourMesh.renderOrder = 2;
    return {
      meshes: [depthMesh, colourMesh],
      dispose: () => {
        geometry.dispose();
        material.dispose();
        depth.dispose();
      },
    };
  }, [houseDetail, towerDetail, groundSegments, treeSides, surfaceDetail, cinematicRim, opacity]);

  useEffect(() => () => city.dispose(), [city]);
  // The chunk arrives after the first frames; draw once it is in the scene.
  useLayoutEffect(() => invalidate(), [city, invalidate]);
  // Skip the draw calls whenever the city is fully faded out (most of the journey).
  useFrame(() => {
    if (group.current) group.current.visible = opacity.value > 0.001;
  });

  return (
    <group ref={group} visible={false} userData={{ [PREPARE_KEY]: 'kuala-lumpur' }}>
      {city.meshes.map((mesh, index) => (
        <primitive key={index} object={mesh} />
      ))}
    </group>
  );
}
