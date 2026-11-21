/**
 * ChapterTitle and the editorial reveal (Phase 6E): splitting the title into word spans
 * for its masks must not change the heading's name, text, spacing or decorative numeral.
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { volume01 } from '../../content/volume01.ts';
import { ChapterTitle } from './ChapterTitle.tsx';

describe('ChapterTitle', () => {
  for (const chapter of volume01.chapters) {
    it(`keeps the ${chapter.place} heading exactly as it reads`, () => {
      render(<ChapterTitle chapter={chapter} id={`${chapter.id}-title`} />);
      const heading = screen.getByRole('heading', { level: 2 });
      expect(heading).toHaveAccessibleName(
        `Chapter ${chapter.number}: ${chapter.place}, ${chapter.title}`,
      );
      // One span per word, separated by ordinary spaces, so wrapping is natural.
      const title = heading.querySelector('.chapter-title__title') as HTMLElement;
      expect(title.textContent).toBe(chapter.title);
      const words = [...title.querySelectorAll('.chapter-title__word')];
      expect(words.map((word) => word.textContent)).toEqual(chapter.title.split(' '));
      // The numeral stays decorative, and the block opts in to its reveal.
      const numeral = document.querySelector('.chapter-title__numeral') as HTMLElement;
      expect(numeral).toHaveAttribute('aria-hidden', 'true');
      expect(numeral.textContent).toBe(chapter.number);
      expect(document.querySelector('.chapter-title')).toHaveAttribute('data-reveal');
    });
  }
});
