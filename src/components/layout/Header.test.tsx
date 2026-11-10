import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MotionPreferenceProvider } from '../../app/MotionPreference.tsx';
import { Header } from './Header.tsx';

function renderHeader(activeChapter: Parameters<typeof Header>[0]['activeChapter'] = null) {
  return render(
    <MotionPreferenceProvider>
      <Header activeChapter={activeChapter} />
    </MotionPreferenceProvider>,
  );
}

describe('Header', () => {
  it('is the banner landmark with the LANDWOVEN. wordmark linking to the start', () => {
    renderHeader();
    const banner = screen.getByRole('banner');
    const home = within(banner).getByRole('link', { name: /^Landwoven\./ });
    expect(home).toHaveAttribute('href', '#hero');
    expect(home).toHaveAccessibleName('Landwoven. Back to the start');
    // The wordmark is not a heading: the page's single h1 lives in <main>.
    expect(within(banner).queryByRole('heading')).toBeNull();
  });

  it('sets the full stop of the wordmark apart so it can carry the gold accent', () => {
    renderHeader();
    const dot = within(screen.getByRole('banner')).getByText('.');
    expect(dot).toHaveClass('text-thread-gold');
  });

  it('links to the three chapters in order with native fragment links', () => {
    renderHeader();
    const nav = screen.getByRole('navigation', { name: 'Primary' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '#penang',
      '#perak',
      '#kuala-lumpur',
    ]);
    expect(links.map((link) => link.textContent)).toEqual([
      'Chapter 01 Penang',
      'Chapter 02 Perak',
      'Chapter 03 Kuala Lumpur',
    ]);
  });

  it('marks only the active chapter as current', () => {
    renderHeader('perak');
    const nav = screen.getByRole('navigation', { name: 'Primary' });
    expect(within(nav).getByRole('link', { name: 'Chapter 02 Perak' })).toHaveAttribute(
      'aria-current',
      'step',
    );
    expect(
      within(nav)
        .getAllByRole('link')
        .filter((l) => l.hasAttribute('aria-current')),
    ).toHaveLength(1);
  });

  it('contains the reduce-motion switch', () => {
    renderHeader();
    expect(
      within(screen.getByRole('banner')).getByRole('switch', { name: 'Reduce motion' }),
    ).toBeInTheDocument();
  });

  it('uses no root-relative or external URLs (GitHub Pages base path safety)', () => {
    renderHeader();
    for (const link of within(screen.getByRole('banner')).getAllByRole('link')) {
      expect(link.getAttribute('href')).toMatch(/^#[a-z-]+$/);
    }
  });
});
