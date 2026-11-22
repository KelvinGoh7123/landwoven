/**
 * The real-time 3D stage. Lazy-loaded by Stage.tsx so three.js and React Three Fiber
 * stay out of the initial bundle.
 *
 * One continuous woven gold thread (three plies twisted around a meandering centre line)
 * runs away from the viewer along -z, with a small torus knot around it for each chapter.
 * CameraRig moves the camera along the journey from scrollStore. Nothing animates by
 * itself: the frame loop is "demand", so a frame is drawn only when the camera pose
 * changes (or on resize).
 *
 * Light: ChapterLights and ChapterBackdrop (Phase 6I.1) follow the chapter worlds'
 * visibility, and fall back to the original lights whenever no world is visible.
 *
 * Depth: the thread fades out with distance from the camera (and very close to it) in
 * the fragment shader, so the far thread dissolves into whichever chapter palette is
 * behind the transparent canvas instead of converging behind the headings. Colours come
 * from tokens.ts.
 */
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  CatmullRomCurve3,
  Quaternion,
  TubeGeometry,
  Vector3,
  Vector4,
  type Group,
  type PerspectiveCamera,
} from 'three';
import { KL_ATMOSPHERE, PENANG_ATMOSPHERE, PERAK_ATMOSPHERE } from '../content/atmosphere.ts';
import { BRAID, KNOT_DEPTHS, THREAD_DEPTH, THRESHOLD, threadPoint } from '../content/cameraPath.ts';
import {
  frameForAspect,
  klVisibility,
  penangVisibility,
  perakVisibility,
  posesForComposition,
  sampleCamera,
  thresholdVisibility,
  viewportComposition,
} from '../engine/cameraPath.ts';
import type { QualitySettings } from '../engine/quality.ts';
import { scrollStore } from '../engine/scrollStore.ts';
import { colors } from '../styles/tokens.ts';
import { ChapterBackdrop, ChapterLights } from './ChapterAtmosphere.tsx';
import {
  createOpacityUniform,
  withFade,
  type FadeUniform,
  type OpacityUniform,
} from './stageMaterials.ts';

/** Chapter lighting and atmosphere (Phase 6I.1), in the order of their visibilities. */
const ATMOSPHERES = [PENANG_ATMOSPHERE, PERAK_ATMOSPHERE, KL_ATMOSPHERE] as const;

// Chapter environments are their own chunks, loaded once the stage is up.
const PenangStreet = lazy(() => import('./penang/PenangStreet.tsx'));
const PerakLandscape = lazy(() => import('./perak/PerakLandscape.tsx'));
const KualaLumpurCity = lazy(() => import('./kuala-lumpur/KualaLumpurCity.tsx'));

export interface StageCanvasProps {
  reducedMotion: boolean;
  /** Rendering detail for the selected quality tier (fixed for the visit). */
  quality: QualitySettings;
  onReady: () => void;
  onFail: () => void;
}

const UP = new Vector3(0, 1, 0);
const toVector = ([x, y, z]: readonly [number, number, number]) => new Vector3(x, y, z);

function tangentAt(z: number) {
  return toVector(threadPoint(z - 0.01))
    .sub(toVector(threadPoint(z)))
    .normalize();
}

/** One ply: a helix of radius BRAID.radius around the centre line, offset by `phase`. */
function plyCurve(phase: number) {
  const points: Vector3[] = [];
  for (let z = THREAD_DEPTH.start; z >= THREAD_DEPTH.end; z -= BRAID.step) {
    const centre = toVector(threadPoint(z));
    const tangent = tangentAt(z);
    const side = new Vector3().crossVectors(tangent, UP).normalize();
    const normal = new Vector3().crossVectors(side, tangent);
    const angle = z * BRAID.twist + phase;
    points.push(
      centre
        .addScaledVector(side, Math.cos(angle) * BRAID.radius)
        .addScaledVector(normal, Math.sin(angle) * BRAID.radius),
    );
  }
  return new CatmullRomCurve3(points, false, 'centripetal');
}

