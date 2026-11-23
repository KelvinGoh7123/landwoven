/**
 * Penang (Chapter 01) environment: a short George Town shophouse street that the woven
 * thread runs down. See content/penang.ts for the layout, materials and references.
 *
 * Everything is built once per visit from two unit shapes, a box and a pitched-roof
 * prism, drawn as two instanced meshes that share one material. Each instance carries
 * its colour and a surface type (plaster, louvred or boarded timber, terracotta tile,
 * floor tile) that streetMaterial.ts turns into procedural detail, so the façades gain
 * material character without textures. Each mesh has a depth-only pre-pass, so the whole
 * street costs four draw calls. Nothing is rebuilt while scrolling: the camera moves,
 * and the street's opacity follows scroll progress through the same fade uniforms as the
 * thread. It loads as its own chunk and disposes its GPU resources on unmount.
 */
import { PREPARE_KEY } from '../chapterPreparation.ts';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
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
import {
  PENANG_STREET,
  shophouseCharacter,
  type ShophouseRow,
  type ToneMix,
} from '../../content/penang.ts';
import type { QualitySettings } from '../../engine/quality.ts';
import { colors, type ColorToken } from '../../styles/tokens.ts';
import { penangFeatures, type FeatureHighlight } from '../../content/heritage.ts';
import { featureStore } from '../../engine/featureStore.ts';
import {
  createOpacityUniform,
  withFade,
  type FadeUniform,
  type OpacityUniform,
} from '../stageMaterials.ts';
import { streetSurfaces, SURFACE, type Surface } from './streetMaterial.ts';

