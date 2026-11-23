/**
 * Documentary photographs (Phase 6): metadata completeness, the figure's markup and
 * attribution, where each plate sits in the story, and the optional photo in the Penang
 * five-foot-way discovery.
 */
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../App.tsx';
import { penangFeatures } from '../../content/heritage.ts';
import { klDiscoveries } from '../../content/kualaLumpurHeritage.ts';
import { perakDiscoveries } from '../../content/perakHeritage.ts';
import {
  kualaLumpurKampungBaru,
  kualaLumpurSkyline2023,
  penangFiveFootWay,
  penangStreetJunction,
  perakGuaKajang,
  photographs,
} from '../../content/photographs.ts';
import { creditId } from '../../content/colophon.ts';
import { chapterContent } from '../../content/story.ts';
import { featureStore } from '../../engine/featureStore.ts';
import { DocumentaryPlate } from './DocumentaryPlate.tsx';

afterEach(() => {
  featureStore.select(null);
  vi.unstubAllGlobals();
});

const CC_DEED =
  /^https:\/\/creativecommons\.org\/(licenses\/(by|by-sa)|publicdomain\/zero)\/\d\.\d\/$/;

/** The photographs shown only in the epilogue, as each place's memory. */
const EPILOGUE_ONLY = [penangStreetJunction, kualaLumpurSkyline2023];

