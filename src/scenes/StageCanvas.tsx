/**
 * The real-time 3D stage. Lazy-loaded by Stage.tsx so three.js and React Three Fiber
 * stay out of the initial bundle.
 *
 * A procedural gold thread runs away from the viewer along -z with a knot for each
 * chapter. CameraRig moves the camera along the journey from scrollStore. Nothing animates
 * by itself: the frame loop is "demand", so a frame is drawn only when the camera pose
 * changes (or on resize). Colours come from tokens.ts; the canvas is transparent, so
 * the chapter palette on <html> shows through.
 */
import { Canvas, useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo } from 'react';
import { CatmullRomCurve3, Vector3 } from 'three';
import { cameraPoses, KNOT_DEPTHS, THREAD_DEPTH, threadPoint } from '../content/cameraPath.ts';
import { sampleCamera } from '../engine/cameraPath.ts';
import { scrollStore } from '../engine/scrollStore.ts';
import { colors } from '../styles/tokens.ts';

export interface StageCanvasProps {
  reducedMotion: boolean;
  onReady: () => void;
  onFail: () => void;
}

const toVector = ([x, y, z]: readonly [number, number, number]) => new Vector3(x, y, z);

function Thread() {
  const curve = useMemo(() => {
    const points: Vector3[] = [];
    for (let z = THREAD_DEPTH.start; z >= THREAD_DEPTH.end; z -= 1)
      points.push(toVector(threadPoint(z)));
    return new CatmullRomCurve3(points, false, 'centripetal');
  }, []);
  const knots = useMemo(() => Object.values(KNOT_DEPTHS).map((z) => toVector(threadPoint(z))), []);

  return (
    <group>
      <mesh>
        <tubeGeometry args={[curve, 512, 0.03, 8, false]} />
        <meshStandardMaterial
          color={colors['thread-gold']}
          emissive={colors['thread-gold']}
          emissiveIntensity={0.6}
          roughness={0.45}
          metalness={0.3}
        />
      </mesh>
      {knots.map((point, index) => (
        <mesh key={index} position={point} rotation={[0, 0, Math.PI / 4]}>
          <octahedronGeometry args={[0.12, 0]} />
          <meshStandardMaterial
            color={colors['thread-gold-bright']}
            emissive={colors['thread-gold-bright']}
            emissiveIntensity={0.5}
            roughness={0.4}
            metalness={0.2}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Applies the sampled pose whenever scroll progress changes. It reads the store
 * imperatively (no React state per scroll event) and requests a single frame only when
 * the pose actually changed.
 */
function CameraRig({ reducedMotion }: { reducedMotion: boolean }) {
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);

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
      invalidate();
    };
    apply();
    return scrollStore.subscribeProgress(apply);
  }, [camera, invalidate, reducedMotion]);

  return null;
}

export default function StageCanvas({ reducedMotion, onReady, onFail }: StageCanvasProps) {
  return (
    <Canvas
      className="stage__canvas"
      frameloop="demand"
      dpr={[1, 1.5]} // Cap pixel density for mobile GPUs and battery.
      camera={{ fov: 40, near: 0.1, far: 80 }}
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
      <ambientLight intensity={0.8} />
      <directionalLight position={[3, 4, 6]} intensity={1.2} />
      <CameraRig reducedMotion={reducedMotion} />
      <Thread />
    </Canvas>
  );
}
