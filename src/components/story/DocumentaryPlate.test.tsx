/**
 * Documentary photographs (Phase 6): metadata completeness, the figure's markup and
 * attribution, and where each plate sits in the story. Phase 8A: the chapter exhibits
 * among the beats, their "Documentary photograph" label, Perak's "Interpretive landscape"
 * and Penang's optional "Look closer".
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
  penangLimJetty,
  penangShophouses,
  penangStreetJunction,
  perakGuaKajang,
  perakLenggongAerial,
  photographs,
} from '../../content/photographs.ts';
import { creditId } from '../../content/colophon.ts';
import { chapterContent, memoryPhotoOf } from '../../content/story.ts';
import { featureStore } from '../../engine/featureStore.ts';
import { DocumentaryPlate } from './DocumentaryPlate.tsx';

afterEach(() => {
  featureStore.select(null);
  vi.unstubAllGlobals();
});

const CC_DEED =
  /^https:\/\/creativecommons\.org\/(licenses\/(by|by-sa)|publicdomain\/zero)\/\d\.\d\/$/;

/** Phase 8C.2.3: the one photograph under the Pexels Licence (not Creative Commons). */
const PEXELS = [perakLenggongAerial];

/** The photograph shown only in the epilogue, as Penang's memory (Phase 8A: one). */
const EPILOGUE_ONLY = [penangStreetJunction];

