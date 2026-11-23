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
 * - `data-quality` names the rendering tier (engine/quality.ts) whenever 3D is in use. It
 *   is chosen once per visit and only affects pixel density and geometry detail.
 */
import { Component, lazy, Suspense, useLayoutEffect, useState, type ReactNode } from 'react';
import { applyCameraTravel } from '../app/cameraTravel.ts';
import { useMotionPreference } from '../app/MotionPreference.tsx';
import {
  QUALITY,
  readDeviceCapabilities,
  readQualityOverride,
  selectQualityTier,
  type QualityTier,
} from '../engine/quality.ts';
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
  // Decided once per visit. Without WebGL 2 (none, or WebGL 1 only) the static fallback
  // is used and the 3D chunk is never requested; the tier, and any ?quality= override,
  // only applies once WebGL 2 is confirmed.
  const [{ state: initialState, tier }] = useState<{
    state: StageState;
    tier: QualityTier | null;
  }>(() =>
    supportsWebGL()
      ? {
          state: 'loading',
          tier: selectQualityTier(
            readDeviceCapabilities(),
            readQualityOverride(window.location.search),
          ),
        }
      : { state: 'fallback', tier: null },
  );
  const [state, setState] = useState<StageState>(initialState);
  const { reducedMotion } = useMotionPreference();
  const fail = () => setState('fallback');
  // Phase 7B: the camera passages take their height only while the camera can travel.
  // Decided before the first paint, so a deep link lands on the final layout.
  const travel =
    state !== 'fallback' && tier !== null && QUALITY[tier].cameraTravel && !reducedMotion;
  useLayoutEffect(() => {
    applyCameraTravel(travel);
  }, [travel]);
  useLayoutEffect(() => () => applyCameraTravel(false), []);

  return (
    <div
      className="stage"
      aria-hidden="true"
      data-testid="stage"
      data-state={state}
      data-quality={state === 'fallback' || tier === null ? undefined : tier}
    >
      {state === 'fallback' || tier === null ? (
        <StaticThread />
      ) : (
        <StageErrorBoundary onError={fail}>
          <Suspense fallback={null}>
            <StageCanvas
              reducedMotion={reducedMotion}
              quality={QUALITY[tier]}
              onReady={() => setState('ready')}
              onFail={fail}
            />
          </Suspense>
        </StageErrorBoundary>
      )}
    </div>
  );
}
