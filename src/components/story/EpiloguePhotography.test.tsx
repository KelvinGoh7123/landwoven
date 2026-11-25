/**
 * Phase 8C.2.6: the epilogue's three photographic memories. Penang Street (E·1) and the
 * 2010 Kampung Baru house (E·3) are unchanged; Perak is remembered by the Lenggong aerial
 * (E·2, its chapter's Plate 02·1, the same files), while Gua Kajang stays in the chapter
 * (Plate 02·2). Every memory is framed at 4:3, the aerial asks for a file as wide as it is
 * shown, and its colophon thumbnail reuses the memory's file. Eight photographs in all,
 * each credited once.
 */
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../../App.tsx';
import { colophon, creditId } from '../../content/colophon.ts';
import {
  kualaLumpurKampungBaru,
  penangStreetJunction,
  perakGuaKajang,
  perakLenggongAerial,
} from '../../content/photographs.ts';
import { chapterContent, memoryPhotoOf } from '../../content/story.ts';
import { Epilogue } from './Epilogue.tsx';
import { MEMORY_RATIO, MEMORY_SIZES, memorySizes } from './photoSizes.ts';

const memories = () =>
  within(screen.getByRole('list', { name: 'Three remembered places' })).getAllByRole('figure');

describe('Epilogue photography (Phase 8C.2.6)', () => {
  it('remembers Penang Street, the Lenggong aerial and the 2010 house as E·1 to E·3', () => {
    render(<Epilogue />);
    const figures = memories();
    expect(figures.map((figure) => figure.id)).toEqual([
      `memory-${penangStreetJunction.id}`,
      `memory-${perakLenggongAerial.id}`,
      `memory-${kualaLumpurKampungBaru.id}`,
    ]);
    expect(
      figures.map((figure) =>
        figure.querySelector('.plate__number')!.textContent!.replace(', image credit', ''),
      ),
    ).toEqual(['Plate E·1', 'Plate E·2', 'Plate E·3']);
    // E·2's caption is its chapter caption (it has no memory caption of its own).
    expect(perakLenggongAerial.memoryCaption).toBeUndefined();
    expect(figures[1]).toHaveAccessibleName(perakLenggongAerial.caption);
    expect(within(figures[1]!).getByRole('img', { name: perakLenggongAerial.alt })).toBeVisible();
    // The ShareAlike notices of E·1 and E·3 are kept.
    expect(figures[0]).toHaveTextContent('This adapted image is licensed under CC BY-SA 2.0');
    expect(figures[2]).toHaveTextContent('This adapted image is licensed under CC BY-SA 4.0');
  });

  it('keeps Gua Kajang in Perak as Plate 02·2, and the aerial as Plate 02·1', () => {
    render(<App />);
    const perak = document.getElementById('perak')!;
    expect(chapterContent.perak.exhibit?.photo).toBe(perakGuaKajang);
    expect(memoryPhotoOf(chapterContent.perak)).toBe(perakLenggongAerial);
    expect(perak.querySelector(`#${perakGuaKajang.id} .plate__number`)).toHaveTextContent(
      'Plate 02·2',
    );
    expect(perak.querySelector(`#${perakLenggongAerial.id} .plate__number`)).toHaveTextContent(
      'Plate 02·1',
    );
    expect(perak).toHaveTextContent(perakGuaKajang.context!);
  });

  it('credits eight photographs, each once, with where each is shown', () => {
    render(<Epilogue />);
    const credits = colophon.photography.credits;
    expect(credits).toHaveLength(8);
    expect(new Set(credits.map(({ photo }) => photo.id)).size).toBe(8);
    const shown = Object.fromEntries(credits.map(({ photo, shown: s }) => [photo.id, s]));
    expect(shown[perakLenggongAerial.id]).toBe('Perak chapter and the epilogue');
    expect(shown[perakGuaKajang.id]).toBe('Perak chapter');
    expect(shown[kualaLumpurKampungBaru.id]).toBe('Kuala Lumpur chapter and the epilogue');
    expect(shown[penangStreetJunction.id]).toBe('Epilogue');
    // The aerial's one credit: both its numbers, and the Pexels Licence (not Creative Commons).
    const entry = document.getElementById(creditId(perakLenggongAerial))!;
    expect(entry.querySelector('.colophon__plates')).toHaveTextContent('Plates 02·1 and E·2');
    expect(within(entry).getByRole('link', { name: /^Pexels Licence/ })).toHaveAttribute(
      'href',
      'https://www.pexels.com/license/',
    );
  });

  it('frames every memory at 4:3 and asks for the aerial as wide as it is shown', () => {
    expect(MEMORY_RATIO).toBeCloseTo(4 / 3);
    for (const photo of [penangStreetJunction, kualaLumpurKampungBaru]) {
      expect(photo.width / photo.height).toBeCloseTo(4 / 3);
      expect(memorySizes(photo)).toBe(MEMORY_SIZES);
    }
    // 16:9 in a 4:3 frame is shown 4/3 as wide as the frame.
    expect(memorySizes(perakLenggongAerial)).toBe(
      '(min-width: 72rem) 34vw, (min-width: 40rem) 54vw, 134vw',
    );
    render(<Epilogue />);
    const aerial = memories()[1]!;
    const sources = [...aerial.querySelectorAll('picture > source')];
    expect(sources.map((s) => s.getAttribute('type'))).toEqual(['image/avif']);
    expect(sources[0]).toHaveAttribute('sizes', memorySizes(perakLenggongAerial));
    expect(aerial.querySelector('img')).toHaveAttribute('sizes', memorySizes(perakLenggongAerial));
    expect(aerial.querySelector('img')).toHaveAttribute('loading', 'lazy');
    // The 4:3 photographs keep their single WebP image.
    expect(memories()[0]!.querySelector('picture')).toBeNull();
  });

  it("gives the aerial's colophon thumbnail the memory's sources, so its file is reused", () => {
    render(<Epilogue />);
    const memory = memories()[1]!.querySelector('picture')!;
    const thumb = document
      .getElementById(creditId(perakLenggongAerial))!
      .querySelector('.colophon__thumb picture')!;
    expect(thumb).not.toBeNull();
    const parts = (picture: Element) =>
      [...picture.children].map((el) => [
        el.getAttribute('type'),
        el.getAttribute('srcset'),
        el.getAttribute('sizes'),
      ]);
    expect(parts(thumb)).toEqual(parts(memory));
    // Other thumbnails are unchanged: a plain image.
    expect(
      document.getElementById(creditId(perakGuaKajang))!.querySelector('.colophon__thumb picture'),
    ).toBeNull();
  });
});