describe('photograph records', () => {
  it('are complete for every photograph', () => {
    expect(photographs).toHaveLength(6);
    expect(new Set(photographs.map((photo) => photo.id)).size).toBe(6);
    for (const photo of photographs) {
      for (const field of ['alt', 'caption', 'title', 'credit', 'sourceName', 'changes'] as const) {
        expect(photo[field].trim(), `${photo.id}.${field}`).not.toBe('');
      }
      expect(photo.sourceUrl).toMatch(/^https:\/\//);
      expect(photo.licence.url).toMatch(CC_DEED);
      expect(photo.licence.name).toMatch(/^CC( BY(-SA)?|0) \d\.\d$/);
      expect(photo.width).toBeGreaterThan(0);
      expect(photo.height).toBeGreaterThan(0);
      // Every listed width is a local (Vite-managed) WebP, never an external URL.
      const candidates = photo.srcSet.split(', ');
      expect(candidates.length).toBeGreaterThanOrEqual(2);
      for (const candidate of candidates) {
        expect(candidate).toMatch(/\.webp \d+w$/);
        expect(candidate).not.toMatch(/^https?:/);
      }
      expect(photo.srcSet).toContain(photo.src);
    }
  });

  it('records the ShareAlike licence of each adapted ShareAlike photograph', () => {
    expect(kualaLumpurKampungBaru.licence.name).toBe('CC BY-SA 4.0');
    expect(penangStreetJunction.licence.name).toBe('CC BY-SA 2.0');
    const shareAlike = [kualaLumpurKampungBaru, penangStreetJunction];
    for (const photo of shareAlike) {
      expect(photo.adaptationLicence).toEqual(photo.licence);
    }
    for (const photo of photographs.filter((p) => !shareAlike.includes(p))) {
      expect(photo.licence.name).not.toContain('SA');
      expect(photo.adaptationLicence).toBeUndefined();
    }
  });

  it('records the epilogue photographs as their sources give them', () => {
    expect(penangStreetJunction.credit).toBe('Sheba_Also');
    expect(penangStreetJunction.changes).toMatch(/border removed by cropping/i);
    expect(kualaLumpurSkyline2023.credit).toBe('Wiki Farazi');
    expect(kualaLumpurSkyline2023.licence).toEqual({
      name: 'CC0 1.0',
      url: 'https://creativecommons.org/publicdomain/zero/1.0/',
    });
    expect(kualaLumpurSkyline2023.caption).toBe(
      'Kampung Baru and Kuala Lumpur’s changing skyline, August 2023.',
    );
    // No claim that the houses are traditional timber houses.
    expect(`${kualaLumpurSkyline2023.alt} ${kualaLumpurSkyline2023.caption}`).not.toMatch(
      /timber|traditional/i,
    );
  });

  it('credits the Perak photograph as its source requires, and never as Perak Man’s cave', () => {
    expect(perakGuaKajang.credit).toBe('Alagappan Ramanathan (distributed via imaggeo.egu.eu)');
    // The chapter plate's title and context together say Perak Man came from another cave.
    expect(perakGuaKajang.caption).toBe('Gua Kajang, Lenggong Valley, Perak.');
    expect(perakGuaKajang.context).toBe(
      'A limestone cave first excavated in 1917, where prehistoric burials have been found. Perak Man came from a different cave, Gua Gunung Runtuh.',
    );
    expect(`${perakGuaKajang.caption} ${perakGuaKajang.context}`).not.toMatch(
      /separate limestone rock shelter/i,
    );
    // The epilogue memory caption draws no comparison at all.
    expect(perakGuaKajang.memoryCaption).toBe(
      'Gua Kajang, a prehistoric limestone cave site in the Lenggong Valley, Perak.',
    );
    const memory = `${perakGuaKajang.alt} ${perakGuaKajang.memoryCaption} ${perakGuaKajang.title}`;
    expect(memory).not.toMatch(/Gunung Runtuh|Perak Man/i);
  });
});

describe('DocumentaryPlate', () => {
  it('is a figure with a responsive, lazy, dimensioned image', () => {
    render(<DocumentaryPlate photo={perakGuaKajang} />);
    const figure = screen.getByRole('figure', { name: perakGuaKajang.caption });
    const image = within(figure).getByRole('img', { name: perakGuaKajang.alt });
    expect(image).toHaveAttribute('src', perakGuaKajang.src);
    expect(image).toHaveAttribute('srcset', perakGuaKajang.srcSet);
    expect(image.getAttribute('sizes')).toBeTruthy();
    expect(image).toHaveAttribute('width', '800');
    expect(image).toHaveAttribute('height', '600');
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveAttribute('decoding', 'async');
  });

  it('reserves its space and creates the image only once it nears the viewport', () => {
    let notify: (entries: Partial<IntersectionObserverEntry>[]) => void = () => {};
    const observe = vi.fn();
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: typeof notify, options: IntersectionObserverInit) {
          notify = callback;
          expect(options.rootMargin).toBe('75% 0px');
        }
        observe = observe;
        disconnect = vi.fn();
      },
    );
    const { container } = render(<DocumentaryPlate photo={perakGuaKajang} />);
    const frame = container.querySelector<HTMLElement>('.plate__frame')!;
    expect(frame.style.aspectRatio).toBe('800 / 600');
    expect(observe).toHaveBeenCalledWith(frame);
    expect(container.querySelector('img')).toBeNull();
    // The caption and credit are there from the start.
    expect(screen.getByRole('figure', { name: perakGuaKajang.caption })).toBeInTheDocument();

    act(() => notify([{ isIntersecting: true }]));
    expect(screen.getByRole('img', { name: perakGuaKajang.alt })).toHaveAttribute(
      'loading',
      'lazy',
    );
  });

  it('shows the caption and a full credit with safe external links', () => {
    const { container } = render(<DocumentaryPlate photo={kualaLumpurKampungBaru} />);
    const caption = container.querySelector('figcaption');
    expect(caption).toHaveTextContent('Kampung Baru, Kuala Lumpur · September 2010');
    expect(caption).toHaveTextContent('by Elisa.rolle, Wikimedia Commons, CC BY-SA 4.0');
    expect(caption).toHaveTextContent('This adapted image is licensed under CC BY-SA 4.0');

    const source = screen.getByRole('link', { name: /Kampung Baru, Kuala Lumpur, 2010/ });
    expect(source).toHaveAttribute('href', kualaLumpurKampungBaru.sourceUrl);
    const licences = screen.getAllByRole('link', { name: /CC BY-SA 4\.0/ });
    expect(licences).toHaveLength(2);
    for (const link of [source, ...licences]) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link.getAttribute('rel')).toContain('noopener');
      expect(link.getAttribute('rel')).toContain('noreferrer');
      expect(link).toHaveAccessibleName(expect.stringContaining('(opens in a new tab)'));
    }
    expect(licences[0]).toHaveAttribute('href', 'https://creativecommons.org/licenses/by-sa/4.0/');
  });

  it('sets the label as title, context, then credit, and names the figure by its title', () => {
    const { container } = render(<DocumentaryPlate photo={perakGuaKajang} />);
    const caption = container.querySelector('figcaption')!;
    expect([...caption.children].map((part) => part.className)).toEqual([
      'plate__text',
      'plate__context',
      'plate__credit',
    ]);
    expect(caption.querySelector('.plate__context')).toHaveTextContent(perakGuaKajang.context!);
    expect(screen.getByRole('figure', { name: perakGuaKajang.caption })).toBeInTheDocument();
  });

  it('numbers the plate and links the number to its credit, moving focus there', async () => {
    const user = userEvent.setup();
    render(
      <>
        <DocumentaryPlate photo={kualaLumpurKampungBaru} />
        <ol>
          <li id={creditId(kualaLumpurKampungBaru)} tabIndex={-1} />
        </ol>
      </>,
    );
    const number = screen.getByRole('link', { name: 'Plate 03·1, image credit' });
    expect(number).toHaveAttribute('href', `#${creditId(kualaLumpurKampungBaru)}`);
    expect(number).not.toHaveAttribute('target');
    // The number sits above the photograph, with its gold thread, outside the caption.
    expect(number.closest('.plate__head')?.nextElementSibling).toHaveClass('plate__frame');
    expect(number.closest('figcaption')).toBeNull();
    await user.click(number);
    expect(document.getElementById(creditId(kualaLumpurKampungBaru))).toHaveFocus();
  });

  it('opts into the once-only entrance unless it is shown inside a discovery panel', () => {
    const { container, rerender } = render(<DocumentaryPlate photo={penangFiveFootWay} />);
    expect(container.querySelector('figure')).toHaveAttribute('data-reveal', '');
    rerender(<DocumentaryPlate photo={penangFiveFootWay} reveal={false} />);
    expect(container.querySelector('figure')).not.toHaveAttribute('data-reveal');
    expect(container.querySelector('.plate__thread')).not.toBeNull();
  });

  it('omits the adaptation sentence for photographs without ShareAlike', () => {
    const { container } = render(<DocumentaryPlate photo={perakGuaKajang} />);
    expect(container.querySelector('figcaption')).not.toHaveTextContent('adapted image');
    expect(container.querySelector('figcaption')).toHaveTextContent(
      'by Alagappan Ramanathan (distributed via imaggeo.egu.eu), Imaggeo, CC BY 3.0',
    );
  });
});

