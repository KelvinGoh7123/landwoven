/**
 * Penang's documentary photography (Phase 8C.2.4B, Direction B): the shophouse photograph
 * as the chapter's cinematic plate before Beat 02, the five-foot way beside it as before,
 * and Lim Jetty as a quieter secondary exhibit beside Beat 03. Records and attribution,
 * the art-directed exports (a wide and a narrow crop, AVIF with a WebP fallback), the
 * reading order, static fallbacks and the unchanged guided discovery.
 */
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../../App.tsx';
import { creditId } from '../../content/colophon.ts';
import {
  penangFiveFootWay,
  penangLimJetty,
  penangShophouses,
  perakLenggongAerial,
  photographs,
  type Photograph,
} from '../../content/photographs.ts';
import { chapterContent } from '../../content/story.ts';
import { CinematicDocumentaryPlate } from './CinematicDocumentaryPlate.tsx';
import { DOCUMENTARY_KIND } from './ChapterSection.tsx';
import { DocumentaryPlate } from './DocumentaryPlate.tsx';
import { NARROW_MEDIA } from './PhotoSources.tsx';
import { CINEMATIC_SIZES, EXHIBIT_SIZES } from './photoSizes.ts';

afterEach(() => {
  document.documentElement.removeAttribute('data-camera-travel');
});

const widths = (set: string) => set.split(', ').map((c) => Number(/ (\d+)w$/.exec(c)![1]));
const formats = (set: string) => new Set(set.split(', ').map((c) => /\.(\w+) \d+w$/.exec(c)![1]));

