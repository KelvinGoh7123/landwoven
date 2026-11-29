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
 * The opening (Phase 6I.2, threadOpening.ts): on wide screens the hero's SVG thread is
 * handed to this thread at one joining point; the thread draws on from it once, with one
 * travelling glint, then the Stage renders on demand again.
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
import { colors, durations } from '../styles/tokens.ts';
import { openingStart, shouldPlayOpening } from '../components/story/openingSequence.ts';
import { ChapterBackdrop, ChapterLights } from './ChapterAtmosphere.tsx';
import { findTargets, idleSchedule, PREPARE_KEY, startPreparation } from './chapterPreparation.ts';
import { ENVIRONMENTAL_MOTION, klNightfall } from './environmentalMotion.ts';
import {
  createOpacityUniform,
  withFade,
  type FadeUniform,
  type OpacityUniform,
} from './stageMaterials.ts';
import {
  createThreadOpeningUniforms,
  DRAWN,
  FREE,
  handoverAt,
  measureJoin,
  shouldDrawOn,
  startOpeningDriver,
  withThreadOpening,
  type ThreadOpeningUniforms,
} from './threadOpening.ts';

/** Wide screens: the Stage shows on the hero and takes over the hero's SVG thread. */
const WIDE_QUERY = '(width >= 64rem)';
const isWide = () =>
  typeof window.matchMedia === 'function' && window.matchMedia(WIDE_QUERY).matches;
/** The free thread, hidden (narrowing on the hero: see CameraRig). */
const HIDDEN_ON_HERO = { ...FREE, show: 0 };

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

