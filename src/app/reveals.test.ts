/**
 * Editorial reveals (Phase 6E): when each element reveals, and that nothing is hidden
 * unless the observer is running, nothing visible is hidden, and nothing replays.
 * jsdom has no layout or IntersectionObserver, so both are modelled.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  classify,
  DWELL_MS,
  INSTANT_WINDOW_MS,
  measureBand,
  startReveals,
  TRIGGER_FRACTION,
} from './reveals.ts';

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void;
interface Fake {
  callback: Callback;
  options: IntersectionObserverInit | undefined;
  observed: Set<Element>;
}
let observers: Fake[];

class FakeIntersectionObserver implements Fake {
  callback: Callback;
  options: IntersectionObserverInit | undefined;
  observed = new Set<Element>();
  constructor(callback: Callback, options?: IntersectionObserverInit) {
    this.callback = callback;
    this.options = options;
    observers.push(this);
  }
  observe(element: Element) {
    this.observed.add(element);
  }
  unobserve(element: Element) {
    this.observed.delete(element);
  }
  disconnect() {
    this.observed.clear();
  }
}

/** Element tops, by id; everything else sits far below the viewport. */
const tops = new Map<string, number>();
const rect = (top: number) => DOMRect.fromRect({ x: 0, y: top, width: 300, height: 120 });

function mount(ids: string[]) {
  document.body.innerHTML = `<header class="site-header"></header>${ids
    .map((id) => `<div id="${id}" data-reveal=""><h3>${id}</h3></div>`)
    .join('')}`;
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this.classList.contains('site-header')) return DOMRect.fromRect({ y: 0, height: 64 });
    return rect(tops.get(this.id) ?? 5000);
  });
}

const el = (id: string) => document.getElementById(id) as HTMLElement;
const state = (id: string) => el(id).dataset.revealed;
const latest = () => observers.at(-1)!;
const enter = (id: string, top: number) => {
  tops.set(id, top);
  latest().callback([{ target: el(id), isIntersecting: true, boundingClientRect: rect(top) }]);
};
// jsdom's viewport: 1024 × 768. The band runs from the header (64) to the bottom (768);
// the trigger line is 12% of the band above its bottom.
const LINE = 768 - TRIGGER_FRACTION * (768 - 64);

beforeEach(() => {
  observers = [];
  tops.clear();
  vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
  delete document.documentElement.dataset.reveals;
  document.body.innerHTML = '';
});

describe('classify', () => {
  const band = { top: 64, bottom: 768 };
  it('places an element against the visible band and its trigger line', () => {
    expect(classify({ top: 20, bottom: 140 }, band)).toBe('above');
    expect(classify({ top: LINE, bottom: LINE + 100 }, band)).toBe('past');
    expect(classify({ top: LINE + 10, bottom: LINE + 110 }, band)).toBe('peeking');
    expect(classify({ top: 768, bottom: 868 }, band)).toBe('below');
  });
});

describe('measureBand', () => {
  it('runs from below the header to above a bottom chapter bar', () => {
    document.body.innerHTML =
      '<header class="site-header"></header><nav class="chapter-rail"></nav>';
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.classList.contains('site-header')
        ? DOMRect.fromRect({ y: 0, width: 1024, height: 128 }) // enlarged text: two rows
        : DOMRect.fromRect({ y: 704, width: 1024, height: 64 });
    });
    expect(measureBand()).toEqual({ top: 128, bottom: 704 });
  });

  it('ignores a rail that is not a bottom bar (the desktop side rail)', () => {
    document.body.innerHTML =
      '<header class="site-header"></header><nav class="chapter-rail"></nav>';
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.classList.contains('site-header')
        ? DOMRect.fromRect({ y: 0, width: 1024, height: 64 })
        : DOMRect.fromRect({ x: 980, y: 300, width: 40, height: 160 });
    });
    expect(measureBand()).toEqual({ top: 64, bottom: 768 });
  });
});

