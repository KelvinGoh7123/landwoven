/**
 * Penang (Chapter 01) environment, Step 3.1 blockout: a short shophouse street that the
 * woven thread runs down. See content/penang.ts for the layout and its references.
 *
 * Everything is built once per visit from two unit shapes, a box and a pitched-roof
 * prism, drawn as two instanced meshes that share one material (per-instance colour),
 * each with a depth-only pre-pass, so the whole street costs four draw calls. Nothing is rebuilt while scrolling: the camera
 * moves, and the street's opacity follows scroll progress through the same fade uniforms
 * as the thread. It loads as its own chunk and disposes its GPU resources on unmount.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type Group,
  type Material,
} from 'three';
import { PENANG_STREET, type ShophouseRow } from '../../content/penang.ts';
import type { QualitySettings } from '../../engine/quality.ts';
import { colors, type ColorToken } from '../../styles/tokens.ts';
import { withFade, type FadeUniform, type OpacityUniform } from '../stageMaterials.ts';

/** A placed unit shape: centre (base centre for prisms) and size in world units. */
interface Part {
  position: [number, number, number];
  size: [number, number, number];
  color: Color;
}

/** Unit prism: base -0.5..0.5 on x at y = 0, ridge at y = 1, along z -0.5..0.5. */
function prismGeometry() {
  const a0 = [-0.5, 0, -0.5];
  const a1 = [-0.5, 0, 0.5];
  const b0 = [0.5, 0, -0.5];
  const b1 = [0.5, 0, 0.5];
  const c0 = [0, 1, -0.5];
  const c1 = [0, 1, 0.5];
  const triangles = [
    [a1, b1, c1], // gable ends
    [a0, c0, b0],
    [a0, a1, c1], // roof slopes
    [a0, c1, c0],
    [b1, b0, c0],
    [b1, c0, c1],
    [a0, b0, b1], // soffit, seen from the walkway
    [a0, b1, a1],
  ];
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(triangles.flat(2), 3));
  geometry.computeVertexNormals(); // non-indexed, so normals stay flat
  return geometry;
}

const tint = (token: ColorToken, toward: ColorToken, amount: number) =>
  new Color(colors[token]).lerp(new Color(colors[toward]), amount);