/** A placed unit shape: centre (base centre for prisms), size, colour and surface. */
interface Part {
  position: [number, number, number];
  size: [number, number, number];
  color: Color;
  surface: Surface;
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

const S = PENANG_STREET;
const CH = S.character;

/** Shader index of each feature highlight (see streetMaterial.ts). */
const HIGHLIGHT_INDEX: Record<FeatureHighlight, number> = { walkway: 0, shutters: 1, materials: 2 };

/** The highlight for the heritage feature open in the DOM panel, or -1 for none. */
function featureHighlight(id: string | null) {
  const feature = penangFeatures.find((entry) => entry.id === id);
  return feature ? HIGHLIGHT_INDEX[feature.highlight] : -1;
}
const sky = new Color(colors[S.materials.sky]);

/** A palette mix, toned towards the dusk sky (by `S.dusk` plus `extraDusk`). */
function shade(tone: ToneMix, extraDusk = 0, lightness = 1) {
  return new Color(colors[tone.base])
    .lerp(new Color(colors[tone.toward]), tone.amount)
    .multiplyScalar(lightness)
    .lerp(sky, S.dusk + extraDusk);
}

const mixToward = (color: Color, token: ColorToken, amount: number) =>
  color.clone().lerp(new Color(colors[token]), amount);

/** Small deterministic variation in -1..1 for unit `index` (no randomness per visit). */
const vary = (index: number, step: number, period: number) =>
  ((index * step) % period) / ((period - 1) / 2) - 1;

/** Lays out every box and roof prism of the street for one detail level. */
function buildStreet(detail: QualitySettings['penang']) {
  const M = S.materials;
  const boxes: Part[] = [];
  const prisms: Part[] = [];
  const trim = shade(M.trim);
  const partyWall = shade(M.partyWall);
  const door = shade(M.door, -0.15);
  const floor = shade(M.floor, 0.1);
  const kerb = shade(M.kerb, 0.05);
  const { surround: s, pillar: p } = S;
  let index = 0;

  const placeRow = (row: ShophouseRow) => {
    // u: across the row, + towards the street, 0 on the upper façade line.
    const x = (u: number) => row.frontX + row.facing * u;
    const y = (height: number) => S.groundY + height;
    const box = (
      u: number,
      h: number,
      z: number,
      size: Part['size'],
      color: Color,
      surface: Surface = SURFACE.plaster,
    ) => boxes.push({ position: [x(u), y(h), z], size, color, surface });
    const prism = (
      u: number,
      h: number,
      z: number,
      size: Part['size'],
      color: Color,
      surface: Surface,
    ) => prisms.push({ position: [x(u), y(h), z], size, color, surface });
    const pillar = (z: number) => {
      box(-p / 2, S.groundStorey / 2, z, [p, S.groundStorey, p], trim);
      if (detail.facadeDetail) {
        // A plain square cap under the beam and a base block: no carved brackets.
        box(-p / 2, S.groundStorey - 0.018, z, [p + 0.03, 0.036, p + 0.03], trim);
        box(-p / 2, 0.03, z, [p + 0.022, 0.06, p + 0.022], trim);
      }
    };
    const gable = (z: number, top: number) =>
      prism(
        -S.depth / 2,
        top,
        z,
        [S.depth + 0.03, S.roof.rise + 0.04, 0.045],
        partyWall,
        SURFACE.plaster,
      );

    let z0 = row.startZ;
    let lastTop = 0;
    row.units.forEach((unit, position) => {
      const w = unit.width;
      const zMid = z0 - w / 2;
      const top = S.groundStorey + (unit.storeys - 1) * S.upperStorey;
      const upper = top - S.groundStorey;
      const back = S.depth - S.walkwayDepth;
      // Architectural character (Phase 6I.3): neighbouring units always differ.
      const { tone, front, shutter: shutterTone } = shophouseCharacter(index, unit);
      const lightness = 1 + CH.lightness * vary(index, 37, 9);
      const wall = shade(tone, 0, lightness);
      // Fake the walkway's shade: the recessed ground floor is darker than the façade.
      const shaded = shade(tone, 0.3, lightness);
      const roofShift = vary(index, 5, 7);
      const roof = mixToward(
        shade(M.roof),
        roofShift > 0 ? M.roofLight : M.roofDark,
        0.12 * Math.abs(roofShift),
      );
      const shutter = shade(shutterTone, -0.15);
      const isEnd = position === 0;

      // Masses: upper storeys flush with the pillar line, ground floor set back.
      box(-S.depth / 2, S.groundStorey + upper / 2, zMid, [S.depth, upper, w], wall);
      box(-S.walkwayDepth - back / 2, S.groundStorey / 2, zMid, [back, S.groundStorey, w], shaded);
      pillar(z0);

      if (front === 'parapet') {
        // A plain parapet over the cornice hides the front of the roof, with a raised
        // panel at its centre.
        const { height, panel, panelShare } = CH.parapet;
        box(-0.02, top + height / 2, zMid, [0.05, height, w], wall);
        box(0, top + height + 0.005, zMid, [0.08, 0.03, w + 0.02], trim);
        box(-0.02, top + height + panel / 2, zMid, [0.05, panel, w * panelShare], wall);
        box(0, top + height + panel + 0.005, zMid, [0.07, 0.02, w * panelShare + 0.04], trim);
      } else if (front === 'pilasters') {
        // Pilasters between the bays of the upper storeys, with simple capitals.
        for (let k = 1; k < unit.bays; k += 1) {
          const zk = z0 - k * (w / unit.bays);
          box(0.012, S.groundStorey + upper / 2, zk, [0.03, upper, 0.035], trim);
          box(0.018, top - 0.07, zk, [0.045, 0.03, 0.05], trim);
        }
      }

      // Terracotta roof, ridge parallel to the street, eaves overhanging front and back.
      prism(
        -S.depth / 2,
        top,
        zMid,
        [S.depth + S.roof.eave * 2, S.roof.rise, w - 0.02],
        roof,
        SURFACE.tile,
      );
      if (isEnd) {
        // Exposed end of the row: a full firebreak gable standing proud of the roof and
        // its eaves, in weathered plain lime wash like the party walls.
        prism(
          -S.depth / 2,
          top,
          z0 - 0.025,
          [S.depth + S.roof.eave * 2 + 0.03, S.roof.rise + 0.06, 0.07],
          partyWall,
          SURFACE.plaster,
        );
        // Lime-wash skin on the exposed party wall; the front corner keeps the façade colour.
        const skin = 0.008;
        const skinDepth = S.depth - 0.05;
        box(
          -0.05 - skinDepth / 2,
          S.groundStorey + upper / 2,
          z0 + skin / 2,
          [skinDepth, upper, skin],
          partyWall,
        );
        box(
          -S.walkwayDepth - back / 2,
          S.groundStorey / 2,
          z0 + skin / 2,
          [back, S.groundStorey, skin],
          shade(M.partyWall, 0.2),
        );
      } else {
        gable(z0, top);
      }

      // Upper windows: louvred timber shutters in plain plaster surrounds.
      const bayWidth = w / unit.bays;
      const windowWidth = bayWidth * S.window.widthShare;
      for (let storey = 1; storey < unit.storeys; storey += 1) {
        const sill = S.groundStorey + (storey - 1) * S.upperStorey + S.window.sill;
        const h = sill + S.window.height / 2;
        for (let bay = 0; bay < unit.bays; bay += 1) {
          const zc = z0 - (bay + 0.5) * bayWidth;
          const leafSize: Part['size'] = [0.016, S.window.height, windowWidth / 2 - 0.006];
          if (detail.shutterLeaves === 2) {
            box(0.012, h, zc + windowWidth / 4, leafSize, shutter, SURFACE.louvre);
            box(0.012, h, zc - windowWidth / 4, leafSize, shutter, SURFACE.louvre);
          } else {
            box(0.012, h, zc, [0.016, S.window.height, windowWidth], shutter, SURFACE.louvre);
          }
          // A louvred fanlight vent over the window (Phase 6I.3).
          box(
            0.01,
            sill + S.window.height + CH.fanlight.gap,
            zc,
            [0.014, CH.fanlight.height, windowWidth],
            door,
            SURFACE.louvre,
          );
          if (detail.facadeDetail) {
            box(0.005, h, zc, [0.01, S.window.height + s * 2, windowWidth + s * 2], trim);
            box(0.016, sill - s - 0.01, zc, [0.032, 0.02, windowWidth + s * 2 + 0.024], trim);
          }
        }
      }

      // Entry: a boarded timber door in the recessed shopfront (every tier).
      const doorWidth = w * S.door.widthShare;
      const shopFront = -S.walkwayDepth;
      box(
        shopFront + 0.008,
        S.door.height / 2,
        zMid,
        [0.016, S.door.height, doorWidth],
        door,
        SURFACE.boards,
      );

      if (detail.facadeDetail) {
        // String course over the walkway, cornice under the eave, pilaster on the party
        // wall, and a timber fascia board along the eave.
        box(0.008, S.groundStorey + 0.022, zMid, [0.05, 0.045, w], trim);
        box(0.018, top - 0.032, zMid, [0.07, 0.065, w], trim);
        box(0.01, S.groundStorey + upper / 2, z0, [0.04, upper, 0.06], trim);
        box(S.roof.eave - 0.008, top - 0.012, zMid, [0.014, 0.03, w - 0.02], door, SURFACE.boards);
        if (isEnd) {
          // The mouldings return a short way along the exposed wall, framed by a corner
          // pilaster, and a plinth protects its base. No openings: it is a party wall.
          const returnLength = 0.42;
          box(0.053 - returnLength / 2, top - 0.032, z0, [returnLength, 0.065, 0.07], trim);
          box(
            0.033 - returnLength / 2,
            S.groundStorey + 0.022,
            z0,
            [returnLength, 0.045, 0.05],
            trim,
          );
          box(-0.03, S.groundStorey + upper / 2, z0 + 0.012, [0.08, upper, 0.024], trim);
          box(-S.walkwayDepth - back / 2, 0.06, z0 + 0.012, [back, 0.12, 0.024], shaded);
        }
      }

      if (detail.streetDetail) {
        // Shop windows either side of the door, closed by solid boarded timber shutters
        // (under the five-foot way they are solid, not louvred: SAP fig. D3.1), a plaster
        // door surround, the
        // clay-tiled walkway floor with a granite kerb, and a ridge cap.
        const shopWidth = w * S.shopWindow.widthShare;
        const shopH = S.shopWindow.sill + S.shopWindow.height / 2;
        for (const side of [-1, 1]) {
          const zc = zMid + side * (w / 4 + doorWidth / 4);
          box(
            shopFront + 0.008,
            shopH,
            zc,
            [0.016, S.shopWindow.height, shopWidth],
            shutter,
            SURFACE.boards,
          );
          box(
            shopFront + 0.012,
            S.shopWindow.sill - 0.01,
            zc,
            [0.024, 0.02, shopWidth + 0.03],
            trim,
          );
        }
        box(
          shopFront + 0.004,
          (S.door.height + s) / 2,
          zMid,
          [0.008, S.door.height + s, doorWidth + s * 2],
          trim,
        );
        box(
          -S.walkwayDepth / 2 + 0.01,
          0.02,
          zMid,
          [S.walkwayDepth + 0.02, 0.04, w],
          floor,
          SURFACE.floor,
        );
        box(0, 0.025, zMid, [0.04, 0.05, w], kerb);
        prism(
          -S.depth / 2,
          top + S.roof.rise - 0.012,
          zMid,
          [0.07, 0.03, w - 0.02],
          mixToward(roof, M.roofDark, 0.25),
          SURFACE.tile,
        );
      }

      z0 -= w;
      lastTop = top;
      index += 1;
    });
    // Closing pillar and gable at the far end of the row (it faces away from the camera).
    pillar(z0);
    gable(z0, lastTop);
  };

  S.rows.forEach(placeRow);

  // The street between the rows (Phase 6I.3): the road, its top just below the kerbs,
  // and a shallow drain along each kerb.
  const R = S.road;
  const [x0, x1] = R.x;
  const [zNear, zFar] = R.z;
  const length = zNear - zFar;
  const zCentre = (zNear + zFar) / 2;
  boxes.push({
    position: [(x0 + x1) / 2, S.groundY - 0.012, zCentre],
    size: [x1 - x0, 0.02, length],
    // Lifted, because street level keeps a cool, low dusk shade (streetMaterial.ts): the
    // road sits just under the backdrop, so its edges dissolve.
    color: shade(R.tone, 0.25, R.lift),
    surface: SURFACE.plaster,
  });
  for (const x of [x0 + R.drainWidth / 2 + 0.02, x1 - R.drainWidth / 2 - 0.02]) {
    boxes.push({
      position: [x, S.groundY - 0.0015, zCentre],
      size: [R.drainWidth, 0.002, length],
      color: shade(R.drain),
      surface: SURFACE.plaster,
    });
  }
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
    const { boxes, prisms } = buildStreet({ shutterLeaves, facadeDetail, streetDetail });
    // Box geometry is centred; prisms sit on their base. One material for both.
    const box = new BoxGeometry();
    const prism = prismGeometry();
    const material = new MeshStandardMaterial({
      roughness: 0.92,
      metalness: 0,
      transparent: true,
      opacity: S.opacity,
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
