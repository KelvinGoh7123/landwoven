import { describe, expect, it } from 'vitest';
import { chapterIds, chapterPalettes, chapterThemes, colors } from '../styles/tokens.ts';
import { volume01 } from './volume01.ts';

/** The agreed Volume 01 structure (PROJECT_PLAN.md, README.md), written out independently. */
const EXPECTED_CHAPTERS = [
  { id: 'penang', number: '01', place: 'Penang', title: 'The Streets of Memory' },
  { id: 'perak', number: '02', place: 'Perak', title: 'The Echoes of Time' },
  { id: 'kuala-lumpur', number: '03', place: 'Kuala Lumpur', title: 'Between Two Worlds' },
];

describe('Volume 01 metadata', () => {
  it('is Volume 01 — Threads of the Peninsula', () => {
    expect(volume01.number).toBe('01');
    expect(volume01.title).toBe('Threads of the Peninsula');
  });

  it('has exactly the three agreed chapters, in order', () => {
    expect(volume01.chapters).toEqual(EXPECTED_CHAPTERS);
  });

  it('has unique chapter ids, numbers and places', () => {
    for (const key of ['id', 'number', 'place'] as const) {
      const values = volume01.chapters.map((c) => c[key]);
      expect(new Set(values).size).toBe(values.length);
    }
  });

  it('numbers chapters sequentially as two-digit numerals', () => {
    volume01.chapters.forEach((chapter, index) => {
      expect(chapter.number).toBe(String(index + 1).padStart(2, '0'));
    });
  });

  it('uses anchor-safe ids (lowercase, hyphenated) for #penang, #perak, #kuala-lumpur', () => {
    for (const { id } of volume01.chapters) expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/);
  });
});

describe('chapters ↔ design tokens', () => {
  const ids = volume01.chapters.map((c) => c.id);

  it('every chapter has a palette and a theme, and every palette belongs to a chapter', () => {
    expect([...chapterIds].sort()).toEqual([...ids].sort());
    expect(Object.keys(chapterPalettes).sort()).toEqual([...ids].sort());
    expect(Object.keys(chapterThemes).sort()).toEqual([...ids].sort());
  });

  it.each(ids)('%s theme defines all five roles using existing colour tokens', (id) => {
    const theme = chapterThemes[id];
    expect(Object.keys(theme).sort()).toEqual(['accent', 'accent-2', 'bg', 'fg', 'shadow']);
    for (const token of Object.values(theme)) expect(colors).toHaveProperty([token]);
  });
});