/** Lays out every box and roof prism of the street for one detail level. */
function buildStreet(detail: QualitySettings['penang']) {
  const S = PENANG_STREET;
  const { sky } = S.colors;
  const boxes: Part[] = [];
  const prisms: Part[] = [];
  const trim = tint(S.colors.trim, sky, S.dusk + 0.05);
  const roof = tint(S.colors.roof, sky, S.dusk - 0.08);
  const shutter = tint(S.colors.shutter, sky, 0.1);
  const walkway = tint(S.colors.walkway, sky, 0.5);
  const door = tint(S.colors.door, sky, 0.2);

  const placeRow = (row: ShophouseRow) => {
    // u: across the row, + towards the street, 0 on the upper façade line.
    const x = (u: number) => row.frontX + row.facing * u;
    const y = (height: number) => S.groundY + height;
    const box = (u: number, h: number, z: number, size: Part['size'], color: Color) =>
      boxes.push({ position: [x(u), y(h), z], size, color });

    let z0 = row.startZ;
    let lastTop = 0;
    for (const unit of row.units) {
      const { width: w } = unit;
      const zMid = z0 - w / 2;
      const top = S.groundStorey + (unit.storeys - 1) * S.upperStorey;
      const tone = S.tones[unit.tone % S.tones.length] ?? 'paper';
      const wall = tint(tone, sky, S.dusk);
      // Fake the walkway's shade: the recessed ground floor is darker than the façade.
      const shaded = tint(tone, sky, S.dusk + 0.32);

      // Masses: upper storeys flush with the pillar line, ground floor set back.
      box(-S.depth / 2, (S.groundStorey + top) / 2, zMid, [S.depth, top - S.groundStorey, w], wall);
      const back = S.depth - S.walkwayDepth;
      box(-S.walkwayDepth - back / 2, S.groundStorey / 2, zMid, [back, S.groundStorey, w], shaded);
      // Square pillar on the party-wall line, carrying the upper façade over the walkway.
      box(-S.pillar / 2, S.groundStorey / 2, z0, [S.pillar, S.groundStorey, S.pillar], trim);

      // Pitched roof, ridge parallel to the street, eaves overhanging front and back.
      prisms.push({
        position: [x(-S.depth / 2), y(top), zMid],
        size: [S.depth + S.roof.eave * 2, S.roof.rise, w - 0.02],
        color: roof,
      });
      // Party wall rising as a gable between neighbours.
      prisms.push({
        position: [x(-S.depth / 2), y(top), z0],
        size: [S.depth + 0.03, S.roof.rise + 0.04, 0.045],
        color: trim,
      });

      // Upper windows: simple shuttered openings, one row per upper storey.
      const bayWidth = w / unit.bays;
      const windowWidth = bayWidth * S.window.widthShare;
      for (let storey = 1; storey < unit.storeys; storey += 1) {
        const sill = S.groundStorey + (storey - 1) * S.upperStorey + S.window.sill;
        for (let bay = 0; bay < unit.bays; bay += 1) {
          const zc = z0 - (bay + 0.5) * bayWidth;
          const h = sill + S.window.height / 2;
          if (detail.shutterLeaves === 2) {
            const leaf = windowWidth / 2 - 0.008;
            box(0.01, h, zc + windowWidth / 4, [0.02, S.window.height, leaf], shutter);
            box(0.01, h, zc - windowWidth / 4, [0.02, S.window.height, leaf], shutter);
          } else {
            box(0.01, h, zc, [0.02, S.window.height, windowWidth], shutter);
          }
        }
      }

      if (detail.mouldings) {
        // String course over the walkway, cornice under the eave, pilaster on the party wall.
        box(0.008, S.groundStorey + 0.025, zMid, [0.055, 0.05, w], trim);
        box(0.018, top - 0.035, zMid, [0.07, 0.07, w], trim);
        const upper = top - S.groundStorey;
        box(0.01, S.groundStorey + upper / 2, z0, [0.04, upper, 0.06], trim);
      }
      if (detail.walkwayDetail) {
        // Raised walkway floor and a plain timber door in the recessed shopfront.
        box(-S.walkwayDepth / 2 + 0.02, 0.025, zMid, [S.walkwayDepth + 0.04, 0.05, w], walkway);
        box(
          -S.walkwayDepth + 0.01,
          S.door.height / 2,
          zMid,
          [0.02, S.door.height, w * S.door.widthShare],
          door,
        );
      }

      z0 -= w;
      lastTop = top;
    }
    // Closing pillar and gable at the end of the row.
    box(-S.pillar / 2, S.groundStorey / 2, z0, [S.pillar, S.groundStorey, S.pillar], trim);
    prisms.push({
      position: [x(-S.depth / 2), y(lastTop), z0],
      size: [S.depth + 0.03, S.roof.rise + 0.04, 0.045],
      color: trim,
    });
  };

  PENANG_STREET.rows.forEach(placeRow);
  return { boxes, prisms };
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
  const { shutterLeaves, mouldings, walkwayDetail } = detail.penang;

  const street = useMemo(() => {
    const { boxes, prisms } = buildStreet({ shutterLeaves, mouldings, walkwayDetail });
    // Box geometry is centred; prisms sit on their base. One material for both.
    const box = new BoxGeometry();
    const prism = prismGeometry();
    const fadeShader = withFade(fade, opacity);
    const material = new MeshStandardMaterial({
      roughness: 0.92,
      metalness: 0,
      transparent: true,
      opacity: PENANG_STREET.opacity,
    });
    material.onBeforeCompile = fadeShader;
    // Writes depth only where the street is substantially visible, so faded-out parts
    // never hide the thread. Transparent, so it sorts after the thread.
    const depth = new MeshLambertMaterial({
      colorWrite: false,
      transparent: true,
      alphaTest: 0.35,
    });
    depth.onBeforeCompile = fadeShader;
    const colour = [instanced(box, material, boxes), instanced(prism, material, prisms)];
    colour.forEach((mesh) => (mesh.renderOrder = 2));
    return {
      meshes: [...colour.map((mesh) => depthPass(mesh, depth)), ...colour],
      dispose: () => {
        box.dispose();
        prism.dispose();
        material.dispose();
        depth.dispose();
      },
    };
  }, [shutterLeaves, mouldings, walkwayDetail, fade, opacity]);

  useEffect(
    () => () => {
      street.meshes.forEach((mesh) => mesh.dispose());
      street.dispose();
    },
    [street],
  );
  // The chunk arrives after the first frames; draw once it is in the scene.
  useLayoutEffect(() => invalidate(), [street, invalidate]);
  // Skip both draw calls whenever the street is fully faded out (most of the journey).
  useFrame(() => {
    if (group.current) group.current.visible = opacity.value > 0.001;
  });

  return (
    <group ref={group} visible={false}>
      {street.meshes.map((mesh, index) => (
        <primitive key={index} object={mesh} />
      ))}
    </group>
  );
}