describe('the Penang photograph records', () => {
  it('credit the shophouses as their Commons page gives them (CC BY 4.0)', () => {
    expect(penangShophouses).toMatchObject({
      plate: '01·1',
      title: 'Penang.Shophouse (VI)',
      credit: 'Supanut Arunoprayote',
      sourceName: 'Wikimedia Commons',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Penang.Shophouse_(VI).jpg',
      licence: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
      changes: 'Cropped and resized.',
    });
    expect(penangShophouses.adaptationLicence).toBeUndefined();
    // The street and month are the photographer's own description and capture date.
    expect(penangShophouses.caption).toBe(
      'Shophouses on Armenian Street, George Town, Penang, January 2020.',
    );
  });

  it('credit Lim Jetty as its Commons page gives it, with the ShareAlike licence of the adaptation', () => {
    expect(penangLimJetty).toMatchObject({
      plate: '01·3',
      title: 'Lim Jetty in George Town, Penang',
      credit: 'HundenvonPenang',
      sourceName: 'Wikimedia Commons',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Lim_Jetty_in_George_Town,_Penang.jpg',
      licence: { name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' },
      adaptationLicence: {
        name: 'CC BY-SA 4.0',
        url: 'https://creativecommons.org/licenses/by-sa/4.0/',
      },
      changes: 'Cropped and resized.',
    });
    // Only what the source says: the jetty, the city, from the air, December 2023. No
    // clan, date of building or other claim is read into the photograph.
    expect(penangLimJetty.caption).toBe(
      'Lim Jetty, George Town, Penang, from the air, December 2023.',
    );
    expect(`${penangLimJetty.caption} ${penangLimJetty.alt}`).not.toMatch(
      /clan|surname|century|\d{4}s|oldest|founded/i,
    );
  });

  it('number Penang’s three plates in reading order, once each', () => {
    const penang = photographs.filter((photo) => photo.plate.startsWith('01·'));
    expect(penang.map((photo) => [photo.id, photo.plate])).toEqual([
      ['photo-penang-shophouses', '01·1'],
      ['photo-penang-five-foot-way', '01·2'],
      ['photo-penang-lim-jetty', '01·3'],
    ]);
  });

  it('offer an art-directed wide and narrow crop, in AVIF with a WebP fallback, all local', () => {
    const cases: [Photograph, number[], number[]][] = [
      // At 1440 CSS px and DPR 2 the AVIF browser gets 2400w, a WebP-only one 2000w (the
      // chapter's 500 KB image budget, ASSETS_LICENSES.md).
      [penangShophouses, [480, 800, 1200, 1600, 2000, 2400], [480, 800, 1200, 1600, 2000]],
      // The secondary exhibit stops at 1200w (its frame is about 54rem at most).
      [penangLimJetty, [480, 800, 1200], [480, 800, 1200]],
    ];
    for (const [photo, avif, webp] of cases) {
      expect(widths(photo.avifSrcSet!), photo.id).toEqual(avif);
      expect(widths(photo.srcSet), photo.id).toEqual(webp);
      expect(formats(photo.avifSrcSet!)).toEqual(new Set(['avif']));
      expect(formats(photo.srcSet)).toEqual(new Set(['webp']));
      const narrow = photo.narrow!;
      expect(widths(narrow.srcSet)).toEqual([480, 800, 1200]);
      expect(widths(narrow.avifSrcSet!)).toEqual([480, 800, 1200]);
      expect(formats(narrow.avifSrcSet!)).toEqual(new Set(['avif']));
      expect(formats(narrow.srcSet)).toEqual(new Set(['webp']));
      for (const set of [photo.srcSet, photo.avifSrcSet!, narrow.srcSet, narrow.avifSrcSet!]) {
        expect(set).not.toMatch(/https?:/);
      }
    }
    // The crops' own ratios: the façades at about 2.1:1 and 4:3, the jetty at 21:9 and 3:2.
    expect(penangShophouses.width / penangShophouses.height).toBeCloseTo(2400 / 1136, 2);
    expect(penangShophouses.narrow!.width / penangShophouses.narrow!.height).toBeCloseTo(4 / 3, 5);
    expect(penangLimJetty.width / penangLimJetty.height).toBeCloseTo(21 / 9, 2);
    expect(penangLimJetty.narrow!.width / penangLimJetty.narrow!.height).toBeCloseTo(3 / 2, 5);
    // The five-foot way is unchanged: WebP only, one crop.
    expect(penangFiveFootWay.avifSrcSet).toBeUndefined();
    expect(penangFiveFootWay.narrow).toBeUndefined();
  });
});

describe('art-directed sources', () => {
  it('give the cinematic plate its narrow crop first on narrow screens, then AVIF, then WebP', () => {
    const { container } = render(
      <CinematicDocumentaryPlate photo={penangShophouses} kind={DOCUMENTARY_KIND} />,
    );
    const sources = [...container.querySelectorAll('picture > source')];
    expect(
      sources.map((s) => [
        s.getAttribute('media'),
        s.getAttribute('type'),
        s.getAttribute('srcset'),
      ]),
    ).toEqual([
      [NARROW_MEDIA, 'image/avif', penangShophouses.narrow!.avifSrcSet],
      [NARROW_MEDIA, 'image/webp', penangShophouses.narrow!.srcSet],
      [null, 'image/avif', penangShophouses.avifSrcSet],
    ]);
    for (const source of sources) {
      expect(source).toHaveAttribute('sizes', CINEMATIC_SIZES.full);
    }
    const image = screen.getByRole('img', { name: penangShophouses.alt });
    expect(image).toHaveAttribute('srcset', penangShophouses.srcSet);
    expect(image).toHaveAttribute('width', String(penangShophouses.width));
    expect(image).toHaveAttribute('height', String(penangShophouses.height));
    // Narrow portrait screens only: a short landscape screen keeps the wide crop, and the
    // frame its wide ratio (layout.css, .cine-plate--narrow-crop).
    expect(NARROW_MEDIA).toBe('(width < 64rem) and (orientation: portrait)');
    expect(container.querySelector('figure')).toHaveClass('cine-plate--narrow-crop');
  });

  it('leave Perak’s cinematic plate as approved: no narrow crop, no narrow-crop class', () => {
    const { container } = render(
      <CinematicDocumentaryPlate photo={perakLenggongAerial} kind={DOCUMENTARY_KIND} />,
    );
    expect(perakLenggongAerial.narrow).toBeUndefined();
    expect(container.querySelector('figure')).not.toHaveClass('cine-plate--narrow-crop');
    expect(
      [...container.querySelectorAll('picture > source')].map((s) => s.getAttribute('media')),
    ).toEqual([null]);
  });

  it('give the secondary exhibit a picture, a lazy image and its narrow ratio', () => {
    const { container } = render(
      <DocumentaryPlate
        photo={penangLimJetty}
        kind={DOCUMENTARY_KIND}
        sizes={EXHIBIT_SIZES.secondary}
        className="plate--exhibit plate--secondary"
      />,
    );
    const frame = container.querySelector<HTMLElement>('.plate__frame')!;
    // The frame reserves the wide ratio inline; layout.css swaps in the narrow one below
    // 64rem, so neither crop shifts the page as it loads.
    expect(frame).toHaveClass('plate__frame--narrow-crop');
    expect(frame.style.aspectRatio).toBe('1200 / 514');
    expect(frame.style.getPropertyValue('--plate-aspect-narrow')).toBe('1200 / 800');
    expect(container.querySelectorAll('picture > source')).toHaveLength(3);
    const image = screen.getByRole('img', { name: penangLimJetty.alt });
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveAttribute('decoding', 'async');
    expect(image).toHaveAttribute('sizes', EXHIBIT_SIZES.secondary);
  });

  it('leave a photograph without them exactly as before: one WebP image, no picture', () => {
    const { container } = render(<DocumentaryPlate photo={penangFiveFootWay} />);
    expect(container.querySelector('picture')).toBeNull();
    const frame = container.querySelector<HTMLElement>('.plate__frame')!;
    expect(frame.className).toBe('plate__frame');
    expect(frame.style.getPropertyValue('--plate-aspect-narrow')).toBe('');
  });
});

describe('Penang in the story', () => {
  it('reads: arrival, the shophouse photograph, shophouses with the five-foot way, the jetties with Lim Jetty, then a living heritage', () => {
    render(<App />);
    const penang = document.getElementById('penang')!;
    const order = [
      ...penang.querySelectorAll('#penang-passage, .features, article, figure[id^="photo-"]'),
    ].map((el) => el.id || el.querySelector('h3, h4')?.textContent || el.className);
    expect(order).toEqual([
      'penang-passage',
      'penang-features',
      'Arrival by sea',
      'photo-penang-shophouses',
      'Shop below, home above',
      'photo-penang-five-foot-way',
      'The clan jetties',
      'photo-penang-lim-jetty',
      'A living heritage',
    ]);
    // No photograph appears twice in the chapter, and none of the earlier opening plate.
    const ids = [...penang.querySelectorAll('figure[id^="photo-"]')].map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(penang.querySelector('.plate--opening')).toBeNull();
    // Three distinct roles: one cinematic plate, one exhibit, one secondary exhibit.
    expect(penang.querySelectorAll('.cine-plate')).toHaveLength(1);
    expect(penang.querySelectorAll('.plate--portrait')).toHaveLength(1);
    expect(penang.querySelectorAll('.plate--secondary')).toHaveLength(1);
  });

  it('shows both new photographs complete, captioned and credited, whether or not the camera travels', () => {
    for (const travel of [false, true]) {
      if (travel) document.documentElement.setAttribute('data-camera-travel', '');
      const { unmount } = render(<App />);
      for (const photo of [penangShophouses, penangLimJetty]) {
        const figure = screen.getByRole('figure', { name: photo.caption });
        expect(figure).not.toHaveAttribute('aria-hidden');
        expect(figure).not.toHaveAttribute('hidden');
        expect(within(figure).getByRole('img', { name: photo.alt })).toBeInTheDocument();
        expect(
          within(figure).getByRole('link', {
            name: new RegExp(photo.title.replace(/[().]/g, '\\$&')),
          }),
        ).toHaveAttribute('href', photo.sourceUrl);
        expect(
          within(figure).getAllByRole('link', { name: new RegExp(photo.licence.name) })[0],
        ).toHaveAttribute('href', photo.licence.url);
        expect(
          within(figure).getByRole('link', { name: `Plate ${photo.plate}, image credit` }),
        ).toHaveAttribute('href', `#${creditId(photo)}`);
      }
      unmount();
    }
  });

  it('states Lim Jetty’s ShareAlike licence beside it and in the colophon', () => {
    render(<App />);
    const figure = screen.getByRole('figure', { name: penangLimJetty.caption });
    expect(figure).toHaveTextContent('This adapted image is licensed under CC BY-SA 4.0');
    expect(document.getElementById(creditId(penangLimJetty))).toHaveTextContent(
      'This adapted image is licensed under CC BY-SA 4.0',
    );
    // The shophouses (CC BY 4.0) carry no ShareAlike notice.
    expect(screen.getByRole('figure', { name: penangShophouses.caption })).not.toHaveTextContent(
      'adapted image',
    );
  });

  it('keeps the five-foot way’s guided discovery: its Look closer opens and lists every detail', async () => {
    const user = userEvent.setup();
    render(<App />);
    const figure = screen.getByRole('figure', { name: penangFiveFootWay.caption });
    const button = within(figure).getByRole('button', { name: /look closer/i });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    const details = chapterContent.penang.exhibit!.details!;
    expect(within(figure).getAllByRole('listitem').length).toBeGreaterThanOrEqual(details.length);
    for (const detail of details) expect(figure).toHaveTextContent(detail.text);
    expect(button).toHaveFocus();
  });
});
