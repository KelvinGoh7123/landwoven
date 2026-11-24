import { afterEach, describe, expect, it, vi } from 'vitest';
import { hrefFor, idFromHash, navigateInstantly } from './hashNavigation.ts';

describe('hash helpers', () => {
  it('reads ids from hashes', () => {
    expect(idFromHash('#perak')).toBe('perak');
    expect(idFromHash('kuala-lumpur')).toBe('kuala-lumpur');
    expect(idFromHash('')).toBe('');
    expect(idFromHash('#')).toBe('');
  });

  it('decodes percent-encoding and tolerates malformed input', () => {
    expect(idFromHash('#kuala%2Dlumpur')).toBe('kuala-lumpur');
    expect(idFromHash('#%E0%A4%A')).toBe('');
  });

  it('builds fragment-only hrefs, which resolve under any base path', () => {
    expect(hrefFor('penang')).toBe('#penang');
  });
});

describe('navigateInstantly', () => {
  afterEach(() => {
    vi.useRealTimers();
    document.documentElement.style.removeProperty('scroll-behavior');
  });

  it('makes one navigation instant, then restores the page behaviour on hashchange', () => {
    navigateInstantly();
    expect(document.documentElement.style.scrollBehavior).toBe('auto');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(document.documentElement.style.scrollBehavior).toBe('');
  });

  it('restores it shortly after, when the hash does not change', () => {
    vi.useFakeTimers();
    navigateInstantly();
    expect(document.documentElement.style.scrollBehavior).toBe('auto');
    vi.advanceTimersByTime(250);
    expect(document.documentElement.style.scrollBehavior).toBe('');
  });
});