describe('startReveals', () => {
  it('hides nothing without IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    mount(['a']);
    const stop = startReveals();
    expect(document.documentElement.dataset.reveals).toBeUndefined();
    stop();
  });

  it('hides nothing if initialisation fails', () => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor() {
          throw new Error('unavailable');
        }
      },
    );
    mount(['a']);
    startReveals();
    expect(document.documentElement.dataset.reveals).toBeUndefined();
  });

  it('arms with the band as its root margin, showing at once what is already visible', () => {
    tops.set('seen', 300);
    tops.set('passed', -400);
    mount(['seen', 'passed', 'below']);
    const stop = startReveals();
    expect(document.documentElement.dataset.reveals).toBe('armed');
    expect(latest().options?.rootMargin).toBe('-64px 0px 0px 0px');
    expect(state('seen')).toBe('instant');
    expect(state('passed')).toBe('instant');
    expect(state('below')).toBeUndefined();
    expect(latest().observed.has(el('below'))).toBe(true);
    stop();
  });

  it('plays once when an element crosses the trigger line, then stops observing it', () => {
    mount(['beat']);
    const stop = startReveals();
    enter('beat', LINE - 5);
    expect(state('beat')).toBe('play');
    expect(latest().observed.has(el('beat'))).toBe(false);
    // Coming back into view never replays it.
    enter('beat', LINE - 200);
    expect(state('beat')).toBe('play');
    stop();
  });

  it('shows an element coming into view from above at once', () => {
    mount(['beat']);
    const stop = startReveals();
    enter('beat', 10);
    expect(state('beat')).toBe('instant');
    stop();
  });

  it('reveals an element resting just inside the lower edge after a moment', () => {
    vi.useFakeTimers();
    mount(['beat']);
    const stop = startReveals();
    enter('beat', LINE + 20);
    expect(state('beat')).toBeUndefined();
    vi.advanceTimersByTime(DWELL_MS);
    expect(state('beat')).toBe('play');
    stop();
  });

  it('cancels the wait if the element leaves before the moment passes', () => {
    vi.useFakeTimers();
    mount(['beat']);
    const stop = startReveals();
    enter('beat', LINE + 20);
    tops.set('beat', 5000);
    latest().callback([
      { target: el('beat'), isIntersecting: false, boundingClientRect: rect(5000) },
    ]);
    vi.advanceTimersByTime(DWELL_MS);
    expect(state('beat')).toBeUndefined();
    stop();
  });

  it('after fast scrolling, the scroll-end sweep shows everything passed or visible', () => {
    mount(['skipped', 'landed', 'ahead']);
    const stop = startReveals();
    tops.set('skipped', -900);
    tops.set('landed', 200);
    window.dispatchEvent(new Event('scrollend'));
    expect(state('skipped')).toBe('instant');
    expect(state('landed')).toBe('play');
    expect(state('ahead')).toBeUndefined();
    stop();
  });

  it('shows arrivals at once after Back/Forward, but plays them after a chapter link', () => {
    mount(['traversed', 'linked']);
    const stop = startReveals();
    window.dispatchEvent(new HashChangeEvent('hashchange')); // no link click: a traversal
    enter('traversed', 300);
    expect(state('traversed')).toBe('instant');
    stop();

    mount(['linked']);
    const again = startReveals();
    const link = document.createElement('a');
    link.href = '#perak';
    document.body.append(link);
    link.click();
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    enter('linked', 300);
    expect(state('linked')).toBe('play');
    again();
  });

  it('after a reload, what a restored scroll lands on is shown in the same frame', () => {
    vi.useFakeTimers();
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([
      { type: 'reload' } as unknown as PerformanceEntry,
    ]);
    mount(['restored', 'later']);
    const stop = startReveals();
    tops.set('restored', 250); // the browser restores the position...
    window.dispatchEvent(new Event('scroll')); // ...and the scroll arrives before paint
    expect(state('restored')).toBe('instant');
    // Once the restoration window has passed, ordinary arrivals make their entrance.
    vi.advanceTimersByTime(INSTANT_WINDOW_MS);
    tops.set('later', 260);
    window.dispatchEvent(new Event('scroll'));
    expect(state('later')).toBeUndefined();
    enter('later', 260);
    expect(state('later')).toBe('play');
    stop();
  });

  it('marks an entrance done when its last animation ends', () => {
    mount(['beat']);
    const stop = startReveals();
    enter('beat', 300);
    const animations: unknown[] = [{}];
    el('beat').getAnimations = () => animations as Animation[];
    const heading = el('beat').querySelector('h3') as HTMLElement;
    heading.dispatchEvent(new Event('animationend', { bubbles: true }));
    expect(state('beat')).toBe('play'); // another part is still running
    animations.length = 0;
    heading.dispatchEvent(new Event('animationend', { bubbles: true }));
    expect(state('beat')).toBe('done');
    stop();
  });

  it('disarming (reduced motion) completes every entrance and stops observing', () => {
    mount(['playing', 'waiting']);
    const stop = startReveals();
    enter('playing', 300);
    stop();
    expect(document.documentElement.dataset.reveals).toBeUndefined();
    expect(state('playing')).toBe('done');
    expect(state('waiting')).toBeUndefined(); // shown, since nothing is armed
    expect(latest().observed.size).toBe(0);
  });
});