function Thread({
  fade,
  opening,
  detail,
}: {
  fade: FadeUniform;
  opening: ThreadOpeningUniforms;
  detail: QualitySettings;
}) {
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
  // The distance fade, then the opening (each ply tapers around its own centre line).
  const compile = useMemo(() => {
    const faded = withFade(fade);
    const forPly = (phase: number | null) => {
      const opened = withThreadOpening(opening, phase);
      return (shader: Parameters<typeof faded>[0]) => {
        faded(shader);
        opened(shader);
      };
    };
    return {
      plies: Array.from({ length: BRAID.strands }, (_, index) =>
        forPly((index / BRAID.strands) * Math.PI * 2),
      ),
      knot: forPly(null),
    };
  }, [fade, opening]);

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
              onBeforeCompile={compile.plies[index]!}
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
            onBeforeCompile={compile.knot}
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
    <group ref={group} visible={false} userData={{ [PREPARE_KEY]: 'shared' }}>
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
  environmentalMotion,
  cameraTravel,
  fade,
  threshold,
  penang,
  perak,
  kl,
  opening,
}: {
  reducedMotion: boolean;
  /** The tier allows environmental motion (QualitySettings). */
  environmentalMotion: boolean;
  /** The tier travels through chapter stations (QualitySettings, Phase 7A). */
  cameraTravel: boolean;
  fade: FadeUniform;
  threshold: OpacityUniform;
  penang: OpacityUniform;
  perak: OpacityUniform;
  kl: OpacityUniform;
  opening: ThreadOpeningUniforms;
}) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const invalidate = useThree((state) => state.invalidate);
  const canvas = useThree((state) => state.gl.domElement);
  const framedSize = useRef('');
  const size = useRef({ width: 0, height: 0 });

  const reapply = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    let lastKey = '';
    // Narrowing from a wide screen on the hero (a rotation, a resized window): the hero
    // hides the Stage below 64rem with a fade (layout.css), so while that fade runs the
    // thread is not shown, rather than seen re-posing across the hero.
    let wasWide = isWide();
    let narrowedAt = Number.NEGATIVE_INFINITY;
    let restore = 0;
    let shownJoined = false;
    /** The lens: framing for the aspect, plus the opening's shift onto the SVG thread. */
    const frame = (dx = 0, dy = 0) => {
      const { width, height } = size.current;
      if (height === 0) return;
      const { fov, shiftX, shiftY } = frameForAspect(width / height, viewportComposition());
      camera.fov = fov;
      // A negative offset moves the rendered window left/up, so the subject moves right/down.
      camera.setViewOffset(
        width,
        height,
        -shiftX * width - dx,
        -shiftY * height - dy,
        width,
        height,
      );
    };
    const apply = (force = false) => {
      // Reduced motion follows the section (no flights); otherwise the camera timeline,
      // which on portrait screens reaches each chapter as it opens (cameraTimeline.ts).
      const section = scrollStore.getProgress();
      const progress = reducedMotion ? section : scrollStore.getCameraProgress();
      const composition = viewportComposition();
      // Phase 7A: stations are held at measured story milestones; tiers without camera
      // travel (and reduced motion) hold each chapter's primary viewpoint.
      const pose = sampleCamera(progress, posesForComposition(composition), {
        discrete: reducedMotion,
        // Phase 7B: on desktop, reduced motion cuts to a chapter's `still` stations.
        stills: cameraTravel && composition === 0,
        travel: cameraTravel,
        milestones: scrollStore.getLayout()?.milestones,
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
      // The opening (Phase 6I.2): on wide screens, while the hero is in view, the thread
      // joins the SVG thread, which moves with the page.
      const scrolled = window.scrollY / Math.max(1, window.innerHeight);
      const wide = isWide();
      if (wasWide && !wide) {
        narrowedAt = performance.now();
        window.clearTimeout(restore);
        restore = window.setTimeout(() => apply(true), durations.cinematic);
      }
      wasWide = wide;
      const narrowing =
        performance.now() - narrowedAt < durations.cinematic &&
        document.documentElement.dataset.palette === 'opening';
      const handover = wide ? handoverAt(scrolled) : narrowing ? HIDDEN_ON_HERO : FREE;
      const { hold } = handover;
      const free = hold === 0 && handover.show === 1;
      // Environmental motion (Phase 6I.4): scroll-tied treatments follow the reading phase,
      // and redraw only while their world is visible; Perak's moment plays once. Kuala
      // Lumpur's nightfall (Phase 7C) follows the camera's progress towards the skyline.
      const motion = ENVIRONMENTAL_MOTION.update(
        {
          section,
          visibility: { penang: visibility[1], perak: visibility[2], kl: visibility[3] },
          enabled: environmentalMotion && !reducedMotion,
          nightfall: klNightfall(progress, scrollStore.getLayout()?.milestones),
        },
        invalidate,
      );
      const key = `${pose.key}@${composition}|${visibility.map((v) => v.toFixed(4)).join()}|${
        free ? 'free' : window.scrollY
      }|${motion}`;
      if (key === lastKey && !force) return;
      lastKey = key;
      camera.position.set(...pose.position);
      camera.lookAt(...pose.target);
      fade.value.set(...pose.fade);
      frame();
      const artwork = hold > 0 ? document.querySelector('svg.first-thread') : null;
      const join = artwork ? measureJoin(camera, size.current, artwork) : null;
      if (join) {
        opening.joinZ.value = join.joinZ;
        frame(join.dx * hold, join.dy * hold);
      }
      opening.join.value = hold;
      opening.show.value = handover.show;
      // The SVG thread holds its fade for the join only while the joined thread is seen.
      const joined = hold > 0 && handover.show > 0.5;
      if (joined !== shownJoined) {
        shownJoined = joined;
        document.querySelector('svg.first-thread')?.toggleAttribute('data-joined', joined);
      }
      fade.value.z *= handover.far;
      fade.value.w *= handover.far;
      threshold.set(visibility[0]);
      penang.set(visibility[1]);
      perak.set(visibility[2]);
      kl.set(visibility[3]);
      // The nightfall as applied (Phase 8C.3D), for the production E2E to read: written
      // only when it changes, inside a redraw the scroll already caused.
      const night = ENVIRONMENTAL_MOTION.uniforms.kl.value.w.toFixed(3);
      if (canvas.dataset.klNightfall !== night) canvas.dataset.klNightfall = night;
      invalidate();
    };
    apply();
    reapply.current = () => apply(true);
    // The hero's layout can move the SVG thread without a scroll or resize (web fonts).
    const hero = document.querySelector('.hero__opening');
    const observer =
      hero && typeof ResizeObserver === 'function' ? new ResizeObserver(() => apply(true)) : null;
    if (hero) observer?.observe(hero);
    const unsubscribe = scrollStore.subscribeProgress(apply);
    return () => {
      window.clearTimeout(restore);
      document.querySelector('svg.first-thread')?.removeAttribute('data-joined');
      observer?.disconnect();
      unsubscribe();
    };
  }, [
    camera,
    canvas,
    invalidate,
    reducedMotion,
    environmentalMotion,
    cameraTravel,
    fade,
    threshold,
    penang,
    perak,
    kl,
    opening,
  ]);

  // A moment still playing as the Stage goes stops requesting frames.
  useEffect(() => () => ENVIRONMENTAL_MOTION.cancel(), []);

  useFrame((state) => {
    const { width, height } = state.size;
    const key = `${width}x${height}`;
    if (key === framedSize.current || height === 0) return;
    framedSize.current = key;
    size.current = { width, height };
    // A new size changes the framing, may change the pose (portrait establishing
    // compositions) and moves the hero's SVG thread.
    reapply.current();
  });

  return null;
}

