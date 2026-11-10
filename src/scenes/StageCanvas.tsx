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
 * Depth: the thread fades out with distance from the camera (and very close to it) in
 * the fragment shader, so the far thread dissolves into whichever chapter palette is
 * behind the transparent canvas instead of converging behind the headings. Colours come
 * from tokens.ts.
 */
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import {
  CatmullRomCurve3,
  Quaternion,
  Vector3,
  Vector4,
  type PerspectiveCamera,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import {
  BRAID,
  cameraPoses,
  FADE,
  KNOT_DEPTHS,
  THREAD_DEPTH,
  threadPoint,
} from '../content/cameraPath.ts';
import { frameForAspect, sampleCamera } from '../engine/cameraPath.ts';
import { scrollStore } from '../engine/scrollStore.ts';
import { colors } from '../styles/tokens.ts';

export interface StageCanvasProps {
  reducedMotion: boolean;
  onReady: () => void;
  onFail: () => void;
}

/** Fade distances from the camera: x→y fades in (near), z→w fades out (far). */
type FadeUniform = { value: Vector4 };

const UP = new Vector3(0, 1, 0);
const toVector = ([x, y, z]: readonly [number, number, number]) => new Vector3(x, y, z);

function tangentAt(z: number) {
  return toVector(threadPoint(z - 0.01))
    .sub(toVector(threadPoint(z)))
    .normalize();
}

/** Adds the distance fade to a standard material (vViewPosition is built in). */
function withFade(fade: FadeUniform) {
  return (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uFade = fade;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec4 uFade;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float fadeDistance = length(vViewPosition);
        diffuseColor.a *= smoothstep(uFade.x, uFade.y, fadeDistance)
          * (1.0 - smoothstep(uFade.z, uFade.w, fadeDistance));`,
      );
  };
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

function Thread({ fade }: { fade: FadeUniform }) {
  const plies = useMemo(
    () =>
      Array.from({ length: BRAID.strands }, (_, index) =>
        plyCurve((index / BRAID.strands) * Math.PI * 2),
      ),
    [],
  );
  const segments = Math.round((THREAD_DEPTH.start - THREAD_DEPTH.end) / BRAID.step) * 2;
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
            <tubeGeometry args={[curve, segments, BRAID.strandRadius, 5, false]} />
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
          <torusKnotGeometry args={[0.1, 0.016, 96, 6, 2, 3]} />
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

/**
 * Applies the sampled pose whenever scroll progress changes. It reads the store
 * imperatively (no React state per scroll event) and requests a single frame only when
 * the pose actually changed. Framing (FOV and lens shift) is applied before a frame
 * renders whenever the viewport size changes.
 */
function CameraRig({ reducedMotion, fade }: { reducedMotion: boolean; fade: FadeUniform }) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const invalidate = useThree((state) => state.invalidate);
  const framedSize = useRef('');

  useLayoutEffect(() => {
    let lastKey = '';
    const apply = () => {
      const pose = sampleCamera(scrollStore.getProgress(), cameraPoses, {
        discrete: reducedMotion,
      });
      if (pose.key === lastKey) return;
      lastKey = pose.key;
      camera.position.set(...pose.position);
      camera.lookAt(...pose.target);
      const focus = camera.position.distanceTo(toVector(pose.target));
      fade.value.set(
        focus * FADE.near[0],
        focus * FADE.near[1],
        focus * FADE.far[0],
        focus * FADE.far[1],
      );
      invalidate();
    };
    apply();
    return scrollStore.subscribeProgress(apply);
  }, [camera, invalidate, reducedMotion, fade]);

  useFrame((state) => {
    const { size } = state;
    const key = `${size.width}x${size.height}`;
    if (key === framedSize.current || size.height === 0) return;
    framedSize.current = key;
    const { fov, shiftX, shiftY } = frameForAspect(size.width / size.height);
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

export default function StageCanvas({ reducedMotion, onReady, onFail }: StageCanvasProps) {
  const fade = useMemo<FadeUniform>(() => ({ value: new Vector4(0.8, 2.6, 20, 32) }), []);

  return (
    <Canvas
      className="stage__canvas"
      frameloop="demand"
      dpr={[1, 1.5]} // Cap pixel density for mobile GPUs and battery.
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
      <ambientLight intensity={0.7} />
      <directionalLight position={[3, 6, 4]} intensity={1.4} />
      <CameraRig reducedMotion={reducedMotion} fade={fade} />
      <Thread fade={fade} />
    </Canvas>
  );
}