describe('plates in the story', () => {
  it('places each main plate once, in its chapter, without moving the copy', () => {
    render(<App />);
    const penang = document.getElementById('penang')!;
    const perak = document.getElementById('perak')!;
    const kl = document.getElementById('kuala-lumpur')!;

    // Penang and Kuala Lumpur: right after the chapter opening, before the features.
    for (const [section, id] of [
      [penang, 'photo-penang-shophouses'],
      [kl, 'photo-kuala-lumpur-kampung-baru'],
    ] as const) {
      const plate = section.querySelector(`#${id}`)!;
      expect(plate.previousElementSibling).toHaveClass('chapter-section__opening');
      // Phase 7B: Penang's text-free camera passage sits between its plate and features.
      const next =
        section === penang
          ? plate.nextElementSibling?.nextElementSibling
          : plate.nextElementSibling;
      if (section === penang) expect(plate.nextElementSibling).toHaveClass('chapter-passage');
      expect(next).toHaveClass('features');
    }

    // Perak: directly after Beat 03 "Beneath the limestone", inside the beats grid.
    const beat03 = within(perak).getByRole('article', { name: 'Beneath the limestone' });
    expect(beat03.nextElementSibling).toHaveAttribute('id', 'photo-perak-gua-kajang');
    expect(beat03.nextElementSibling).toHaveClass('plate--beside');

    // Exactly the approved photographs, each once (the discovery photo stays closed);
    // the epilogue remembers the three places under memory ids of their own, and its two
    // epilogue-only photographs never appear in a chapter.
    expect(document.querySelectorAll('.chapter-section figure.plate')).toHaveLength(4);
    expect(document.querySelectorAll('#epilogue figure.plate--memory')).toHaveLength(3);
    for (const photo of photographs.filter((p) => !EPILOGUE_ONLY.includes(p))) {
      expect(document.querySelectorAll(`#${photo.id}`)).toHaveLength(1);
    }
    for (const photo of EPILOGUE_ONLY) {
      expect(document.querySelectorAll(`#${photo.id}`)).toHaveLength(0);
      expect(document.querySelectorAll(`#epilogue #memory-${photo.id}`)).toHaveLength(1);
      expect(document.querySelectorAll(`.chapter-section #memory-${photo.id}`)).toHaveLength(0);
    }
    // No duplicate ids anywhere on the page.
    const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
    expect(ids.length - new Set(ids).size).toBe(0);
    // Every beat is still rendered, in order.
    for (const chapter of [penang, perak, kl]) {
      expect(within(chapter).getAllByRole('article')).toHaveLength(4);
    }
  });

  it('numbers every plate once, and links both Gua Kajang plates to its one credit', () => {
    render(<App />);
    const numbers = [...document.querySelectorAll<HTMLAnchorElement>('a.plate__number')];
    const shown = numbers.map((link) => [
      link.closest('figure')!.id,
      link.textContent!.replace(', image credit', ''),
    ]);
    expect(shown).toEqual([
      ['photo-penang-shophouses', 'Plate 01·1'],
      ['photo-penang-five-foot-way', 'Plate 01·2'],
      ['photo-perak-gua-kajang', 'Plate 02·1'],
      ['photo-kuala-lumpur-kampung-baru', 'Plate 03·1'],
      ['memory-photo-penang-street-junction', 'Plate E·1'],
      ['memory-photo-perak-gua-kajang', 'Plate E·2'],
      ['memory-photo-kuala-lumpur-skyline-2023', 'Plate E·3'],
    ]);
    // Each number leads to an existing credit entry, which can take focus.
    for (const link of numbers) {
      const photo = photographs.find((p) => link.closest('figure')!.id.endsWith(p.id))!;
      expect(link.getAttribute('href')).toBe(`#${creditId(photo)}`);
      expect(document.getElementById(creditId(photo))).toHaveAttribute('tabindex', '-1');
    }
    const kajang = numbers.filter((link) => link.closest('figure')!.id.endsWith(perakGuaKajang.id));
    expect(kajang).toHaveLength(2);
    // A photograph shown only in the epilogue is numbered there by its own plate number.
    for (const photo of EPILOGUE_ONLY) {
      expect(document.querySelector(`#memory-${photo.id} a.plate__number`)?.textContent).toContain(
        `Plate ${photo.plate}`,
      );
    }
  });

  it('keeps the plate content in step with the chapter config', () => {
    // The chapter plates are unchanged; only the epilogue memories differ.
    expect(chapterContent.penang.plate?.photo.id).toBe('photo-penang-shophouses');
    expect(chapterContent['kuala-lumpur'].plate?.photo).toBe(kualaLumpurKampungBaru);
    expect(chapterContent.penang.memoryPhoto).toBe(penangStreetJunction);
    expect(chapterContent['kuala-lumpur'].memoryPhoto).toBe(kualaLumpurSkyline2023);
    expect(chapterContent.perak.memoryPhoto).toBeUndefined();
    expect(chapterContent.penang.plate?.after).toBe('lede');
    expect(chapterContent['kuala-lumpur'].plate?.after).toBe('lede');
    const after = chapterContent.perak.plate?.after;
    expect(chapterContent.perak.beats.find((beat) => beat.id === after)?.heading).toBe(
      'Beneath the limestone',
    );
  });
});

