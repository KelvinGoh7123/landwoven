/** Heritage features (Phase 3 Step 3.4): disclosure behaviour, keyboard use, no WebGL. */
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../../App.tsx';
import { penangFeatures } from '../../content/heritage.ts';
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
    render(<HeritageFeatures idPrefix="penang" features={penangFeatures} />);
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
    render(<HeritageFeatures idPrefix="penang" features={penangFeatures} />);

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
