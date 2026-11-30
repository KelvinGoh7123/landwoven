/**
 * Kuala Lumpur's documentary photography (Phase 8C.2.5): the 2023 photograph of Kampung
 * Baru's houses before the towers, Plate 03·2, enlarged from an exhibit into the chapter's
 * framed cinematic plate between "A rising skyline" and "Between two worlds". Its record
 * and attribution, the art-directed exports, the reading order, static fallbacks, and the
 * opening plate (03·1) and the epilogue left as they were.
 */
import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../../App.tsx';
import { colophon, creditId } from '../../content/colophon.ts';
import {
  kualaLumpurKampungBaru,
  kualaLumpurSkyline2023,
  photographs,
} from '../../content/photographs.ts';
import { chapterContent, memoryPhotoOf } from '../../content/story.ts';
import { photoUsage } from './Colophon.tsx';
import { DOCUMENTARY_KIND } from './ChapterSection.tsx';
import { CinematicDocumentaryPlate } from './CinematicDocumentaryPlate.tsx';
import { NARROW_MEDIA } from './PhotoSources.tsx';
import { CINEMATIC_SIZES } from './photoSizes.ts';

afterEach(() => {
  document.documentElement.removeAttribute('data-camera-travel');
});

const widths = (set: string) => set.split(', ').map((c) => Number(/ (\d+)w$/.exec(c)![1]));
const formats = (set: string) => new Set(set.split(', ').map((c) => /\.(\w+) \d+w$/.exec(c)![1]));

describe('the Kuala Lumpur 2023 photograph record', () => {
  it('credits the photograph as its Commons page gives it (CC0, credited voluntarily)', () => {
    expect(kualaLumpurSkyline2023).toMatchObject({
      id: 'photo-kuala-lumpur-skyline-2023',
      plate: '03·2',
      title: 'Kampung Baru, Kuala Lumpur 20230828 145020',
      credit: 'Wiki Farazi',
      sourceName: 'Wikimedia Commons',
      sourceUrl:
        'https://commons.wikimedia.org/wiki/File:Kampung_Baru,_Kuala_Lumpur_20230828_145020.jpg',
      licence: { name: 'CC0 1.0', url: 'https://creativecommons.org/publicdomain/zero/1.0/' },
      changes: 'Cropped and resized.',
    });
    expect(kualaLumpurSkyline2023.adaptationLicence).toBeUndefined();
    // A daylight photograph, dated by its capture; no claim about the houses' age.
    expect(kualaLumpurSkyline2023.caption).toBe(
      'Kampung Baru and Kuala Lumpur’s changing skyline, August 2023.',
    );
    expect(`${kualaLumpurSkyline2023.caption} ${kualaLumpurSkyline2023.alt}`).not.toMatch(
      /night|dusk|\d{4}s|century|oldest|built/i,
    );
    // Both subjects are named in the text alternative.
    expect(kualaLumpurSkyline2023.alt).toMatch(/houses/);
    expect(kualaLumpurSkyline2023.alt).toMatch(/towers/);
  });

  it('numbers Kuala Lumpur’s two plates in reading order, once each', () => {
    const kl = photographs.filter((photo) => photo.plate.startsWith('03·'));
    expect(kl.map((photo) => [photo.id, photo.plate])).toEqual([
      ['photo-kuala-lumpur-kampung-baru', '03·1'],
      ['photo-kuala-lumpur-skyline-2023', '03·2'],
    ]);
  });

  it('offers a 2:1 wide and a 4:3 narrow crop, in AVIF with a WebP fallback, all local', () => {
    const photo = kualaLumpurSkyline2023;
    expect(widths(photo.avifSrcSet!)).toEqual([480, 800, 1200, 1600, 2000, 2400]);
    expect(widths(photo.srcSet)).toEqual([480, 800, 1200, 1600, 2000]);
    expect(formats(photo.avifSrcSet!)).toEqual(new Set(['avif']));
    expect(formats(photo.srcSet)).toEqual(new Set(['webp']));
    const narrow = photo.narrow!;
    expect(widths(narrow.avifSrcSet!)).toEqual([480, 800, 1200]);
    expect(widths(narrow.srcSet)).toEqual([480, 800, 1200]);
    expect(formats(narrow.avifSrcSet!)).toEqual(new Set(['avif']));
    expect(formats(narrow.srcSet)).toEqual(new Set(['webp']));
    for (const set of [photo.srcSet, photo.avifSrcSet!, narrow.srcSet, narrow.avifSrcSet!]) {
      expect(set).not.toMatch(/https?:/);
    }
    expect(photo.width / photo.height).toBe(2);
    expect(narrow.width / narrow.height).toBe(4 / 3);
    // The opening plate (03·1) is unchanged: WebP only, one crop.
    expect(kualaLumpurKampungBaru.avifSrcSet).toBeUndefined();
    expect(kualaLumpurKampungBaru.narrow).toBeUndefined();
  });
});