describe('the five-foot-way discovery photograph', () => {
  it('is the only discovery with a photograph', () => {
    const withPhoto = [...penangFeatures, ...perakDiscoveries, ...klDiscoveries].filter(
      (feature) => feature.photo,
    );
    expect(withPhoto.map((feature) => feature.id)).toEqual(['feature-five-foot-way']);
    expect(withPhoto[0]!.photo).toBe(penangFiveFootWay);
  });

  it('appears only while its panel is open, with keyboard close and focus return intact', async () => {
    const user = userEvent.setup();
    render(<App />);
    const penang = document.getElementById('penang')!;
    const toggle = within(penang).getByRole('button', { name: 'The five-foot way' });
    expect(document.getElementById('photo-penang-five-foot-way')).not.toBeVisible();

    toggle.focus();
    await user.keyboard('{Enter}');
    const panel = within(penang).getByRole('group', { name: 'The five-foot way' });
    const figure = within(panel).getByRole('figure', { name: penangFiveFootWay.caption });
    expect(within(figure).getByRole('img', { name: penangFiveFootWay.alt })).toHaveAttribute(
      'loading',
      'lazy',
    );
    // The sources and the Close button are still there, after the photograph.
    expect(within(panel).getByRole('link', { name: /Shophouses/ })).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: /^Close/ })).toBeInTheDocument();

    await user.keyboard('{Tab}');
    await user.keyboard('{Escape}');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveFocus();
    expect(figure).not.toBeVisible();
  });
});