function Thread({ fade, detail }: { fade: FadeUniform; detail: QualitySettings }) {
  const plies = useMemo(
    () =>
      Array.from({ length: BRAID.strands }, (_, index) =>
        plyCurve((index / BRAID.strands) * Math.PI * 2),
      ),
    [],
  );
  const samples = Math.round((THREAD_DEPTH.start - THREAD_DEPTH.end) / BRAID.step);
  const segments = Math.round(samples * detail.thread.segmentsPerSample);
  const knots = useMemo(
    () =>
      Object.values(KNOT_DEPTHS).map((z) => ({
        position: toVector(threadPoint(z)),
        // Torus knots are built around +z; align that axis with the thread.
        quaternion: new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), tangentAt(z)),
      })),
    [],
  );
  const onBeforeCompile = useMemo(() => withFade(fade), [fade]);

  return (
    <group>
      {plies.map((curve, index) => {
        // One ply in the brighter gold so the twist reads as woven, not as one tube.
        const color = index === 0 ? colors['thread-gold-bright'] : colors['thread-gold'];
        return (
          <mesh key={index}>
            <tubeGeometry
              args={[curve, segments, BRAID.strandRadius, detail.thread.radialSegments, false]}
            />
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={0.5}
              roughness={0.45}
              metalness={0.15}
              transparent
              onBeforeCompile={onBeforeCompile}
            />
          </mesh>
        );
      })}
      {knots.map(({ position, quaternion }, index) => (
        <mesh key={index} position={position} quaternion={quaternion}>
          <torusKnotGeometry
            args={[0.1, 0.016, detail.knot.tubularSegments, detail.knot.radialSegments, 2, 3]}
          />
          <meshStandardMaterial
            color={colors['thread-gold-bright']}
            emissive={colors['thread-gold-bright']}
            emissiveIntensity={0.6}
            roughness={0.4}
            metalness={0.15}
            transparent
            onBeforeCompile={onBeforeCompile}
          />
        </mesh>
      ))}
    </group>
  );
}

/** One arch outline in its own plane: two pillars joined by a semicircle (y up, z = 0). */
function archCurve() {
  const { width, pillarHeight } = THRESHOLD;
  const half = width / 2;
  const points: Vector3[] = [];
  for (let y = 0; y < pillarHeight; y += 0.1) points.push(new Vector3(-half, y, 0));
  for (let step = 0; step <= 24; step += 1) {
    const angle = Math.PI - (step / 24) * Math.PI;
    points.push(new Vector3(Math.cos(angle) * half, pillarHeight + Math.sin(angle) * half, 0));
  }
  for (let y = pillarHeight - 0.1; y >= 0; y -= 0.1) points.push(new Vector3(half, y, 0));
  return new CatmullRomCurve3(points, false, 'centripetal');
}

/**
 * Hero → Penang threshold: a short arcade of thin arches the thread runs through. It is
 * revealed by the same depth fade as the thread, so it emerges as the camera approaches
 * and dissolves as the camera passes through it.
 */
