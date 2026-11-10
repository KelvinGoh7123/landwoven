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
});
