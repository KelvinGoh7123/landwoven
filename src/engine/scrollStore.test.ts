import { afterEach, describe, expect, it, vi } from 'vitest';
import { scrollStore } from './scrollStore.ts';

describe('scrollStore', () => {
  afterEach(() => {
    scrollStore.publish(0, null);
    scrollStore.setLayout(null);
  });

  it('tells the camera of a new reading line even when progress is unchanged', () => {
    const listener = vi.fn();
    scrollStore.publish(2.2, 'perak', 2.2, 4200);
    const unsubscribe = scrollStore.subscribeProgress(listener);
    scrollStore.publish(2.2, 'perak', 2.2, 4200);
    expect(listener).not.toHaveBeenCalled();
    scrollStore.publish(2.2, 'perak', 2.2, 4210);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(scrollStore.getLine()).toBe(4210);
    unsubscribe();
  });

  it('tells the camera of a layout that really changed, and only then', () => {
    const layout = { tops: [0, 1000], arrivals: [Number.NaN, 1357], viewport: 844 };
    scrollStore.setLayout(layout);
    const listener = vi.fn();
    const unsubscribe = scrollStore.subscribeProgress(listener);
    scrollStore.setLayout({ ...layout, tops: [...layout.tops] });
    expect(listener).not.toHaveBeenCalled();
    scrollStore.setLayout({ ...layout, tops: [0, 1100] });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(scrollStore.getLayout()?.tops).toEqual([0, 1100]);
    unsubscribe();
  });

  it('tells the camera when a measured camera milestone moves (Phase 7A), and only then', () => {
    const layout = { tops: [0, 1000], arrivals: [Number.NaN, 1357], viewport: 844 };
    scrollStore.setLayout({ ...layout, milestones: { 'beat-2': 1.7 } });
    const listener = vi.fn();
    const unsubscribe = scrollStore.subscribeProgress(listener);
    scrollStore.setLayout({ ...layout, milestones: { 'beat-2': 1.7 } });
    expect(listener).not.toHaveBeenCalled();
    scrollStore.setLayout({ ...layout, milestones: { 'beat-2': 1.72 } });
    expect(listener).toHaveBeenCalledTimes(1);
    scrollStore.setLayout({ ...layout, milestones: {} });
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
  });
});
