/**
 * Heritage features (Phase 3 Step 3.4, Perak discoveries Step 4.4, Kuala Lumpur
 * discoveries Step 5.4): disclosure behaviour, keyboard use, no WebGL, and isolation
 * between chapters.
 */
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../App.tsx';
import { HERITAGE_INTRO, penangFeatures } from '../../content/heritage.ts';
import { klDiscoveries } from '../../content/kualaLumpurHeritage.ts';
import { perakDiscoveries } from '../../content/perakHeritage.ts';
import { chapterContent } from '../../content/story.ts';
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

describe('Discovery exhibits (Phase 6)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('opens each panel directly beneath its own button, after the instruction', () => {
    render(<HeritageFeatures idPrefix="penang" intro={HERITAGE_INTRO} features={penangFeatures} />);
    const prompt = screen.getByText(HERITAGE_INTRO.prompt);
    const list = screen.getByRole('list');
    // The instruction comes before the exhibits it describes.
    expect(prompt.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    for (const feature of penangFeatures) {
      const button = toggle(feature.title);
      const controlled = document.getElementById(button.getAttribute('aria-controls') ?? '');
      // Same list item, immediately after the button: the content opens where it was chosen.
      expect(button.nextElementSibling).toBe(controlled);
      // The plus/minus indicator is decorative; the button's name is the title alone.
      expect(button.querySelector('.features__indicator')).toHaveAttribute('aria-hidden', 'true');
      expect(button).toHaveAccessibleName(feature.title);
    }
  });

  it('reveals the opened panel only as far as needed, and never on closing', async () => {
    // jsdom has no layout: model a button the visitor can see, 400px down the viewport.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ x: 0, y: 400, width: 300, height: 46 }),
    );
    const reveal = vi.fn();
    Element.prototype.scrollIntoView = reveal;
    const user = userEvent.setup();
    render(<HeritageFeatures idPrefix="penang" intro={HERITAGE_INTRO} features={penangFeatures} />);

    await user.click(toggle(walkway.title));
    expect(reveal).toHaveBeenCalledTimes(1);
    // 'nearest' does nothing when the panel's first lines are already in sight, and no
    // behaviour is forced, so the page's own scroll-behavior (instant when motion is
    // reduced) applies.
    expect(reveal).toHaveBeenCalledWith({ block: 'nearest' });
    expect(reveal.mock.contexts[0]).toBe(
      within(panel(walkway.title) as HTMLElement).getByText(walkway.place.text, { exact: false }),
    );

    await user.click(toggle(walkway.title)); // closing
    expect(reveal).toHaveBeenCalledTimes(1);
    toggle(walkway.title).focus();
    await user.keyboard('{Enter}');
    await user.keyboard('{Escape}'); // Escape closes, focus returns, nothing scrolls
    expect(reveal).toHaveBeenCalledTimes(2);
    expect(toggle(walkway.title)).toHaveFocus();
    // @ts-expect-error jsdom has no scrollIntoView; remove the test double again.
    delete Element.prototype.scrollIntoView;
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

describe('Kuala Lumpur heritage discoveries', () => {
  const kl = () => document.getElementById('kuala-lumpur') as HTMLElement;
  const perak = () => document.getElementById('perak') as HTMLElement;
  const [houses, skyline] = klDiscoveries as [
    (typeof klDiscoveries)[number],
    (typeof klDiscoveries)[number],
  ];
  const button = (title: string) => within(kl()).getByRole('button', { name: title });
  const open = (title: string) => within(kl()).queryByRole('group', { name: title });

  it('open, switch and close inside the Kuala Lumpur chapter, with sources, without WebGL', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByTestId('stage')).toHaveAttribute('data-state', 'fallback');
    const historyLength = window.history.length;

    await user.click(button(houses.title));
    expect(button(houses.title)).toHaveAttribute('aria-expanded', 'true');
    expect(button(houses.title)).toHaveAttribute(
      'aria-controls',
      (open(houses.title) as HTMLElement).id,
    );
    // Each discovery says it lies beyond the stylised scene.
    expect(open(houses.title)).toHaveTextContent('Beyond the scene');
    await user.click(button(skyline.title));
    expect(open(houses.title)).toBeNull();
    for (const discovery of klDiscoveries) {
      await user.click(button(discovery.title));
      const links = within(open(discovery.title) as HTMLElement).getAllByRole('link');
      for (const source of discovery.sources) {
        const link = links.find((element) => element.getAttribute('href') === source.href);
        // Named after the source, and opening safely in a new tab.
        expect(link).toHaveAccessibleName(expect.stringContaining(source.label));
        expect(link).toHaveAttribute('target', '_blank');
        expect(link?.getAttribute('rel')).toContain('noopener');
      }
    }

    // Close and Escape return focus to the discovery's button; the URL never changes.
    const last = klDiscoveries.at(-1) as (typeof klDiscoveries)[number];
    await user.click(screen.getByRole('button', { name: `Close: ${last.title}` }));
    expect(open(last.title)).toBeNull();
    expect(button(last.title)).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(open(last.title)).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(open(last.title)).toBeNull();
    expect(button(last.title)).toHaveFocus();
    expect(window.location.hash).toBe('');
    expect(window.history.length).toBe(historyLength);
  });

  it('opening one closes an open Perak discovery, and never asks Penang for a highlight', async () => {
    const user = userEvent.setup();
    render(<App />);
    const [discovery] = perakDiscoveries as [(typeof perakDiscoveries)[number]];

    await user.click(within(perak()).getByRole('button', { name: discovery.title }));
    await user.click(button(houses.title));
    expect(within(perak()).queryByRole('group', { name: discovery.title })).toBeNull();
    expect(open(houses.title)).toBeInTheDocument();
    expect(featureStore.get()).toBe(houses.id);
    expect(penangFeatures.some((feature) => feature.id === featureStore.get())).toBe(false);
  });

  it('keeps feature and beat ids unique across all three chapters', async () => {
    const ids = Object.values(chapterContent).flatMap((chapter) => [
      ...chapter.beats.map((beat) => beat.id),
      ...(chapter.features?.items.map((feature) => feature.id) ?? []),
    ]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const discovery of klDiscoveries) expect(discovery.id).toMatch(/^kl-discovery-/);

    const user = userEvent.setup();
    render(<App />);
    const domIds = () => Array.from(document.querySelectorAll('[id]'), (element) => element.id);
    for (const discovery of klDiscoveries) {
      await user.click(button(discovery.title));
      expect(new Set(domIds()).size).toBe(domIds().length);
    }
  });
});

