/**
 * Heritage features (Phase 3 Step 3.4, Perak discoveries Step 4.4): disclosure
 * behaviour, keyboard use, no WebGL, and isolation between chapters.
 */
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../../App.tsx';
import { HERITAGE_INTRO, penangFeatures } from '../../content/heritage.ts';
import { perakDiscoveries } from '../../content/perakHeritage.ts';
import { featureStore } from '../../engine/featureStore.ts';
import { HeritageFeatures } from './HeritageFeatures.tsx';

const [walkway, shutters] = penangFeatures as [
  (typeof penangFeatures)[number],
  (typeof penangFeatures)[number],
];

const toggle = (title: string) => screen.getByRole('button', { name: title });
const panel = (title: string) => screen.queryByRole('group', { name: title });

afterEach(() => featureStore.select(null));

describe('HeritageFeatures', () => {
  it('opens one feature at a time and closes it again from its button', async () => {
    const user = userEvent.setup();
    render(<HeritageFeatures idPrefix="penang" intro={HERITAGE_INTRO} features={penangFeatures} />);
    for (const feature of penangFeatures) {
      expect(toggle(feature.title)).toHaveAttribute('aria-expanded', 'false');
      expect(panel(feature.title)).toBeNull();
    }

    await user.click(toggle(walkway.title));
    expect(toggle(walkway.title)).toHaveAttribute('aria-expanded', 'true');
    expect(panel(walkway.title)).toBeInTheDocument();

    await user.click(toggle(shutters.title));
    expect(toggle(walkway.title)).toHaveAttribute('aria-expanded', 'false');
    expect(panel(walkway.title)).toBeNull();
    expect(panel(shutters.title)).toBeInTheDocument();

    await user.click(toggle(shutters.title));
    expect(toggle(shutters.title)).toHaveAttribute('aria-expanded', 'false');
    expect(panel(shutters.title)).toBeNull();
    expect(window.location.hash).toBe('');
  });

  it('works from the keyboard; Close and Escape return focus to the feature button', async () => {
    const user = userEvent.setup();
    render(<HeritageFeatures idPrefix="penang" intro={HERITAGE_INTRO} features={penangFeatures} />);

    toggle(walkway.title).focus();
    await user.keyboard('{Enter}');
    expect(panel(walkway.title)).toBeInTheDocument();
    expect(toggle(walkway.title)).toHaveFocus();

    await user.click(screen.getByRole('button', { name: `Close: ${walkway.title}` }));
    expect(panel(walkway.title)).toBeNull();
    expect(toggle(walkway.title)).toHaveFocus();

    await user.keyboard(' ');
    expect(panel(walkway.title)).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(panel(walkway.title)).toBeNull();
    expect(toggle(walkway.title)).toHaveFocus();
  });

  it('gives the same sourced explanations without WebGL, inside the Penang chapter', async () => {
    const user = userEvent.setup();
    render(<App />); // the test setup reports no WebGL, so the Stage is its static fallback
    expect(screen.getByTestId('stage')).toHaveAttribute('data-state', 'fallback');
    const penang = document.getElementById('penang') as HTMLElement;

    for (const feature of penangFeatures) {
      await user.click(within(penang).getByRole('button', { name: feature.title }));
      const open = within(penang).getByRole('group', { name: feature.title });
      for (const source of feature.sources) {
        expect(
          within(open)
            .getAllByRole('link')
            .some((link) => link.getAttribute('href') === source.href),
        ).toBe(true);
      }
    }
  });
});

describe('Perak archaeological discoveries', () => {
  const perak = () => document.getElementById('perak') as HTMLElement;
  const penang = () => document.getElementById('penang') as HTMLElement;

  it('open, switch and close inside the Perak chapter, with sources, without WebGL', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByTestId('stage')).toHaveAttribute('data-state', 'fallback');
    const [first, second] = perakDiscoveries as [
      (typeof perakDiscoveries)[number],
      (typeof perakDiscoveries)[number],
    ];
    const button = (title: string) => within(perak()).getByRole('button', { name: title });
    const open = (title: string) => within(perak()).queryByRole('group', { name: title });

    await user.click(button(first.title));
    expect(button(first.title)).toHaveAttribute('aria-expanded', 'true');
    expect(open(first.title)).toHaveTextContent('Beyond the scene');
    await user.click(button(second.title));
    expect(open(first.title)).toBeNull();
    const panelEl = open(second.title) as HTMLElement;
    for (const source of second.sources) {
      expect(
        within(panelEl)
          .getAllByRole('link')
          .some((link) => link.getAttribute('href') === source.href),
      ).toBe(true);
    }
    // Escape closes it and returns focus to its button; the URL never changes.
    button(second.title).focus();
    await user.keyboard('{Escape}');
    expect(open(second.title)).toBeNull();
    expect(button(second.title)).toHaveFocus();
    expect(window.location.hash).toBe('');
  });

  it('never shares state with Penang: one open feature on the page, no Penang highlight', async () => {
    const user = userEvent.setup();
    render(<App />);
    const [walkwayFeature] = penangFeatures as [(typeof penangFeatures)[number]];
    const [discovery] = perakDiscoveries as [(typeof perakDiscoveries)[number]];

    await user.click(within(penang()).getByRole('button', { name: walkwayFeature.title }));
    await user.click(within(perak()).getByRole('button', { name: discovery.title }));
    expect(within(penang()).queryByRole('group', { name: walkwayFeature.title })).toBeNull();
    expect(featureStore.get()).toBe(discovery.id);
    // The Penang street only highlights its own features.
    expect(penangFeatures.some((feature) => feature.id === featureStore.get())).toBe(false);
  });

  it('keeps every element id on the page unique, with every panel open in turn', async () => {
    const user = userEvent.setup();
    render(<App />);
    const ids = () => Array.from(document.querySelectorAll('[id]'), (element) => element.id);
    for (const discovery of perakDiscoveries) {
      await user.click(within(perak()).getByRole('button', { name: discovery.title }));
      expect(new Set(ids()).size).toBe(ids().length);
    }
  });
});