function Threshold({
  fade,
  opacity,
  detail,
}: {
  fade: FadeUniform;
  opacity: OpacityUniform;
  detail: QualitySettings;
}) {
  const group = useRef<Group>(null);
  // Skip the draw calls entirely while the arcade is invisible (most of the journey).
  useFrame(() => {
    if (group.current) group.current.visible = opacity.value > 0.001;
  });
  // One geometry shared by every arch; disposed explicitly because it is passed as a prop.
  const { tubularSegments, radialSegments } = detail.arch;
  const geometry = useMemo(
    () =>
      new TubeGeometry(archCurve(), tubularSegments, THRESHOLD.tubeRadius, radialSegments, false),
    [tubularSegments, radialSegments],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  const arches = useMemo(
    () =>
      THRESHOLD.depths.map((z) => {
        const [x, y] = threadPoint(z);
        const tangent = tangentAt(z);
        return {
          position: new Vector3(x, y - THRESHOLD.baseOffset, z),
          // Face the arch along the thread so the thread passes square through it.
          rotationY: Math.atan2(-tangent.x, -tangent.z),
        };
      }),
    [],
  );
  const onBeforeCompile = useMemo(() => withFade(fade, opacity), [fade, opacity]);

  return (
    <group ref={group} visible={false}>
      {arches.map(({ position, rotationY }, index) => (
        <mesh key={index} geometry={geometry} position={position} rotation={[0, rotationY, 0]}>
          <meshStandardMaterial
            color={colors['pg-ochre']}
            emissive={colors['pg-ochre']}
            emissiveIntensity={0.3}
            roughness={0.6}
            metalness={0.05}
            transparent
            onBeforeCompile={onBeforeCompile}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Applies the sampled pose whenever scroll progress changes. It reads the store
 * imperatively (no React state per scroll event) and requests a single frame only when
 * the pose actually changed. Framing (FOV and lens shift) is applied before a frame
 * renders whenever the viewport size changes.
 */
function CameraRig({
  reducedMotion,
  fade,
  threshold,
  penang,
  perak,
  kl,
}: {
  reducedMotion: boolean;
  fade: FadeUniform;
  threshold: OpacityUniform;
  penang: OpacityUniform;
  perak: OpacityUniform;
  kl: OpacityUniform;
}) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const invalidate = useThree((state) => state.invalidate);
  const framedSize = useRef('');

  const reapply = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    let lastKey = '';
    const apply = () => {
      // Reduced motion follows the section (no flights); otherwise the camera timeline,
      // which on portrait screens reaches each chapter as it opens (cameraTimeline.ts).
      const section = scrollStore.getProgress();
      const progress = reducedMotion ? section : scrollStore.getCameraProgress();
      const composition = viewportComposition();
      const pose = sampleCamera(progress, posesForComposition(composition), {
        discrete: reducedMotion,
      });
      // The worlds hand over around each palette change (Phase 6H), timed by the reading
      // line, so they can change while the camera holds still.
      const state = {
        camera: progress,
        section,
        line: scrollStore.getLine(),
        layout: scrollStore.getLayout(),
        composition,
      };
      const visibility = [
        thresholdVisibility(progress, reducedMotion, composition),
        penangVisibility(state, reducedMotion),
        perakVisibility(state, reducedMotion),
        klVisibility(state, reducedMotion),
      ] as const;
      const key = `${pose.key}@${composition}|${visibility.map((v) => v.toFixed(4)).join()}`;
      if (key === lastKey) return;
      lastKey = key;
      camera.position.set(...pose.position);
      camera.lookAt(...pose.target);
      fade.value.set(...pose.fade);
      threshold.set(visibility[0]);
      penang.set(visibility[1]);
      perak.set(visibility[2]);
      kl.set(visibility[3]);
      invalidate();
    };
    apply();
    reapply.current = apply;
    return scrollStore.subscribeProgress(apply);
  }, [camera, invalidate, reducedMotion, fade, threshold, penang, perak, kl]);

  useFrame((state) => {
    const { size } = state;
    const key = `${size.width}x${size.height}`;
    if (key === framedSize.current || size.height === 0) return;
    framedSize.current = key;
    // A new aspect may also change the pose (portrait establishing compositions).
    reapply.current();
    const { fov, shiftX, shiftY } = frameForAspect(size.width / size.height, viewportComposition());
    const lens = state.camera as PerspectiveCamera;
    lens.fov = fov;
    // A negative offset moves the rendered window left/up, so the subject moves right/down.
    lens.setViewOffset(
      size.width,
      size.height,
      -shiftX * size.width,
      -shiftY * size.height,
      size.width,
      size.height,
    );
  });

  return null;
}

export default function StageCanvas({ reducedMotion, quality, onReady, onFail }: StageCanvasProps) {
  const fade = useMemo<FadeUniform>(() => ({ value: new Vector4(0.8, 2.6, 20, 32) }), []);
  const threshold = useMemo(() => createOpacityUniform(), []);
  const penang = useMemo(() => createOpacityUniform(), []);
  const perak = useMemo(() => createOpacityUniform(), []);
  const kl = useMemo(() => createOpacityUniform(), []);
  const worlds = useMemo(() => [penang, perak, kl], [penang, perak, kl]);

  return (
    <Canvas
      className="stage__canvas"
      frameloop="demand"
      dpr={[1, quality.dprCap]} // Cap pixel density by tier, for GPUs and battery.
      camera={{ fov: 36, near: 0.1, far: 90 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'default' }}
      tabIndex={-1}
      // R3F's wrapper sets pointer-events: auto inline; the stage must never take input.
      style={{ pointerEvents: 'none' }}
      onCreated={({ gl }) => {
        gl.domElement.setAttribute('aria-hidden', 'true');
        gl.domElement.tabIndex = -1;
        gl.domElement.addEventListener(
          'webglcontextlost',
          (event) => {
            event.preventDefault();
            onFail();
          },
          { once: true },
        );
        onReady();
      }}
    >
      <ChapterLights chapters={ATMOSPHERES} visibility={worlds} />
      <ChapterBackdrop chapters={ATMOSPHERES} visibility={worlds} />
      <CameraRig
        reducedMotion={reducedMotion}
        fade={fade}
        threshold={threshold}
        penang={penang}
        perak={perak}
        kl={kl}
      />
      <Thread fade={fade} detail={quality} />
      <Threshold fade={fade} opacity={threshold} detail={quality} />
      <Suspense fallback={null}>
        <PenangStreet fade={fade} opacity={penang} detail={quality} />
      </Suspense>
      <Suspense fallback={null}>
        <PerakLandscape opacity={perak} detail={quality} />
      </Suspense>
      <Suspense fallback={null}>
        <KualaLumpurCity opacity={kl} detail={quality} />
      </Suspense>
    </Canvas>
  );
}