/**
 * Plays the opening's draw-on and glint once on arrival (threadOpening.ts); otherwise, or
 * when motion is reduced part-way, the thread is simply drawn whole.
 */
function OpeningDriver({
  opening,
  reducedMotion,
}: {
  opening: ThreadOpeningUniforms;
  reducedMotion: boolean;
}) {
  const invalidate = useThree((state) => state.invalidate);
  const decided = useRef<boolean | null>(null);
  useEffect(() => {
    // Decided once, as the Stage first mounts: a later Motion change only ever ends it.
    decided.current ??= shouldDrawOn({
      sequence: shouldPlayOpening(),
      reducedMotion,
      wide: isWide(),
      scrollY: window.scrollY,
      now: performance.now(),
    });
    const play = decided.current && !reducedMotion;
    if (!play) decided.current = false;
    return startOpeningDriver(opening, invalidate, play, openingStart());
  }, [opening, invalidate, reducedMotion]);
  return null;
}

/**
 * Compiles each chapter's shader programs in idle time before its first visible frame
 * (Phase 7A, chapterPreparation.ts). Waits while the opening plays on an unscrolled hero
 * and while any world is part-way through a handover. Renders nothing.
 */
function ChapterPreparation({
  enabled,
  opening,
  opacities,
}: {
  enabled: boolean;
  opening: ThreadOpeningUniforms;
  opacities: readonly OpacityUniform[];
}) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    if (!enabled) return;
    const playing = () => opening.front.value !== DRAWN || opening.glintGain.value > 0;
    return startPreparation({
      targets: () => findTargets(scene),
      isBusy: () =>
        (playing() && window.scrollY < 1) ||
        opacities.some(({ value }) => value > 0.001 && value < 0.999),
      compile: (object) => gl.compileAsync(object, camera, scene),
      schedule: idleSchedule,
    });
  }, [enabled, gl, scene, camera, opening, opacities]);
  return null;
}

export default function StageCanvas({ reducedMotion, quality, onReady, onFail }: StageCanvasProps) {
  const fade = useMemo<FadeUniform>(() => ({ value: new Vector4(0.8, 2.6, 20, 32) }), []);
  const threshold = useMemo(() => createOpacityUniform(), []);
  const penang = useMemo(() => createOpacityUniform(), []);
  const perak = useMemo(() => createOpacityUniform(), []);
  const kl = useMemo(() => createOpacityUniform(), []);
  const worlds = useMemo(() => [penang, perak, kl], [penang, perak, kl]);
  const opening = useMemo(() => createThreadOpeningUniforms(), []);
  const handovers = useMemo(() => [threshold, penang, perak, kl], [threshold, penang, perak, kl]);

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
        environmentalMotion={quality.environmentalMotion}
        cameraTravel={quality.cameraTravel}
        fade={fade}
        threshold={threshold}
        penang={penang}
        perak={perak}
        kl={kl}
        opening={opening}
      />
      <OpeningDriver opening={opening} reducedMotion={reducedMotion} />
      <ChapterPreparation
        enabled={quality.prepareChapters}
        opening={opening}
        opacities={handovers}
      />
      <Thread fade={fade} opening={opening} detail={quality} />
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
