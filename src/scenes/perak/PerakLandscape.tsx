/**
 * Perak (Chapter 02) environment: a stylised river valley with forested ranges and
 * limestone massifs that the woven thread runs along (Step 4.1 blockout, Step 4.2
 * procedural geological surfaces). See content/perak.ts for the layout and references,
 * landscape.ts for the geometry and landscapeMaterial.ts for the surfaces.
 *
 * The whole landscape is one merged, vertex-coloured geometry, built once per visit and
 * tier, drawn with a depth-only pre-pass and a flat-shaded colour pass: two draw calls.
 * Like the Penang street it is a translucent silhouette: the pre-pass keeps only the
 * nearest surfaces, so the ranges read as layered shapes rather than blending through
 * each other, and both passes draw after the thread, so the thread shows through,
 * dimmed, wherever terrain stands in front of it. Its opacity follows scroll progress;
 * the camera, not the scene, moves. It loads as its own chunk and disposes its GPU
 * resources on unmount.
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
import { PERAK_LANDSCAPE } from '../../content/perak.ts';
import type { QualitySettings } from '../../engine/quality.ts';
import type { OpacityUniform } from '../stageMaterials.ts';
import { buildLandscape } from './landscape.ts';
import { withLandscapeSurfaces } from './landscapeMaterial.ts';

const L = PERAK_LANDSCAPE;
const f = (value: number) => value.toFixed(3);

/**
 * The landscape's own distance window (wider than the thread's, so the far ranges stay
 * in view) and the group opacity, applied to alpha.
 */
function withLandscapeFade(opacity: OpacityUniform) {
  const [near0, near1] = L.depth.near;
  const [far0, far1] = L.depth.far;
  return (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uOpacity = opacity;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uOpacity;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float landscapeDistance = length(vViewPosition);
        diffuseColor.a *= uOpacity
          * smoothstep(${f(near0)}, ${f(near1)}, landscapeDistance)
          * (1.0 - smoothstep(${f(far0)}, ${f(far1)}, landscapeDistance));`,
      );
  };
}

export default function PerakLandscape({
  opacity,
  detail,
}: {
  opacity: OpacityUniform;
  detail: QualitySettings;
}) {
  const group = useRef<Group>(null);
  const invalidate = useThree((state) => state.invalidate);
  const { ridgeSegmentsPerUnit, ridgeRows, massifSides, massifRings, surfaceDetail } = detail.perak;
  const { cinematicRim } = detail;

  const landscape = useMemo(() => {
    const { geometry } = buildLandscape({
      ridgeSegmentsPerUnit,
      ridgeRows,
      massifSides,
      massifRings,
      surfaceDetail,
    });
    const fade = withLandscapeFade(opacity);
    const material = new MeshStandardMaterial({
      vertexColors: true,
      flatShading: true, // faceted, low-poly forms; silhouette over texture
      roughness: 1,
      metalness: 0,
      side: DoubleSide,
      transparent: true,
      opacity: L.opacity,
      // One pass for both faces: the depth pre-pass already keeps only the nearest
      // surface, so three's default back-then-front split for transparent DoubleSide
      // would only double the draw calls.
      forceSinglePass: true,
    });
    material.defines = { PERAK_DETAIL: surfaceDetail, CINEMATIC_RIM: cinematicRim ? 1 : 0 };
    material.onBeforeCompile = (shader) => {
      withLandscapeSurfaces(shader);
      fade(shader);
    };
    // Depth only, where the landscape is substantially visible (so faded parts never
    // hide the thread). Transparent, so it sorts after the thread.
    const depth = new MeshLambertMaterial({
      colorWrite: false,
      side: DoubleSide,
      transparent: true,
      alphaTest: 0.35,
      forceSinglePass: true,
    });
    depth.onBeforeCompile = fade;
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
  }, [
    ridgeSegmentsPerUnit,
    ridgeRows,
    massifSides,
    massifRings,
    surfaceDetail,
    cinematicRim,
    opacity,
  ]);

  useEffect(() => () => landscape.dispose(), [landscape]);
  // The chunk arrives after the first frames; draw once it is in the scene.
  useLayoutEffect(() => invalidate(), [landscape, invalidate]);
  // Skip the draw calls whenever the landscape is fully faded out (most of the journey).
  useFrame(() => {
    if (group.current) group.current.visible = opacity.value > 0.001;
  });

  return (
    <group ref={group} visible={false} userData={{ [PREPARE_KEY]: 'perak' }}>
      {landscape.meshes.map((mesh, index) => (
        <primitive key={index} object={mesh} />
      ))}
    </group>
  );
}
