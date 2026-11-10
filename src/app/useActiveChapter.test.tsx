import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { scrollStore } from '../engine/scrollStore.ts';
import { useActiveChapter } from './useActiveChapter.ts';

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
