/**
 * The real-time 3D stage (Phase 2 Step 2.1). Lazy-loaded by Stage.tsx so three.js and
 * React Three Fiber stay out of the initial bundle.
 *
 * Foundation scene only: a procedural gold thread weaving across the lower viewport with
 * three knots for the chapters, under a static camera. Nothing animates, and the frame
 * loop is "demand", so a frame is drawn only on mount and resize. Colours come from
 * tokens.ts; the canvas is transparent, so the chapter palette on <html> shows through.
 */
import { Canvas } from '@react-three/fiber';
import { useMemo } from 'react';
import { CatmullRomCurve3, Vector3 } from 'three';
import { colors } from '../styles/tokens.ts';

export interface StageCanvasProps {
  onReady: () => void;
  onFail: () => void;
}

/** Over-under weave: the thread rises and dips like a weft crossing warp threads. */
function useThreadCurve() {
  return useMemo(() => {
    const points: Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const x = -9 + i * (18 / 16);
      points.push(new Vector3(x, -1.9 + Math.sin(i * 0.9) * 0.35, Math.cos(i * 1.8) * 0.3));
    }
    return new CatmullRomCurve3(points, false, 'centripetal');
  }, []);
}

function Thread() {
  const curve = useThreadCurve();
  // Knots for the three chapters, sitting on the thread.
  const knots = useMemo(() => [0.3, 0.5, 0.7].map((t) => curve.getPointAt(t)), [curve]);

  return (
    <group>
      <mesh>
        <tubeGeometry args={[curve, 256, 0.018, 8, false]} />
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
          <octahedronGeometry args={[0.07, 0]} />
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

export default function StageCanvas({ onReady, onFail }: StageCanvasProps) {
  return (
    <Canvas
      className="stage__canvas"
      frameloop="demand"
      dpr={[1, 1.5]} // Cap pixel density for mobile GPUs and battery.
      camera={{ position: [0, 0, 8], fov: 40, near: 0.1, far: 50 }}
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
      <Thread />
    </Canvas>
  );
}
