/** Story sections (Phase 1 Step 7): structure, headings, language, Stage and palette. */
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App.tsx';
import { chapterContent } from './content/story.ts';
import { volume01 } from './content/volume01.ts';

describe('story sections', () => {
  it('runs hero → three chapters → epilogue inside main, each a labelled region', () => {
    render(<App />);
    const main = screen.getByRole('main');
    const regions = within(main).getAllByRole('region');
    expect(regions.map((r) => r.id)).toEqual([
      'hero',
      'penang',
      'perak',
      'kuala-lumpur',
      'epilogue',
    ]);
    for (const region of regions) expect(region).toHaveAccessibleName();
  });

  it('nests each chapter’s beats as h3s under its h2, matching the content config', () => {
    render(<App />);
    for (const chapter of volume01.chapters) {
      const section = document.getElementById(chapter.id) as HTMLElement;
      // Heritage feature headings belong to their own labelled group (HeritageFeatures).
      const headings = within(section)
        .getAllByRole('heading')
        .filter((heading) => !heading.closest('.features'));
      expect(headings[0]?.tagName).toBe('H2');
      expect(headings.slice(1).map((h) => [h.tagName, h.textContent])).toEqual(
        chapterContent[chapter.id].beats.map((beat) => ['H3', beat.heading]),
      );
    }
  });

  it('shows the development note only on chapters still marked provisional', () => {
    render(<App />);
    for (const chapter of volume01.chapters) {
      const note = within(document.getElementById(chapter.id) as HTMLElement).queryByText(
        /^Provisional text\./,
      );
      if (chapterContent[chapter.id].provisional) expect(note).toBeInTheDocument();
      else expect(note).toBeNull();
    }
    expect(chapterContent.penang.provisional).toBeFalsy();
    expect(chapterContent.perak.provisional).toBeFalsy();
    expect(chapterContent['kuala-lumpur'].provisional).toBe(true);
  });

  it('marks Malay terms with lang="ms"', () => {
    render(<App />);
    const terms = screen.getAllByText('kaki lima');
    expect(terms.length).toBeGreaterThan(0);
    for (const term of terms) expect(term).toHaveAttribute('lang', 'ms');
  });

  it('the hero’s Begin link leads to the first chapter', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('link', { name: 'Begin the journey' }));
    expect(window.location.hash).toBe('#penang');
    expect(document.getElementById('penang')).toHaveFocus();
  });
});

describe('Stage placeholder', () => {
  it('is hidden from assistive technology, outside main, with nothing focusable', () => {
    render(<App />);
    const stage = screen.getByTestId('stage');
    expect(stage).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('main')).not.toContainElement(stage);
    expect(stage.querySelector('a, button, input, [tabindex]')).toBeNull();
  });

  it('falls back to the static thread when WebGL is unavailable, without touching the story', () => {
    render(<App />);
    const stage = screen.getByTestId('stage');
    expect(stage).toHaveAttribute('data-state', 'fallback');
    expect(stage.querySelector('canvas')).toBeNull();
    expect(within(screen.getByRole('main')).getAllByRole('region')).toHaveLength(5);
  });
});

describe('chapter palette', () => {
  it('applies the active chapter palette to <html> and clears it at the start', async () => {
    const user = userEvent.setup();
    render(<App />);
    const root = document.documentElement;
    expect(root.dataset.chapter).toBeUndefined();

    // Light → dark swaps are instant (a crossfade would pass through unreadable contrast).
    await user.click(screen.getByRole('link', { name: 'Begin the journey' }));
    await waitFor(() => expect(root.dataset.chapter).toBe('penang'));
    expect(root.dataset.paletteTransition).toBeUndefined();

    // Dark → dark swaps may blend: the paper text stays readable throughout.
    await user.click(
      within(screen.getByRole('navigation', { name: 'Chapters' })).getByRole('link', {
        name: 'Chapter 02 Perak',
      }),
    );
    await waitFor(() => expect(root.dataset.chapter).toBe('perak'));
    expect(root.dataset.paletteTransition).toBe('blend');

    await user.click(screen.getByRole('link', { name: 'Landwoven. Back to the start' }));
    await waitFor(() => expect(root.dataset.chapter).toBeUndefined());
    expect(root.dataset.paletteTransition).toBeUndefined();
  });
});
