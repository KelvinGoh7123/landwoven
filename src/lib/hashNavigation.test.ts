import { describe, expect, it } from 'vitest';
import { hrefFor, idFromHash } from './hashNavigation.ts';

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
