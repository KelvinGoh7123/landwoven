import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App.tsx';

describe('App brand preview', () => {
  it('renders LANDWOVEN. as the single top-level heading', () => {
    render(<App />);
    const h1 = screen.getByRole('heading', { level: 1 });
    // Written in title case and uppercased with CSS, so assistive tech reads a word, not letters.
    expect(h1).toHaveAccessibleName('Landwoven.');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('places all content inside the main landmark, starting with the h1', () => {
    render(<App />);
    const main = screen.getByRole('main');
    const headings = within(main).getAllByRole('heading');
    expect(headings[0]).toHaveProperty('tagName', 'H1');
    // No skipped levels: every later heading is at most one level deeper than the previous.
    const levels = headings.map((h) => Number(h.tagName.slice(1)));
    levels.slice(1).forEach((level, i) => expect(level - (levels[i] ?? 0)).toBeLessThanOrEqual(1));
  });

  it('shows the tagline', () => {
    render(<App />);
    // In the opening, and again as the epilogue's closing line.
    // The epilogue's is revealed a word at a time (Phase 8D.1C.2): one sentence, in spans.
    const taglines = screen.getAllByText(
      (_, el) => el?.tagName === 'P' && el.textContent === 'Every Land Has a Story.',
    );
    expect(taglines.map((el) => el.className)).toEqual(['hero__tagline', 'epilogue__tagline']);
    for (const tagline of taglines) expect(tagline).toBeVisible();
  });

  it('presents "Volume 01 — Threads of the Peninsula" as one readable phrase', () => {
    render(<App />);
    const volume = screen.getByText('Threads of the Peninsula').closest('p');
    expect(volume).not.toBeNull();
    expect(volume?.textContent).toBe('Volume 01 — Threads of the Peninsula');
  });
});
