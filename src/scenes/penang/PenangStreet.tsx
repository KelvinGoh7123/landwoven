/**
 * Penang (Chapter 01) environment: a short George Town shophouse street that the woven
 * thread runs down. See content/penang.ts for the layout, materials and references.
 *
 * Everything is built once per visit (streetBuilder.ts) from three unit shapes, a box, a
 * pitched-roof prism and, since Phase 8C.4, an arched opening, drawn as three instanced
 * meshes that share one material. Each instance carries its colour and a surface type
 * (plaster, louvred or boarded timber, terracotta tile, floor tile, grille) that
 * streetMaterial.ts turns into procedural detail, so the façades gain material character
 * without textures. Each mesh has a depth-only pre-pass, so the whole street costs six
 * draw calls (four until Phase 8C.4). Nothing is rebuilt while scrolling: the camera moves,
 * and the street's opacity follows scroll progress through the same fade uniforms as the
 * thread. It loads as its own chunk and disposes its GPU resources on unmount.
 */
import { PREPARE_KEY } from '../chapterPreparation.ts';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  BufferGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type Group,
  type Material,
} from 'three';
import { PENANG_STREET } from '../../content/penang.ts';
import { penangFeatures, type FeatureHighlight } from '../../content/heritage.ts';
import { featureStore } from '../../engine/featureStore.ts';
import type { QualitySettings } from '../../engine/quality.ts';
import {
  createOpacityUniform,
  withFade,
  type FadeUniform,
  type OpacityUniform,
} from '../stageMaterials.ts';
import {
  ARCH_CROWN,
  archGeometry,
  archSegments,
  buildStreet,
  prismGeometry,
  type Part,
} from './streetBuilder.ts';
import { streetSurfaces } from './streetMaterial.ts';

/** Shader index of each feature highlight (see streetMaterial.ts). */
const HIGHLIGHT_INDEX: Record<FeatureHighlight, number> = { walkway: 0, shutters: 1, materials: 2 };

/** The highlight for the heritage feature open in the DOM panel, or -1 for none. */
function featureHighlight(id: string | null) {
  const feature = penangFeatures.find((entry) => entry.id === id);
  return feature ? HIGHLIGHT_INDEX[feature.highlight] : -1;
}

function instanced(geometry: BufferGeometry, material: Material, parts: Part[]) {
  const mesh = new InstancedMesh(geometry, material, parts.length);
  const matrix = new Matrix4();
  const identity = new Quaternion();
  parts.forEach(({ position, size, color }, index) => {
    matrix.compose(new Vector3(...position), identity, new Vector3(...size));
    mesh.setMatrixAt(index, matrix);
    mesh.setColorAt(index, color);
  });
  // Surface type per instance (the geometry is shared only with this mesh's depth pass).
  geometry.setAttribute(
    'aSurface',
    new InstancedBufferAttribute(
      Float32Array.from(parts, (part) => part.surface),
      1,
    ),
  );
  mesh.computeBoundingSphere();
  return mesh;
}

/**
 * A depth-only copy of an instanced mesh. The translucent street then shows only its
 * nearest surfaces, as one soft silhouette, instead of every box blending through the
 * ones behind it. Both passes draw after the thread (render order), so wherever a
 * building stands in front of the thread, the thread still shows through it, dimmed,
 * rather than being cut.
 */
function depthPass(source: InstancedMesh, material: Material) {
  const mesh = new InstancedMesh(source.geometry, material, source.count);
  mesh.instanceMatrix = source.instanceMatrix;
  mesh.boundingSphere = source.boundingSphere;
  mesh.renderOrder = 1;
  return mesh;
}

export default function PenangStreet({
  fade,
  opacity,
  detail,
}: {
  fade: FadeUniform;
  opacity: OpacityUniform;
  detail: QualitySettings;
}) {
  const group = useRef<Group>(null);
  const invalidate = useThree((state) => state.invalidate);
  const { shutterLeaves, facadeDetail, streetDetail } = detail.penang;
  const { cinematicRim } = detail;
  // Mirrors the heritage feature open in the DOM panel (a scalar uniform, set on change).
  const feature = useMemo(() => createOpacityUniform(featureHighlight(featureStore.get())), []);

  const street = useMemo(() => {
    const tier = { shutterLeaves, facadeDetail, streetDetail };
    const { boxes, prisms, arches } = buildStreet(tier);
    // Box geometry is centred; prisms and arches sit on their base. One material for all.
    const box = new BoxGeometry();
    const prism = prismGeometry();
    const arch = archGeometry(archSegments(tier), ARCH_CROWN);
    const material = new MeshStandardMaterial({
      roughness: 0.92,
      metalness: 0,
      transparent: true,
      opacity: PENANG_STREET.opacity,
    });
    material.onBeforeCompile = streetSurfaces(fade, opacity, feature);
    // Lighting detail follows the tier's façade detail: a compile-time define, so the
    // tiers differ only in shader work, never in passes.
    material.defines = {
      STREET_LIGHTING: streetDetail ? 2 : facadeDetail ? 1 : 0,
      CINEMATIC_RIM: cinematicRim ? 1 : 0,
    };
    // Writes depth only where the street is substantially visible, so faded-out parts
    // never hide the thread. Transparent, so it sorts after the thread.
    const depth = new MeshLambertMaterial({
      colorWrite: false,
      transparent: true,
      alphaTest: 0.35,
    });
    depth.onBeforeCompile = withFade(fade, opacity);
    const colour = [
      instanced(box, material, boxes),
      instanced(prism, material, prisms),
      instanced(arch, material, arches),
    ];
    colour.forEach((mesh) => (mesh.renderOrder = 2));
    return {
      meshes: [...colour.map((mesh) => depthPass(mesh, depth)), ...colour],
      dispose: () => {
        box.dispose();
        prism.dispose();
        arch.dispose();
        material.dispose();
        depth.dispose();
      },
    };
  }, [shutterLeaves, facadeDetail, streetDetail, cinematicRim, fade, opacity, feature]);

  useEffect(
    () => () => {
      street.meshes.forEach((mesh) => mesh.dispose());
      street.dispose();
    },
    [street],
  );
  // The chunk arrives after the first frames; draw once it is in the scene.
  useLayoutEffect(() => invalidate(), [street, invalidate]);
  // A chosen feature changes one uniform and requests a single frame: no animation.
  useEffect(
    () =>
      featureStore.subscribe(() => {
        feature.set(featureHighlight(featureStore.get()));
        invalidate();
      }),
    [feature, invalidate],
  );
  // Skip the draw calls whenever the street is fully faded out (most of the journey).
  useFrame(() => {
    if (group.current) group.current.visible = opacity.value > 0.001;
  });

  return (
    <group ref={group} visible={false} userData={{ [PREPARE_KEY]: 'penang' }}>
      {street.meshes.map((mesh, index) => (
        <primitive key={index} object={mesh} />
      ))}
    </group>
  );
}
