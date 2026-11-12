import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { scrollStore } from '../engine/scrollStore.ts';
import { useActiveChapter, useInitialHashScroll } from './useActiveChapter.ts';

const ids = ['penang', 'perak', 'kuala-lumpur'] as const;

describe('useActiveChapter with scrollStore', () => {
  afterEach(() => act(() => scrollStore.publish(0, null)));

  it('follows the section published by scroll tracking; hero and epilogue clear it', () => {
    const { result } = renderHook(() => useActiveChapter(ids));
    act(() => scrollStore.publish(1.4, 'penang'));
    expect(result.current).toBe('penang');
    act(() => scrollStore.publish(2.2, 'perak'));
    expect(result.current).toBe('perak');
    act(() => scrollStore.publish(1.9, 'penang')); // reverse scroll
    expect(result.current).toBe('penang');
    act(() => scrollStore.publish(0.3, 'hero'));
    expect(result.current).toBeNull();
    act(() => scrollStore.publish(4.5, 'epilogue'));
    expect(result.current).toBeNull();
  });

  it('does not re-render while progress changes within one section', () => {
    let renders = 0;
    renderHook(() => {
      renders += 1;
      return useActiveChapter(ids);
    });
    act(() => scrollStore.publish(2.1, 'perak'));
    const afterSectionChange = renders;
    act(() => {
      for (let p = 2.1; p < 2.9; p += 0.01) scrollStore.publish(p, 'perak');
    });
    expect(renders).toBe(afterSectionChange);
  });
});

describe('useInitialHashScroll: alignment through the web-font swap', () => {
  type FakeFonts = EventTarget & { status: FontFaceSetLoadStatus };
  let fonts: FakeFonts;
  const scrolls: Array<[string, ScrollIntoViewOptions | undefined]> = [];

  beforeEach(() => {
    fonts = Object.assign(new EventTarget(), { status: 'loading' as FontFaceSetLoadStatus });
    Object.defineProperty(document, 'fonts', { configurable: true, value: fonts });
    Element.prototype.scrollIntoView = function (this: Element, options?: unknown) {
      scrolls.push([this.id, options as ScrollIntoViewOptions | undefined]);
    };
    document.body.innerHTML =
      '<a href="#perak" id="link">Perak</a><section id="perak"></section><section id="penang"></section>';
    window.history.replaceState(null, '', '#perak');
    scrolls.length = 0;
  });

  afterEach(() => {
    Reflect.deleteProperty(document, 'fonts');
    window.history.replaceState(null, '', '#');
    document.body.innerHTML = '';
  });

  const settle = () => {
    fonts.status = 'loaded';
    fonts.dispatchEvent(new Event('loadingdone'));
  };
  const navigate = (hash: string) => {
    window.history.replaceState(null, '', hash);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  };

  it('scrolls the hash target on load and aligns it once more when the fonts settle', () => {
    const { unmount } = renderHook(() => useInitialHashScroll());
    expect(scrolls).toEqual([['perak', { behavior: 'instant', block: 'start' }]]);
    settle();
    expect(scrolls).toEqual([
      ['perak', { behavior: 'instant', block: 'start' }],
      ['perak', { behavior: 'instant', block: 'start' }],
    ]);
    settle(); // a later font load changes nothing: the alignment happens once
    expect(scrolls).toHaveLength(2);
    unmount();
  });

  it('leaves the position alone once the reader has scrolled', () => {
    renderHook(() => useInitialHashScroll());
    window.dispatchEvent(new WheelEvent('wheel'));
    settle();
    expect(scrolls).toHaveLength(1);
  });

  it('aligns a chapter link followed before the fonts settled, with the page scroll behaviour', () => {
    window.history.replaceState(null, '', '#');
    renderHook(() => useInitialHashScroll());
    document.getElementById('link')!.click();
    navigate('#perak');
    settle();
    expect(scrolls).toEqual([['perak', { behavior: 'auto', block: 'start' }]]);
  });

  it('does not realign Back/Forward (a hash change no link click started)', () => {
    window.history.replaceState(null, '', '#');
    renderHook(() => useInitialHashScroll());
    navigate('#penang');
    settle();
    expect(scrolls).toEqual([]);
  });

  it('does nothing more when the fonts have already settled', () => {
    fonts.status = 'loaded';
    renderHook(() => useInitialHashScroll());
    fonts.dispatchEvent(new Event('loadingdone'));
    expect(scrolls).toHaveLength(1);
  });
});