describe('the framed cinematic plate', () => {
  it('is framed, art-directed and sized for its window, with the narrow crop first', () => {
    const { container } = render(
      <CinematicDocumentaryPlate
        photo={kualaLumpurSkyline2023}
        kind={DOCUMENTARY_KIND}
        composition="framed"
        framing={chapterContent['kuala-lumpur'].reveal!.framing}
      />,
    );
    const figure = container.querySelector('figure')!;
    expect(figure).toHaveClass('cine-plate', 'cine-plate--framed', 'cine-plate--narrow-crop');
    expect(figure.style.getPropertyValue('--cine-ratio-wide')).toBe('2');
    expect(figure.style.getPropertyValue('--cine-aspect-narrow')).toBe('4 / 3');
    const sources = [...container.querySelectorAll('picture > source')];
    expect(sources.map((s) => [s.getAttribute('media'), s.getAttribute('type')])).toEqual([
      [NARROW_MEDIA, 'image/avif'],
      [NARROW_MEDIA, 'image/webp'],
      [null, 'image/avif'],
    ]);
    for (const source of sources) {
      expect(source).toHaveAttribute('sizes', CINEMATIC_SIZES.framed);
    }
    const image = screen.getByRole('img', { name: kualaLumpurSkyline2023.alt });
    expect(image).toHaveAttribute('sizes', CINEMATIC_SIZES.framed);
    expect(image).toHaveAttribute('width', '1600');
    expect(image).toHaveAttribute('height', '800');
    expect(image).toHaveAttribute('decoding', 'async');
  });
});

describe('Kuala Lumpur in the story', () => {
  it('reads: the 2010 house, the passage, the discoveries, the beats, and the photograph between Beats 03 and 04', () => {
    render(<App />);
    const kl = document.getElementById('kuala-lumpur')!;
    const order = [
      ...kl.querySelectorAll('#kuala-lumpur-passage, .features, article, figure[id^="photo-"]'),
    ].map((el) => el.id || el.querySelector('h3, h4')?.textContent);
    expect(order).toEqual([
      'photo-kuala-lumpur-kampung-baru',
      'kuala-lumpur-passage',
      'kuala-lumpur-features',
      'A village in the city',
      'Houses that change',
      'A rising skyline',
      'photo-kuala-lumpur-skyline-2023',
      'Between two worlds',
    ]);
    // Once in the chapter; the opening house plate stays as it was.
    expect(kl.querySelectorAll('#photo-kuala-lumpur-skyline-2023')).toHaveLength(1);
    expect(document.getElementById('photo-kuala-lumpur-kampung-baru')).toHaveClass(
      'plate',
      'plate--opening',
    );
    expect(kl.querySelectorAll('.plate--exhibit')).toHaveLength(0);
  });

  it('shows the photograph complete, captioned and credited, whether or not the camera travels', () => {
    for (const travel of [false, true]) {
      if (travel) document.documentElement.setAttribute('data-camera-travel', '');
      const { unmount } = render(<App />);
      const figure = screen.getByRole('figure', { name: kualaLumpurSkyline2023.caption });
      expect(figure).not.toHaveAttribute('aria-hidden');
      expect(within(figure).getByRole('img', { name: kualaLumpurSkyline2023.alt })).toBeVisible();
      expect(
        within(figure).getByRole('link', { name: /Kampung Baru, Kuala Lumpur 20230828 145020/ }),
      ).toHaveAttribute('href', kualaLumpurSkyline2023.sourceUrl);
      expect(within(figure).getByRole('link', { name: /CC0 1\.0/ })).toHaveAttribute(
        'href',
        kualaLumpurSkyline2023.licence.url,
      );
      expect(
        within(figure).getByRole('link', { name: 'Plate 03·2, image credit' }),
      ).toHaveAttribute('href', `#${creditId(kualaLumpurSkyline2023)}`);
      expect(figure).toHaveTextContent('· Documentary photograph');
      unmount();
    }
  });

  it('keeps one colophon credit for it and leaves the epilogue’s Kuala Lumpur memory unchanged', () => {
    const credits = colophon.photography.credits.filter(
      ({ photo }) => photo === kualaLumpurSkyline2023,
    );
    expect(credits).toEqual([{ photo: kualaLumpurSkyline2023 }]);
    // Where it is shown is read from the story (Phase 8D.1D): the opening's gateway too.
    expect(photoUsage(kualaLumpurSkyline2023).map(({ label }) => label)).toEqual([
      'Opening',
      'Kuala Lumpur chapter',
    ]);
    expect(memoryPhotoOf(chapterContent['kuala-lumpur'])).toBe(kualaLumpurKampungBaru);
    render(<App />);
    expect(document.querySelector('#epilogue #memory-photo-kuala-lumpur-skyline-2023')).toBeNull();
    expect(
      document.querySelector('#epilogue #memory-photo-kuala-lumpur-kampung-baru'),
    ).not.toBeNull();
  });
});
