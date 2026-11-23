import { renderHook } from '@testing-library/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { measureMilestones, sectionProgress, useScrollTracking } from './useScrollTracking.ts';

const sections = [
  { id: 'hero', top: 0, height: 800 },
  { id: 'penang', top: 800, height: 1200 },
  { id: 'perak', top: 2000, height: 1000 },
];

describe('sectionProgress', () => {
  it('maps the reference line to section index + fraction through that section', () => {
    expect(sectionProgress(400, sections)).toEqual({ progress: 0.5, sectionId: 'hero' });
    expect(sectionProgress(800, sections)).toEqual({ progress: 1, sectionId: 'penang' });
    expect(sectionProgress(1400, sections)).toEqual({ progress: 1.5, sectionId: 'penang' });
    expect(sectionProgress(2999, sections).sectionId).toBe('perak');
  });

  it('is the same going forward and in reverse (a pure function of position)', () => {
    const lines = [100, 900, 1700, 2500, 2900];
    const forward = lines.map((line) => sectionProgress(line, sections));
    const reverse = [...lines].reverse().map((line) => sectionProgress(line, sections));
    expect(reverse.reverse()).toEqual(forward);
  });

  it('clamps above the first and below the last section', () => {
    expect(sectionProgress(-50, sections)).toEqual({ progress: 0, sectionId: 'hero' });
    expect(sectionProgress(5000, sections)).toEqual({ progress: 3, sectionId: 'perak' });
    expect(sectionProgress(0, [])).toEqual({ progress: 0, sectionId: null });
  });
});

describe('useScrollTracking re-measuring', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('refreshes its own trigger (never the global refresh) once when a section height changes in place, and stops observing on unmount', async () => {
    let report: ResizeObserverCallback = () => {};
    const disconnect = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: ResizeObserverCallback) {
          report = callback;
        }
        observe() {}
        unobserve() {}
        disconnect = disconnect;
      },
    );
    document.body.innerHTML = '<section id="a"></section><section id="b"></section>';
    const section = document.getElementById('a') as HTMLElement;
    let height = 400;
    section.getBoundingClientRect = () => ({ top: 0, height }) as DOMRect;
    // Only the hook's own trigger re-measures: the global refresh() scrolls the page to 0
    // and back, which halts a smooth scroll in flight.
    const globalRefresh = vi.spyOn(ScrollTrigger, 'refresh');
    const create = ScrollTrigger.create.bind(ScrollTrigger);
    let refresh: ReturnType<typeof vi.fn<() => void>> | undefined;
    vi.spyOn(ScrollTrigger, 'create').mockImplementation((vars) => {
      const trigger = create(vars);
      refresh = vi.fn<() => void>();
      trigger.refresh = refresh;
      return trigger;
    });
    const { unmount } = renderHook(() => useScrollTracking(['a', 'b']));
    const resized = () =>
      report([{ target: section } as unknown as ResizeObserverEntry], {} as ResizeObserver);
    const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

    resized(); // the observer's first report: same height as measured
    await nextFrame();
    expect(refresh).toBeDefined();
    expect(refresh).not.toHaveBeenCalled();

    height = 900; // a panel opened inside the section
    resized();
    resized();
    await nextFrame();
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(globalRefresh).not.toHaveBeenCalled();

    unmount();
    expect(disconnect).toHaveBeenCalled();
  });
});

describe('measureMilestones (Phase 7A)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('measures nothing (one shared empty record) while no camera station needs a milestone', () => {
    expect(measureMilestones([], sections, [])).toBe(measureMilestones([], sections, []));
    expect(measureMilestones([], sections, [])).toEqual({});
  });

  it("maps each element's top through section progress and the camera timeline", () => {
    const beat = document.createElement('div');
    beat.id = 'beat-2';
    document.body.append(beat);
    vi.spyOn(beat, 'getBoundingClientRect').mockReturnValue({ top: 1100 } as DOMRect);
    // Plain section progress (no portrait timeline): 800 + 1200 × 0.25 → 1.25.
    expect(measureMilestones(['beat-2', 'missing'], sections, [])).toEqual({ 'beat-2': 1.25 });
    // With a timeline the milestone follows the camera's own progress at that line.
    const knots = [
      [0, 0],
      [1000, 1.5],
      [3000, 3],
    ] as const;
    expect(measureMilestones(['beat-2'], sections, knots)['beat-2']).toBeCloseTo(1.575, 10);
  });

  it('measures a point part-way down an element (`id@offset`, Phase 7B)', () => {
    const passage = document.createElement('div');
    passage.id = 'passage';
    document.body.append(passage);
    vi.spyOn(passage, 'getBoundingClientRect').mockReturnValue({
      top: 1000,
      height: 400,
    } as DOMRect);
    // 1000 + 0.75 × 400 = 1300, i.e. 500 of section 1's 1200 → 1 + 500 / 1200.
    const found = measureMilestones(['passage@0.75', 'passage'], sections, []);
    expect(found['passage@0.75']).toBeCloseTo(1 + 500 / 1200, 12);
    expect(found['passage']).toBeCloseTo(1 + 200 / 1200, 12);
  });
});
