import { describe, expect, it } from 'vitest';
import { sectionProgress } from './useScrollTracking.ts';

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
