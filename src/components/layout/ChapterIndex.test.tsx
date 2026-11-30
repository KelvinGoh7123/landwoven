import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MotionPreferenceProvider } from '../../app/MotionPreference.tsx';
import { COMPACT_NAV_QUERY } from '../../lib/navigationMode.ts';
import { installMatchMedia } from '../../test/matchMedia.ts';
import { ChapterIndex } from './ChapterIndex.tsx';

type Props = Parameters<typeof ChapterIndex>[0];

function renderIndex(props: Partial<Props> = {}) {
  const all: Props = { activeChapter: null, openingActive: false, ...props };
  const view = render(
    <MotionPreferenceProvider>
      <button type="button">before</button>
      <ChapterIndex {...all} />
      <button type="button">after</button>
      {['hero', 'penang', 'perak', 'kuala-lumpur', 'colophon'].map((id) => (
        <section key={id} id={id} tabIndex={-1} aria-label={id} />
      ))}
    </MotionPreferenceProvider>,
  );
  const rerender = (next: Partial<Props>) =>
    view.rerender(
      <MotionPreferenceProvider>
        <button type="button">before</button>
        <ChapterIndex {...all} {...next} />
        <button type="button">after</button>
        {['hero', 'penang', 'perak', 'kuala-lumpur', 'colophon'].map((id) => (
          <section key={id} id={id} tabIndex={-1} aria-label={id} />
        ))}
      </MotionPreferenceProvider>,
    );
  return { ...view, rerender };
}

const contents = () => screen.getByRole('navigation', { name: 'Contents' });
const trigger = () => within(contents()).getByRole('button', { name: /Chapters$/ });
const panel = () => document.getElementById(trigger().getAttribute('aria-controls')!)!;