describe('photograph records', () => {
  it('are complete for every photograph', () => {
    expect(photographs).toHaveLength(8);
    expect(new Set(photographs.map((photo) => photo.id)).size).toBe(8);
    for (const photo of photographs) {
      for (const field of ['alt', 'caption', 'title', 'credit', 'sourceName', 'changes'] as const) {
        expect(photo[field].trim(), `${photo.id}.${field}`).not.toBe('');
      }
      expect(photo.sourceUrl).toMatch(/^https:\/\//);
      if (PEXELS.includes(photo)) {
        // Never presented as a Creative Commons licence.
        expect(photo.licence).toEqual({
          name: 'Pexels Licence',
          url: 'https://www.pexels.com/license/',
        });
        expect(photo.sourceName).toBe('Pexels');
      } else {
        expect(photo.licence.url).toMatch(CC_DEED);
        expect(photo.licence.name).toMatch(/^CC( BY(-SA)?|0) \d\.\d$/);
      }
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
    // Phase 8C.2.4B: Lim Jetty; ShareAlike covers the adapted photograph only.
    expect(penangLimJetty.licence).toEqual({
      name: 'CC BY-SA 4.0',
      url: 'https://creativecommons.org/licenses/by-sa/4.0/',
    });
    const shareAlike = [kualaLumpurKampungBaru, penangStreetJunction, penangLimJetty];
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

    // Kuala Lumpur: right after the chapter opening, before the features. Phases 7B and
    // 7C: the text-free camera passage sits between its plate and features.
    const klPlate = kl.querySelector('#photo-kuala-lumpur-kampung-baru')!;
    expect(klPlate.previousElementSibling).toHaveClass('chapter-section__opening');
    expect(klPlate.nextElementSibling).toHaveClass('chapter-passage');
    expect(klPlate.nextElementSibling?.nextElementSibling).toHaveClass('features');

    // Phase 8C.2.4B (Direction B): Penang has no plate after its opening any more; the
    // passage follows the opening, and the shophouse photograph is the cinematic plate
    // between "Arrival by sea" and "Shop below, home above", once.
    const passage = document.getElementById('penang-passage')!;
    expect(passage.previousElementSibling).toHaveClass('chapter-section__opening');
    expect(passage.nextElementSibling).toHaveClass('features');
    const shophouses = penang.querySelector('#photo-penang-shophouses')!;
    expect(shophouses).toHaveClass('cine-plate', 'cine-plate--full');
    expect(shophouses.previousElementSibling).toBe(
      within(penang).getByRole('article', { name: 'Arrival by sea' }),
    );
    expect(shophouses.nextElementSibling).toBe(
      within(penang).getByRole('article', { name: 'Shop below, home above' }),
    );
    // Lim Jetty, the quieter secondary exhibit, straight after the beat about the jetties.
    const jetties = within(penang).getByRole('article', { name: 'The clan jetties' });
    expect(jetties.nextElementSibling).toHaveAttribute('id', 'photo-penang-lim-jetty');
    expect(jetties.nextElementSibling).toHaveClass('plate', 'plate--exhibit', 'plate--secondary');
    expect(jetties.nextElementSibling).not.toHaveClass('cine-plate');

    // Phase 8A: each chapter's exhibit directly after the beat it follows, inside the
    // beats grid, which takes the exhibit's composition.
    for (const [section, beat, id, layout] of [
      [penang, 'Shop below, home above', 'photo-penang-five-foot-way', 'portrait'],
      [perak, 'Beneath the limestone', 'photo-perak-gua-kajang', 'evidence'],
    ] as const) {
      const article = within(section).getByRole('article', { name: beat });
      expect(article.nextElementSibling).toHaveAttribute('id', id);
      expect(article.nextElementSibling).toHaveClass('plate--exhibit', `plate--${layout}`);
      expect(article.parentElement).toHaveClass(`chapter-section__beats--${layout}`);
    }
    // Phase 8C.2.5: Kuala Lumpur's 2023 photograph is no longer an exhibit but the
    // chapter's framed cinematic plate, still straight after "A rising skyline", then
    // "Between two worlds"; its beats keep the plain alternating grid.
    const rising = within(kl).getByRole('article', { name: 'A rising skyline' });
    const skyline = rising.nextElementSibling!;
    expect(skyline).toHaveAttribute('id', 'photo-kuala-lumpur-skyline-2023');
    expect(skyline).toHaveClass('cine-plate', 'cine-plate--framed');
    expect(skyline).not.toHaveClass('plate--exhibit');
    expect(skyline.nextElementSibling).toBe(
      within(kl).getByRole('article', { name: 'Between two worlds' }),
    );
    expect(rising.parentElement!.className).toBe('chapter-section__beats');

    // Exactly the approved photographs, each once, all shown (none in a discovery now);
    // the epilogue remembers the three places under memory ids of their own, and its
    // epilogue-only photograph never appears in a chapter.
    // (Five until Phase 8C.2.5; Kuala Lumpur's 2023 photograph is a cinematic plate now.)
    expect(document.querySelectorAll('.chapter-section figure.plate')).toHaveLength(4);
    expect(document.querySelectorAll('.chapter-section figure.cine-plate')).toHaveLength(3);
    expect(document.querySelectorAll('.features figure')).toHaveLength(0);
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

  it('numbers every plate once, and links both Lenggong plates to its one credit', () => {
    render(<App />);
    const numbers = [...document.querySelectorAll<HTMLAnchorElement>('a.plate__number')];
    const shown = numbers.map((link) => [
      link.closest('figure')!.id,
      link.textContent!.replace(', image credit', ''),
    ]);
    expect(shown).toEqual([
      ['photo-penang-shophouses', 'Plate 01·1'],
      ['photo-penang-five-foot-way', 'Plate 01·2'],
      ['photo-penang-lim-jetty', 'Plate 01·3'],
      ['photo-perak-lenggong-aerial', 'Plate 02·1'],
      ['photo-perak-gua-kajang', 'Plate 02·2'],
      ['photo-kuala-lumpur-kampung-baru', 'Plate 03·1'],
      ['photo-kuala-lumpur-skyline-2023', 'Plate 03·2'],
      ['memory-photo-penang-street-junction', 'Plate E·1'],
      // Phase 8C.2.6: Perak is remembered by the Lenggong aerial (Gua Kajang until then).
      ['memory-photo-perak-lenggong-aerial', 'Plate E·2'],
      ['memory-photo-kuala-lumpur-kampung-baru', 'Plate E·3'],
    ]);
    // Each number leads to an existing credit entry, which can take focus.
    for (const link of numbers) {
      const photo = photographs.find((p) => link.closest('figure')!.id.endsWith(p.id))!;
      expect(link.getAttribute('href')).toBe(`#${creditId(photo)}`);
      expect(document.getElementById(creditId(photo))).toHaveAttribute('tabindex', '-1');
    }
    // The Lenggong aerial (Gua Kajang until Phase 8C.2.6) and the 2010 house are each shown
    // twice (chapter and epilogue), and both of their numbers lead to the one credit.
    for (const photo of [perakLenggongAerial, kualaLumpurKampungBaru]) {
      const twice = numbers.filter((link) => link.closest('figure')!.id.endsWith(photo.id));
      expect(twice).toHaveLength(2);
    }
    // Gua Kajang is shown once now, in the chapter.
    expect(
      numbers.filter((link) => link.closest('figure')!.id.endsWith(perakGuaKajang.id)),
    ).toHaveLength(1);
    // A photograph shown only in the epilogue is numbered there by its own plate number.
    for (const photo of EPILOGUE_ONLY) {
      expect(document.querySelector(`#memory-${photo.id} a.plate__number`)?.textContent).toContain(
        `Plate ${photo.plate}`,
      );
    }
  });

  it('keeps the plate content in step with the chapter config', () => {
    // Kuala Lumpur keeps its opening plate; Perak has none (its photograph is its
    // exhibit), and since Phase 8C.2.4B neither has Penang: its shophouse photograph is
    // the cinematic plate before the beat about shophouses, and Lim Jetty follows the
    // beat about the clan jetties.
    expect(chapterContent['kuala-lumpur'].plate?.photo).toBe(kualaLumpurKampungBaru);
    expect(chapterContent.perak.plate).toBeUndefined();
    expect(chapterContent.penang.plate).toBeUndefined();
    const reveal = chapterContent.penang.reveal!;
    expect(reveal.photo).toBe(penangShophouses);
    expect(chapterContent.penang.beats.find((beat) => beat.id === reveal.before)?.heading).toBe(
      'Shop below, home above',
    );
    const secondary = chapterContent.penang.secondaryExhibit!;
    expect(secondary.photo).toBe(penangLimJetty);
    expect(chapterContent.penang.beats.find((beat) => beat.id === secondary.after)?.heading).toBe(
      'The clan jetties',
    );
    expect(chapterContent.perak.secondaryExhibit).toBeUndefined();
    expect(chapterContent['kuala-lumpur'].secondaryExhibit).toBeUndefined();
    // Phase 8A: the exhibits, each after the beat it belongs with.
    const exhibits = [
      ['penang', penangFiveFootWay, 'Shop below, home above'],
      ['perak', perakGuaKajang, 'Beneath the limestone'],
    ] as const;
    for (const [id, photo, heading] of exhibits) {
      const exhibit = chapterContent[id].exhibit!;
      expect(exhibit.photo).toBe(photo);
      expect(chapterContent[id].beats.find((beat) => beat.id === exhibit.after)?.heading).toBe(
        heading,
      );
    }
    // Phase 8C.2.5: Kuala Lumpur has no exhibit; its 2023 photograph is the framed
    // cinematic plate before "Between two worlds", right after "A rising skyline".
    expect(chapterContent['kuala-lumpur'].exhibit).toBeUndefined();
    const klReveal = chapterContent['kuala-lumpur'].reveal!;
    expect(klReveal.photo).toBe(kualaLumpurSkyline2023);
    expect(klReveal.composition).toBe('framed');
    expect(
      chapterContent['kuala-lumpur'].beats.find((b) => b.id === klReveal.before)?.heading,
    ).toBe('Between two worlds');
    // The epilogue: Penang Street, the Lenggong aerial (Phase 8C.2.6; Gua Kajang until
    // then, still the chapter's exhibit) and (approved in Phase 8A) the 2010 house.
    expect(memoryPhotoOf(chapterContent.penang)).toBe(penangStreetJunction);
    expect(memoryPhotoOf(chapterContent.perak)).toBe(perakLenggongAerial);
    expect(chapterContent.perak.exhibit?.photo).toBe(perakGuaKajang);
    expect(memoryPhotoOf(chapterContent['kuala-lumpur'])).toBe(kualaLumpurKampungBaru);
    // The 2023 photograph is numbered as the chapter's second plate, no longer E·3.
    expect(kualaLumpurSkyline2023.plate).toBe('03·2');
  });
});

describe('Phase 8A labels', () => {
  it('names each exhibit and cinematic plate a documentary photograph, and only those', () => {
    render(<App />);
    const labelled = [...document.querySelectorAll('.plate__kind')].map((label) => [
      label.closest('figure')!.id,
      label.textContent,
    ]);
    expect(labelled).toEqual([
      ['photo-penang-shophouses', '· Documentary photograph'],
      ['photo-penang-five-foot-way', '· Documentary photograph'],
      ['photo-penang-lim-jetty', '· Documentary photograph'],
      ['photo-perak-lenggong-aerial', '· Documentary photograph'],
      ['photo-perak-gua-kajang', '· Documentary photograph'],
      ['photo-kuala-lumpur-skyline-2023', '· Documentary photograph'],
    ]);
    // The separating dot is decorative.
    expect(document.querySelector('.plate__kind [aria-hidden="true"]')).toHaveTextContent('·');
  });

  it('labels Perak’s landscape reveal as interpretive, in readable markup, once', () => {
    render(<App />);
    const reveal = document.getElementById('perak-passage')!;
    expect(reveal).not.toHaveAttribute('aria-hidden');
    expect(reveal).toHaveTextContent(/^Interpretive landscape$/);
    expect(document.querySelectorAll('.scene-label')).toHaveLength(1);
    // The other chapters' passages stay empty and hidden from assistive tech.
    for (const id of ['penang-passage', 'kuala-lumpur-passage']) {
      expect(document.getElementById(id)).toHaveAttribute('aria-hidden', 'true');
      expect(document.getElementById(id)).toBeEmptyDOMElement();
    }
  });
});

describe('the five-foot way', () => {
  it('keeps its discovery’s text, without a photograph of its own (it is the exhibit)', async () => {
    const user = userEvent.setup();
    const withPhoto = [...penangFeatures, ...perakDiscoveries, ...klDiscoveries].filter(
      (feature) => feature.photo,
    );
    expect(withPhoto).toHaveLength(0);
    render(<App />);
    const penang = document.getElementById('penang')!;
    const toggle = within(penang).getByRole('button', { name: 'The five-foot way' });
    toggle.focus();
    await user.keyboard('{Enter}');
    const panel = within(penang).getByRole('group', { name: 'The five-foot way' });
    expect(panel).toHaveTextContent(
      'In the scene The covered walkway behind the square pillars, under the upper floors.',
    );
    expect(panel).toHaveTextContent('kaki lima');
    expect(within(panel).queryByRole('figure')).toBeNull();
    expect(within(panel).getByRole('link', { name: /Shophouses/ })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(toggle).toHaveFocus();
  });
});

describe('Look closer', () => {
  const details = chapterContent.penang.exhibit!.details!;

  it('is the only one on the page, and the photograph needs none of it', () => {
    render(<App />);
    const buttons = screen.getAllByRole('button', { name: 'Look closer' });
    expect(buttons).toHaveLength(1);
    const figure = document.getElementById('photo-penang-five-foot-way')!;
    expect(figure).toContainElement(buttons[0]!);
    // Closed: no markers, the list hidden; the photograph, caption and credit all shown.
    expect(buttons[0]).toHaveAttribute('aria-expanded', 'false');
    expect(figure.querySelector('.plate__markers')).toBeNull();
    expect(document.getElementById(buttons[0]!.getAttribute('aria-controls')!)).not.toBeVisible();
    expect(within(figure).getByRole('img', { name: penangFiveFootWay.alt })).toBeVisible();
    expect(figure).toHaveTextContent(penangFiveFootWay.caption);
    expect(figure).toHaveTextContent('by LeonardKong, Wikimedia Commons, CC BY 2.0');
  });

  it('describes only what the photograph shows, plainly', () => {
    expect(details.length).toBeGreaterThanOrEqual(3);
    for (const detail of details) {
      // No dates, owners, uses or periods are read into the photograph.
      expect(detail.text).not.toMatch(/\d{3,4}|century|built|owned|used for|originally|period/i);
      expect(detail.x).toBeGreaterThan(5);
      expect(detail.x).toBeLessThan(95);
      expect(detail.y).toBeGreaterThan(5);
      expect(detail.y).toBeLessThan(95);
    }
    // The features it names are the ones its alt text already describes.
    for (const word of ['arches', 'timber doors', 'square pillars', 'patterned tile floor']) {
      expect(penangFiveFootWay.alt).toContain(word);
    }
  });

  it('opens by click, numbers the details as text and markers, and keeps focus', async () => {
    const user = userEvent.setup();
    render(<App />);
    const button = screen.getByRole('button', { name: 'Look closer' });
    const figure = document.getElementById('photo-penang-five-foot-way')!;
    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).toHaveFocus();
    const list = screen.getByRole('list', { name: 'Look closer' });
    expect(list).toBeVisible();
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(details.map((detail) => detail.text));
    // The markers are decorative: the list carries their meaning.
    const markers = figure.querySelector('.plate__markers')!;
    expect(markers).toHaveAttribute('aria-hidden', 'true');
    expect([...markers.querySelectorAll('li')].map((marker) => marker.textContent)).toEqual(
      details.map((_, index) => String(index + 1)),
    );
    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(figure.querySelector('.plate__markers')).toBeNull();
  });

  it('works from the keyboard: Enter and Space toggle, Escape closes and keeps focus', async () => {
    const user = userEvent.setup();
    render(<App />);
    const button = screen.getByRole('button', { name: 'Look closer' });
    button.focus();
    await user.keyboard('{Enter}');
    expect(button).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard(' ');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    await user.keyboard(' ');
    expect(button).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{Escape}');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveFocus();
  });
});
