/**
 * Stage (PROJECT_PLAN.md §1.2): the fixed decorative layer behind the DOM story.
 *
 * - It's hidden from assistive technology, never focusable and never intercepts pointer
 *   input (`.stage { pointer-events: none }`). All readable content stays in the DOM.
 * - The 3D canvas (StageCanvas) is lazy-loaded only when WebGL is available, so three.js
 *   never blocks the initial render, and browsers without WebGL never download it.
 * - `data-state` is `loading` → `ready`, or `fallback` (no WebGL, chunk/render error, or
 *   context loss). The fallback is a static CSS/SVG thread, so the page looks intentional
 *   without 3D.
 */
import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
import { useMotionPreference } from '../app/MotionPreference.tsx';
import { supportsWebGL } from '../lib/webgl.ts';

const StageCanvas = lazy(() => import('./StageCanvas.tsx'));

type StageState = 'loading' | 'ready' | 'fallback';

/** Turns a failed chunk load or a render/WebGL error into the static fallback. */
class StageErrorBoundary extends Component<{ onError: () => void; children: ReactNode }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch() {
    this.props.onError();
  }

  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

function StaticThread() {
  return (
    <svg className="stage__fallback" viewBox="0 0 1600 900" preserveAspectRatio="none">
      <path
        d="M-20 700 C 200 640, 400 760, 600 700 S 1000 640, 1200 700 S 1500 760, 1620 690"
        fill="none"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function Stage() {
  const [state, setState] = useState<StageState>(() => (supportsWebGL() ? 'loading' : 'fallback'));
  const { reducedMotion } = useMotionPreference();
  const fail = () => setState('fallback');

  return (
    <div className="stage" aria-hidden="true" data-testid="stage" data-state={state}>
      {state === 'fallback' ? (
        <StaticThread />
      ) : (
        <StageErrorBoundary onError={fail}>
          <Suspense fallback={null}>
            <StageCanvas
              reducedMotion={reducedMotion}
              onReady={() => setState('ready')}
              onFail={fail}
            />
          </Suspense>
        </StageErrorBoundary>
      )}
    </div>
  );
}
