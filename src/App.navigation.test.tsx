/**
 * Layout shell integration: landmarks, skip link, chapter navigation, URL hash and
 * history behaviour, using the real App.
 */
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App.tsx';

const nav = (name: 'Primary' | 'Chapters') => screen.getByRole('navigation', { name });

/** Links currently marked as the active chapter, across both navigations. */
function currentLinks() {
  return [nav('Primary'), nav('Chapters')].flatMap((n) =>
    within(n)
      .getAllByRole('link')
      .filter((l) => l.getAttribute('aria-current') === 'step')
      .map((l) => l.textContent),
  );
}

describe('landmarks and structure', () => {
  it('has banner, labelled navigations, main and contentinfo landmarks', () => {
    render(<App />);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(nav('Primary')).toBeInTheDocument();
    expect(nav('Chapters')).toBeInTheDocument();
    // The compact chapter index (Phase 8C.5B); layout.css shows only one of the three.
    expect(screen.getByRole('navigation', { name: 'Contents' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  it('gives each chapter a section labelled by its h2, reachable by its id', () => {
    render(<App />);
    const main = screen.getByRole('main');
    const headings = within(main).getAllByRole('heading', { level: 2 });
    // The three chapter headings, in order (the epilogue's h2 follows them).
    expect(headings.slice(0, 3).map((h) => h.textContent)).toEqual([
      'Chapter 01: Penang, The Streets of Memory',
      'Chapter 02: Perak, The Echoes of Time',
      'Chapter 03: Kuala Lumpur, Between Two Worlds',
    ]);
    for (const id of ['penang', 'perak', 'kuala-lumpur']) {
      const section = document.getElementById(id);
      expect(section?.tagName).toBe('SECTION');
      expect(main).toContainElement(section);
      const heading = section?.querySelector('h2');
      expect(section).toHaveAttribute('aria-labelledby', heading?.id);
      expect(within(main).getByRole('region', { name: heading?.textContent ?? '' })).toBe(section);
    }
  });

  it('renders each chapter section exactly once (no duplicated anchor targets)', () => {
    render(<App />);
    for (const id of ['hero', 'penang', 'perak', 'kuala-lumpur', 'epilogue', 'story']) {
      expect(document.querySelectorAll(`[id="${id}"]`)).toHaveLength(1);
    }
  });
});

describe('skip link', () => {
  it('is the first Tab stop and moves focus to the main story', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.tab();
    const skip = screen.getByRole('link', { name: 'Skip to story' });
    expect(skip).toHaveFocus();
    expect(skip).toHaveAttribute('href', '#story');
    await user.keyboard('{Enter}');
    expect(screen.getByRole('main')).toHaveFocus();
  });
});

describe('chapter navigation', () => {
  it('follows a chapter link: updates the hash, focuses the section, marks it active', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(currentLinks()).toEqual([]);

    await user.click(within(nav('Chapters')).getByRole('link', { name: 'Chapter 02 Perak' }));

    expect(window.location.hash).toBe('#perak');
    expect(document.getElementById('perak')).toHaveFocus();
    await waitFor(() => expect(currentLinks()).toEqual(['Chapter 02 Perak', 'Chapter 02 Perak']));
  });

  it('keeps exactly one chapter active as the reader moves between chapters', async () => {
    const user = userEvent.setup();
    render(<App />);
    for (const name of ['Chapter 01 Penang', 'Chapter 03 Kuala Lumpur', 'Chapter 02 Perak']) {
      await user.click(within(nav('Primary')).getByRole('link', { name }));
      await waitFor(() => expect(currentLinks()).toEqual([name, name]));
    }
  });

  it('works from the keyboard: Tab to the rail, arrow to a chapter, Enter', async () => {
    const user = userEvent.setup();
    render(<App />);
    const rail = within(nav('Chapters'));
    rail.getByRole('link', { name: 'Chapter 01 Penang' }).focus();
    await user.keyboard('{End}{Enter}');
    expect(window.location.hash).toBe('#kuala-lumpur');
    expect(document.getElementById('kuala-lumpur')).toHaveFocus();
    await waitFor(() => expect(currentLinks()).toHaveLength(2));
    expect(rail.getByRole('link', { name: 'Chapter 03 Kuala Lumpur' })).toHaveAttribute(
      'aria-current',
      'step',
    );
  });

  it('marks the chapter from an initial URL hash', () => {
    window.history.replaceState(null, '', '#kuala-lumpur');
    render(<App />);
    expect(currentLinks()).toEqual(['Chapter 03 Kuala Lumpur', 'Chapter 03 Kuala Lumpur']);
  });

  it('ignores an initial hash that is not a chapter', () => {
    window.history.replaceState(null, '', '#not-a-chapter');
    render(<App />);
    expect(currentLinks()).toEqual([]);
  });

  it('adds one history entry per new chapter and none when re-selecting the current one', async () => {
    const user = userEvent.setup();
    render(<App />);
    const start = window.history.length;
    const perak = within(nav('Primary')).getByRole('link', { name: 'Chapter 02 Perak' });

    await user.click(perak);
    expect(window.history.length).toBe(start + 1);
    await user.click(perak);
    await user.click(within(nav('Chapters')).getByRole('link', { name: 'Chapter 02 Perak' }));
    expect(window.history.length).toBe(start + 1);
  });

  it('follows browser back and forward', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(within(nav('Primary')).getByRole('link', { name: 'Chapter 01 Penang' }));
    await user.click(within(nav('Primary')).getByRole('link', { name: 'Chapter 03 Kuala Lumpur' }));
    await waitFor(() => expect(window.location.hash).toBe('#kuala-lumpur'));
    const length = window.history.length;

    act(() => window.history.back());
    await waitFor(() => expect(window.location.hash).toBe('#penang'));
    await waitFor(() => expect(currentLinks()).toEqual(['Chapter 01 Penang', 'Chapter 01 Penang']));

    act(() => window.history.forward());
    await waitFor(() => expect(window.location.hash).toBe('#kuala-lumpur'));
    await waitFor(() =>
      expect(currentLinks()).toEqual(['Chapter 03 Kuala Lumpur', 'Chapter 03 Kuala Lumpur']),
    );
    // Traversal never writes history, so nothing was added.
    expect(window.history.length).toBe(length);
  });

  it('clears the active chapter when returning to the start', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(within(nav('Primary')).getByRole('link', { name: 'Chapter 01 Penang' }));
    await waitFor(() => expect(currentLinks()).toHaveLength(2));
    await user.click(screen.getByRole('link', { name: 'Landwoven. Back to the start' }));
    expect(window.location.hash).toBe('#hero');
    await waitFor(() => expect(currentLinks()).toEqual([]));
  });
});

describe('footer', () => {
  it('describes the project neutrally, with no placeholders or invented owner details', () => {
    render(<App />);
    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent(
      'An independent digital heritage project about the Malay Peninsula.',
    );
    expect(footer).not.toHaveTextContent(/to be added|author|portfolio|contact|licen[cs]e|©/i);
    // The final signature (Phase 8D.1D): the wordmark, tagline and volume.
    expect(footer).toHaveTextContent('Every Land Has a Story.');
    expect(footer).toHaveTextContent('Volume 01 — Threads of the Peninsula');
    // Its contents, all in-page links in the same tab: the three chapters, the credits and
    // the way back, named apart from the epilogue's "Return to the Beginning".
    const nav = within(footer).getByRole('navigation', { name: 'Volume 01' });
    const links = within(footer).getAllByRole('link');
    expect(within(nav).getAllByRole('link')).toEqual(links);
    expect(links.map((link) => [link.getAttribute('href'), link.textContent])).toEqual([
      ['#penang', '01 Penang: The Streets of Memory'],
      ['#perak', '02 Perak: The Echoes of Time'],
      ['#kuala-lumpur', '03 Kuala Lumpur: Between Two Worlds'],
      ['#colophon', 'Sources and image credits'],
      ['#hero', 'Back to the opening'],
    ]);
    for (const link of links) expect(link).not.toHaveAttribute('target');
    expect(links[0]).toHaveAccessibleName('01 Penang: The Streets of Memory');
  });

  it('goes to a chapter, or back to the opening, and focuses it', async () => {
    const user = userEvent.setup();
    render(<App />);
    const footer = screen.getByRole('contentinfo');
    await user.click(within(footer).getByRole('link', { name: /^02 Perak:/ }));
    expect(window.location.hash).toBe('#perak');
    expect(document.getElementById('perak')).toHaveFocus();
    await user.click(within(footer).getByRole('link', { name: 'Back to the opening' }));
    expect(window.location.hash).toBe('#hero');
    expect(document.getElementById('hero')).toHaveFocus();
  });

  it('moves to the colophon and focuses it', async () => {
    const user = userEvent.setup();
    render(<App />);
    const footer = screen.getByRole('contentinfo');
    await user.click(within(footer).getByRole('link', { name: 'Sources and image credits' }));
    expect(window.location.hash).toBe('#colophon');
    expect(screen.getByRole('region', { name: 'Sources and Image Credits' })).toHaveFocus();
  });
});

describe('compact chapter index (Phase 8C.5B)', () => {
  const contents = () => screen.getByRole('navigation', { name: 'Contents' });
  const trigger = () => within(contents()).getByRole('button', { name: /, Chapters$/ });

  it('names the current chapter from the URL hash, and the opening otherwise', () => {
    window.history.replaceState(null, '', '#perak');
    const { unmount } = render(<App />);
    expect(trigger()).toHaveAccessibleName('02 Perak, Chapters');
    unmount();
    window.history.replaceState(null, '', '#');
    render(<App />);
    expect(trigger()).toHaveAccessibleName('Opening, Chapters');
  });

  it('navigates with the hash, focus and history of the other chapter links, then closes', async () => {
    const user = userEvent.setup();
    render(<App />);
    const start = window.history.length;
    await user.click(trigger());
    await user.click(within(contents()).getByRole('link', { name: /Chapter 03 Kuala Lumpur/ }));
    expect(window.location.hash).toBe('#kuala-lumpur');
    expect(document.getElementById('kuala-lumpur')).toHaveFocus();
    expect(window.history.length).toBe(start + 1);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    await waitFor(() => expect(trigger()).toHaveAccessibleName('03 Kuala Lumpur, Chapters'));
  });

  it('shares one Motion preference with the header toggle', async () => {
    const user = userEvent.setup();
    render(<App />);
    const header = within(screen.getByRole('banner')).getByRole('switch', {
      name: 'Reduce motion',
    });
    await user.click(trigger());
    const inPanel = within(contents()).getByRole('switch', { name: 'Reduce motion' });
    await user.click(inPanel);
    expect(inPanel).toHaveAttribute('aria-checked', 'true');
    expect(header).toHaveAttribute('aria-checked', 'true');
  });
});
