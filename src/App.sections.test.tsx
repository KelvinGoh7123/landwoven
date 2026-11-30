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
    // The colophon (sources and image credits) closes the epilogue, inside it, with its
    // four parts (Phase 8D.1D, "The Living Archive").
    expect(regions.map((r) => r.id)).toEqual([
      'hero',
      'penang',
      'perak',
      'kuala-lumpur',
      'epilogue',
      'colophon',
      'colophon-sources',
      'colophon-photography',
      'colophon-creation',
      'colophon-project',
    ]);
    for (const region of regions) expect(region).toHaveAccessibleName();
    expect(document.getElementById('epilogue')).toContainElement(
      document.getElementById('colophon'),
    );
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

  it('shows no development note: all three chapters are final', () => {
    render(<App />);
    for (const chapter of volume01.chapters) {
      expect(chapterContent[chapter.id].provisional).toBeFalsy();
      const note = within(document.getElementById(chapter.id) as HTMLElement).queryByText(
        /^Provisional text\./,
      );
      expect(note).toBeNull();
    }
    expect(document.querySelector('.provisional')).toBeNull();
  });

  it('marks Malay terms with lang="ms"', () => {
    render(<App />);
    const terms = screen.getAllByText('kaki lima');
    expect(terms.length).toBeGreaterThan(0);
    for (const term of terms) expect(term).toHaveAttribute('lang', 'ms');
  });

  it('the hero’s Explore link leads to the first chapter', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('link', { name: 'Begin the Journey' }));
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
    // Five story sections, and the colophon (with its four parts) inside the epilogue.
    expect(within(screen.getByRole('main')).getAllByRole('region')).toHaveLength(10);
  });
});

describe('chapter palette', () => {
  it('applies the dark opening palette at the start and each chapter palette to <html>', async () => {
    const user = userEvent.setup();
    render(<App />);
    const root = document.documentElement;
    expect(root.dataset.chapter).toBeUndefined();
    expect(root.dataset.palette).toBe('opening');
    // The first palette is applied instantly.
    expect(root.dataset.paletteTransition).toBeUndefined();

    // Opening → chapter and chapter → chapter are dark → dark: they may blend, as the
    // paper text stays readable throughout.
    await user.click(screen.getByRole('link', { name: 'Begin the Journey' }));
    await waitFor(() => expect(root.dataset.chapter).toBe('penang'));
    expect(root.dataset.palette).toBeUndefined();
    expect(root.dataset.paletteTransition).toBe('blend');

    await user.click(
      within(screen.getByRole('navigation', { name: 'Chapters' })).getByRole('link', {
        name: 'Chapter 02 Perak',
      }),
    );
    await waitFor(() => expect(root.dataset.chapter).toBe('perak'));
    expect(root.dataset.paletteTransition).toBe('blend');

    await user.click(screen.getByRole('link', { name: 'Landwoven. Back to the start' }));
    await waitFor(() => expect(root.dataset.palette).toBe('opening'));
    expect(root.dataset.chapter).toBeUndefined();
    expect(root.dataset.paletteTransition).toBe('blend');

    // The epilogue shares the opening's ink palette: dark → dark, so it blends too.
    window.location.hash = '#epilogue';
    await waitFor(() => expect(root.dataset.palette).toBe('epilogue'));
    expect(root.dataset.chapter).toBeUndefined();
    expect(root.dataset.paletteTransition).toBe('blend');
  });
});
