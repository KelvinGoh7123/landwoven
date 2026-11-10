import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MotionPreferenceProvider } from '../app/MotionPreference.tsx';
import { Stage } from './Stage.tsx';

describe('Stage WebGL support', () => {
  afterEach(() => vi.restoreAllMocks());

  it('uses the static fallback on a WebGL 1-only browser, even with a quality override', () => {
    // three.js r187 needs WebGL 2: offer only a WebGL 1 context.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((type: string) =>
      type === 'webgl'
        ? ({ getExtension: () => null } as unknown as WebGLRenderingContext)
        : null) as typeof HTMLCanvasElement.prototype.getContext);
    window.history.replaceState(null, '', '?quality=high');

    render(
      <MotionPreferenceProvider>
        <Stage />
      </MotionPreferenceProvider>,
    );

    const stage = screen.getByTestId('stage');
    expect(stage).toHaveAttribute('data-state', 'fallback');
    expect(stage).not.toHaveAttribute('data-quality');
    expect(stage.querySelector('canvas')).toBeNull();
    window.history.replaceState(null, '', window.location.pathname);
  });
});
