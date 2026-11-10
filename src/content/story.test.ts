import { describe, expect, it } from 'vitest';
import { chapterIds } from '../styles/tokens.ts';
import { chapterContent } from './story.ts';

describe('story content', () => {
  it('has content for exactly the Volume 01 chapters', () => {
    expect(Object.keys(chapterContent).sort()).toEqual([...chapterIds].sort());
  });

  it('uses unique, anchor-safe beat ids (they become DOM ids)', () => {
    const ids = Object.values(chapterContent).flatMap((c) => c.beats.map((b) => b.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/);
  });

  it('keeps Perak a final, four-beat Lenggong Valley story with no Kinta tin narrative', () => {
    const perak = chapterContent.perak;
    const text = [perak.lede, ...perak.beats.flatMap((b) => [b.heading, b.body])]
      .flat()
      .map((part) => (typeof part === 'string' ? part : part.ms))
      .join(' ');
    expect(perak.provisional).toBeFalsy();
    expect(perak.beats).toHaveLength(4);
    expect(text).toContain('Lenggong Valley');
    expect(text).not.toMatch(/kinta|\btin\b|dredge|mining/i);
    // UNESCO's ranking of Perak Man is attributed to UNESCO.
    expect(text).toContain('described by UNESCO as South-East Asia’s oldest and most complete');
  });
});