describe('Viewport across chapters', () => {
  // jsdom has no layout, so the geometry is modelled: the Kuala Lumpur buttons sit at
  // `top` while a Perak panel is open above them, and move up by the panel's height when
  // it closes, unless the browser's native scroll anchoring has already compensated.
  const PANEL = 485;
  const [discovery] = perakDiscoveries as [(typeof perakDiscoveries)[number]];
  const [houses] = klDiscoveries as [(typeof klDiscoveries)[number]];

  function setup({ top, nativeAnchoring }: { top: number; nativeAnchoring: boolean }) {
    const perakOpen = () => document.getElementById(`${discovery.id}-panel`)?.hidden === false;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const inKL = this.closest('[data-chapter="kl"]') !== null;
      const y = inKL && !perakOpen() && !nativeAnchoring ? top - PANEL : top;
      return DOMRect.fromRect({ x: 0, y, width: 300, height: 46 });
    });
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
    render(
      <>
        <div>
          <HeritageFeatures
            idPrefix="perak"
            intro={chapterContent.perak.features!.intro}
            features={perakDiscoveries}
          />
        </div>
        <div data-chapter="kl">
          <HeritageFeatures
            idPrefix="kuala-lumpur"
            intro={chapterContent['kuala-lumpur'].features!.intro}
            features={klDiscoveries}
          />
        </div>
      </>,
    );
    return { user: userEvent.setup(), scrollBy };
  }

  afterEach(() => vi.restoreAllMocks());

  it('keeps the activated button in place when an earlier chapter’s panel collapses', async () => {
    const { user, scrollBy } = setup({ top: 400, nativeAnchoring: false });
    await user.click(toggle(discovery.title));
    expect(scrollBy).not.toHaveBeenCalled();

    await user.click(toggle(houses.title));
    expect(panel(discovery.title)).toBeNull();
    expect(panel(houses.title)).toBeInTheDocument();
    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy).toHaveBeenCalledWith({ top: -PANEL, behavior: 'instant' });
  });

  it('adds nothing when native scroll anchoring has already kept the button in place', async () => {
    const { user, scrollBy } = setup({ top: 400, nativeAnchoring: true });
    await user.click(toggle(discovery.title));
    await user.click(toggle(houses.title));
    expect(panel(houses.title)).toBeInTheDocument();
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('adds nothing when no earlier panel collapses, or within one chapter', async () => {
    const { user, scrollBy } = setup({ top: 400, nativeAnchoring: false });
    const [, villages] = klDiscoveries as [unknown, (typeof klDiscoveries)[number]];
    await user.click(toggle(houses.title));
    await user.click(toggle(villages.title));
    await user.click(toggle(villages.title));
    await user.keyboard('{Enter}');
    await user.keyboard('{Escape}');
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('leaves a button that was out of view to the browser', async () => {
    const { user, scrollBy } = setup({ top: -120, nativeAnchoring: false });
    await user.click(toggle(discovery.title));
    await user.click(toggle(houses.title));
    expect(panel(houses.title)).toBeInTheDocument();
    expect(scrollBy).not.toHaveBeenCalled();
  });
});