describe('ChapterIndex', () => {
  it('is a "Contents" navigation with one closed disclosure button', () => {
    renderIndex();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(panel()).not.toBeVisible();
    expect(panel().hidden).toBe(true);
    // Nothing in the closed panel is reachable by role (hidden), so nothing can be focused.
    expect(within(contents()).queryAllByRole('link')).toHaveLength(0);
    expect(within(contents()).queryByRole('switch')).toBeNull();
  });

  it('names the current chapter, the opening, or the volume, never a wrong chapter', () => {
    const { rerender } = renderIndex({ activeChapter: 'perak' });
    expect(trigger()).toHaveAccessibleName('02 Perak, Chapters');
    expect(trigger().querySelector('[data-knot]')).toHaveAttribute('data-knot', 'filled');

    rerender({ activeChapter: null, openingActive: true });
    expect(trigger()).toHaveAccessibleName('Opening, Chapters');
    expect(trigger().querySelector('[data-knot]')).toHaveAttribute('data-knot', 'hollow');

    rerender({ activeChapter: null, openingActive: false });
    expect(trigger()).toHaveAccessibleName('Volume 01, Chapters');
    expect(trigger().querySelector('[data-knot]')).toHaveAttribute('data-knot', 'hollow');
  });

  it('opens on click, Enter and Space, listing the contents in order', async () => {
    const user = userEvent.setup();
    renderIndex({ activeChapter: 'penang' });
    await user.click(trigger());
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(panel()).toBeVisible();
    const links = within(panel()).getAllByRole('link');
    expect(links.map((l) => [l.textContent, l.getAttribute('href')])).toEqual([
      ['Opening', '#hero'],
      ['Chapter 01 Penang: The Streets of Memory', '#penang'],
      ['Chapter 02 Perak: The Echoes of Time', '#perak'],
      ['Chapter 03 Kuala Lumpur: Between Two Worlds', '#kuala-lumpur'],
      ['Sources and image credits', '#colophon'],
    ]);
    expect(links.filter((l) => l.getAttribute('aria-current') === 'step')).toEqual([links[1]]);
    expect(within(panel()).getByRole('switch', { name: 'Reduce motion' })).toBeVisible();

    await user.click(trigger());
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');

    trigger().focus();
    await user.keyboard('{Enter}');
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{Enter}');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    await user.keyboard(' ');
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
  });

  it('closes on Escape and returns focus to the button', async () => {
    const user = userEvent.setup();
    renderIndex();
    await user.click(trigger());
    await user.tab();
    expect(within(panel()).getByRole('link', { name: 'Opening' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(trigger()).toHaveFocus();
  });

  it('moves through the panel with Tab and Shift+Tab, with no trap, and closes when Tab leaves', async () => {
    const user = userEvent.setup();
    renderIndex();
    await user.click(trigger());
    const names: string[] = [];
    for (let i = 0; i < 6; i++) {
      await user.tab();
      names.push(document.activeElement!.textContent!);
    }
    expect(names).toEqual([
      'Opening',
      'Chapter 01 Penang: The Streets of Memory',
      'Chapter 02 Perak: The Echoes of Time',
      'Chapter 03 Kuala Lumpur: Between Two Worlds',
      'Sources and image credits',
      'Reduce motion',
    ]);
    await user.tab({ shift: true });
    expect(document.activeElement).toHaveTextContent('Sources and image credits');
    await user.tab();
    await user.tab();
    expect(screen.getByRole('button', { name: 'after' })).toHaveFocus();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps the rail’s arrow keys and Home/End between destinations', async () => {
    const user = userEvent.setup();
    renderIndex();
    await user.click(trigger());
    await user.tab();
    const link = (name: string | RegExp) => within(panel()).getByRole('link', { name });
    expect(link('Opening')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(link(/Penang/)).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(link(/Perak/)).toHaveFocus();
    await user.keyboard('{End}');
    expect(link('Sources and image credits')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(link('Opening')).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(link('Sources and image credits')).toHaveFocus();
    await user.keyboard('{Home}');
    expect(link('Opening')).toHaveFocus();
  });

  it('closes after a destination is chosen and moves focus to it', async () => {
    const user = userEvent.setup();
    renderIndex();
    await user.click(trigger());
    await user.click(within(panel()).getByRole('link', { name: /Kuala Lumpur/ }));
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(document.getElementById('kuala-lumpur')).toHaveFocus();

    await user.click(trigger());
    await user.click(within(panel()).getByRole('link', { name: 'Sources and image credits' }));
    expect(document.getElementById('colophon')).toHaveFocus();

    await user.click(trigger());
    await user.click(within(panel()).getByRole('link', { name: 'Opening' }));
    expect(document.getElementById('hero')).toHaveFocus();
  });

  it('closes on a press outside without moving focus', async () => {
    const user = userEvent.setup();
    renderIndex();
    await user.click(trigger());
    expect(trigger()).toHaveFocus();
    fireEvent.pointerDown(document.body);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(trigger()).toHaveFocus();
    // A press inside does not close it.
    await user.click(trigger());
    fireEvent.pointerDown(panel());
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
  });

  it('its Motion toggle is the shared preference', async () => {
    const user = userEvent.setup();
    renderIndex();
    await user.click(trigger());
    const toggle = within(panel()).getByRole('switch', { name: 'Reduce motion' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement.dataset.motion).toBe('reduced');
    // Toggling keeps the panel open (it is a setting, not a destination).
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
  });
});

describe('ChapterIndex across navigation-mode changes', () => {
  afterEach(() => {
    installMatchMedia();
    vi.restoreAllMocks();
  });

  /** A matchMedia whose compact-navigation query can be flipped. */
  function controllableCompactQuery() {
    const listeners = new Set<(event: MediaQueryListEvent) => void>();
    const original = window.matchMedia;
    window.matchMedia = (query: string) => {
      if (query !== COMPACT_NAV_QUERY) return original(query);
      return {
        matches: true,
        media: query,
        onchange: null,
        addEventListener: (_: string, l: (event: MediaQueryListEvent) => void) => listeners.add(l),
        removeEventListener: (_: string, l: (event: MediaQueryListEvent) => void) =>
          listeners.delete(l),
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      } as MediaQueryList;
    };
    return (matches: boolean) => {
      for (const l of listeners) l({ matches, media: COMPACT_NAV_QUERY } as MediaQueryListEvent);
    };
  }

  it('closes the panel and keeps keyboard focus on a control that is still shown', async () => {
    const change = controllableCompactQuery();
    const user = userEvent.setup();
    render(
      <MotionPreferenceProvider>
        <header className="site-header">
          <button type="button" className="motion-toggle">
            header toggle
          </button>
        </header>
        <nav className="chapter-rail" aria-label="Chapters">
          <a href="#perak" tabIndex={0}>
            rail Perak
          </a>
        </nav>
        <ChapterIndex activeChapter="perak" openingActive={false} />
      </MotionPreferenceProvider>,
    );
    await user.click(trigger());
    await user.tab();
    const opening = within(panel()).getByRole('link', { name: 'Opening' });
    expect(opening).toHaveFocus();

    // Leaving compact mode: the index is no longer rendered (display: none in layout.css);
    // jsdom has no layout, so rendered-ness is given by getClientRects.
    const rendered = new Set<Element>([
      screen.getByText('rail Perak'),
      screen.getByText('header toggle'),
    ]);
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockImplementation(function (
      this: HTMLElement,
    ) {
      return (rendered.has(this) ? [{}] : []) as unknown as DOMRectList;
    });
    act(() => change(false));
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('rail Perak')).toHaveFocus();

    // Back into compact mode, from the header's Motion toggle (hidden there in compact mode).
    screen.getByText('header toggle').focus();
    rendered.clear();
    rendered.add(trigger());
    act(() => change(true));
    expect(trigger()).toHaveFocus();
  });
});
