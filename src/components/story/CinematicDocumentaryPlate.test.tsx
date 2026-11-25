/**
 * Cinematic documentary plates (Phase 8C.2.3): the shared component's markup (AVIF and
 * WebP sources, art direction, attribution, the decorative strand, deferred creation) and
 * Perak's landscape in the story: after the valley-floor reveal and before the beat on the
 * caves and Gua Kajang, shown whatever the motion setting, quality tier or WebGL support.
 */
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../App.tsx';
import { creditId } from '../../content/colophon.ts';
import { perakGuaKajang, perakLenggongAerial } from '../../content/photographs.ts';
import { chapterContent } from '../../content/story.ts';
import { CinematicDocumentaryPlate } from './CinematicDocumentaryPlate.tsx';
import { DOCUMENTARY_KIND } from './ChapterSection.tsx';
import { CINEMATIC_SIZES } from './photoSizes.ts';

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute('data-camera-travel');
});

const photo = perakLenggongAerial;

describe('the Perak landscape photograph', () => {
  it('is recorded as the photographer and Pexels give it, under the Pexels Licence', () => {
    expect(photo.title).toBe('Aerial View of Lenggong, Perak, Malaysia Landscape');
    expect(photo.credit).toBe('Kz Chai');
    expect(photo.sourceName).toBe('Pexels');
    expect(photo.sourceUrl).toBe(
      'https://www.pexels.com/photo/aerial-view-of-lenggong-perak-malaysia-landscape-34087031/',
    );
    expect(photo.licence).toEqual({
      name: 'Pexels Licence',
      url: 'https://www.pexels.com/license/',
    });
    expect(photo.adaptationLicence).toBeUndefined();
    expect(photo.plate).toBe('02·1');
    expect(perakGuaKajang.plate).toBe('02·2');
  });

  it('claims only what the photograph shows', () => {
    expect(photo.caption).toBe(
      'Lenggong, Perak, from the air. A causeway crosses the water beneath forested hills.',
    );
    const text = `${photo.caption} ${photo.alt} ${photo.title}`;
    // No named lake, no geology, no archaeology, no claim to be the 3D landscape.
    expect(text).not.toMatch(/Raban|Chenderoh|limestone|karst|cave|Gua|archaeolog|prehistor/i);
    expect(text).not.toMatch(/3D|interpret|scene/i);
  });

  it('offers five widths in AVIF and the same five in WebP, all local', () => {
    const widths = (set: string) => set.split(', ').map((c) => Number(/ (\d+)w$/.exec(c)![1]));
    expect(widths(photo.srcSet)).toEqual([480, 800, 1200, 1600, 2400]);
    expect(widths(photo.avifSrcSet!)).toEqual([480, 800, 1200, 1600, 2400]);
    for (const candidate of photo.srcSet.split(', ')) expect(candidate).toMatch(/\.webp \d+w$/);
    for (const candidate of photo.avifSrcSet!.split(', '))
      expect(candidate).toMatch(/\.avif \d+w$/);
    for (const candidate of `${photo.srcSet}, ${photo.avifSrcSet}`.split(', ')) {
      expect(candidate).not.toMatch(/^https?:/);
    }
    expect(photo.width / photo.height).toBeCloseTo(16 / 9, 2);
  });
});

describe('CinematicDocumentaryPlate', () => {
  it('is a figure with an AVIF source, a WebP image and the sizes of its composition', () => {
    const { container } = render(
      <CinematicDocumentaryPlate photo={photo} kind={DOCUMENTARY_KIND} />,
    );
    const figure = screen.getByRole('figure', { name: photo.caption });
    expect(figure).toHaveAttribute('id', photo.id);
    expect(figure).toHaveClass('cine-plate', 'cine-plate--full');
    const source = container.querySelector('picture > source')!;
    expect(source).toHaveAttribute('type', 'image/avif');
    expect(source).toHaveAttribute('srcset', photo.avifSrcSet);
    expect(source).toHaveAttribute('sizes', CINEMATIC_SIZES.full);
    const image = within(figure).getByRole('img', { name: photo.alt });
    expect(image.parentElement).toBe(source.parentElement);
    expect(image).toHaveAttribute('src', photo.src);
    expect(image).toHaveAttribute('srcset', photo.srcSet);
    expect(image).toHaveAttribute('sizes', CINEMATIC_SIZES.full);
    expect(image).toHaveAttribute('width', '1600');
    expect(image).toHaveAttribute('height', '900');
    expect(image).toHaveAttribute('decoding', 'async');
  });

  it('offers WebP alone for a photograph without AVIF, and takes the framed sizes', () => {
    const { container } = render(
      <CinematicDocumentaryPlate
        photo={perakGuaKajang}
        kind="Documentary photograph"
        composition="framed"
      />,
    );
    expect(container.querySelector('source')).toBeNull();
    expect(screen.getByRole('img', { name: perakGuaKajang.alt })).toHaveAttribute(
      'sizes',
      CINEMATIC_SIZES.framed,
    );
    expect(container.querySelector('figure')).toHaveClass('cine-plate--framed');
  });

  it('reserves its art-directed frame, and creates the image only near the viewport', () => {
    let notify: (entries: Partial<IntersectionObserverEntry>[]) => void = () => {};
    const observe = vi.fn();
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: typeof notify) {
          notify = callback;
        }
        observe = observe;
        disconnect = vi.fn();
      },
    );
    const framing = chapterContent.perak.reveal!.framing;
    const { container } = render(
      <CinematicDocumentaryPlate photo={photo} kind={DOCUMENTARY_KIND} framing={framing} />,
    );
    const figure = container.querySelector<HTMLElement>('figure')!;
    expect(figure.style.getPropertyValue('--cine-ratio-wide')).toBe('2');
    expect(figure.style.getPropertyValue('--cine-aspect-narrow')).toBe('4 / 3');
    expect(figure.style.getPropertyValue('--cine-position-wide')).toBe(framing.wide.position);
    expect(observe).toHaveBeenCalledWith(container.querySelector('.cine-plate__frame'));
    expect(container.querySelector('img')).toBeNull();
    // The label, caption and credit are there from the start.
    expect(screen.getByRole('figure', { name: photo.caption })).toHaveTextContent('Kz Chai');

    act(() => notify([{ isIntersecting: true }]));
    // Created only near the viewport, it may load at once (a clipped image never would).
    expect(screen.getByRole('img', { name: photo.alt })).toHaveAttribute('loading', 'eager');
  });

  it('falls back to the photograph’s own ratio and centre without art direction', () => {
    const { container } = render(
      <CinematicDocumentaryPlate photo={photo} kind={DOCUMENTARY_KIND} />,
    );
    const figure = container.querySelector<HTMLElement>('figure')!;
    expect(Number(figure.style.getPropertyValue('--cine-ratio-wide'))).toBeCloseTo(16 / 9, 5);
    expect(figure.style.getPropertyValue('--cine-position-narrow')).toBe('50% 50%');
  });

  it('credits the photograph in full, with the licence linked as a licence', () => {
    const { container } = render(
      <CinematicDocumentaryPlate photo={photo} kind={DOCUMENTARY_KIND} />,
    );
    const caption = container.querySelector('figcaption')!;
    expect([...caption.children].map((part) => part.className)).toEqual([
      'plate__text cine-plate__text',
      'plate__credit',
    ]);
    expect(caption).toHaveTextContent(
      'Photo: “Aerial View of Lenggong, Perak, Malaysia Landscape” (opens in a new tab) by Kz Chai, Pexels, Pexels Licence (opens in a new tab). Resized.',
    );
    expect(caption).not.toHaveTextContent(/Creative Commons|CC BY/);
    const source = screen.getByRole('link', { name: /Aerial View of Lenggong/ });
    expect(source).toHaveAttribute('href', photo.sourceUrl);
    const licence = screen.getByRole('link', { name: /Pexels Licence/ });
    expect(licence).toHaveAttribute('href', 'https://www.pexels.com/license/');
    expect(licence.getAttribute('rel')).toContain('license');
    for (const link of [source, licence]) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link.getAttribute('rel')).toContain('noopener');
    }
  });

  it('numbers the plate, linked to its credit, and keeps the strand from assistive tech', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <>
        <CinematicDocumentaryPlate photo={photo} kind={DOCUMENTARY_KIND} />
        <ol>
          <li id={creditId(photo)} tabIndex={-1} />
        </ol>
      </>,
    );
    const number = screen.getByRole('link', { name: 'Plate 02·1, image credit' });
    expect(number).toHaveAttribute('href', `#${creditId(photo)}`);
    expect(number.closest('p')).toHaveTextContent(
      'Plate 02·1, image credit· Documentary photograph',
    );
    const strand = container.querySelector('.cine-plate__strand')!;
    expect(strand).toHaveAttribute('aria-hidden', 'true');
    // Phase 8C.2.3B: a curved lead-in that resolves into the line; no text, no focus.
    expect(strand).toHaveTextContent('');
    expect(strand.querySelector('svg.cine-plate__lead')).toHaveAttribute('focusable', 'false');
    expect(strand.querySelector('.cine-plate__lead path')).toHaveAttribute('pathLength', '1');
    expect(strand.querySelector('.cine-plate__line')).toBeInTheDocument();
    await user.click(number);
    expect(document.getElementById(creditId(photo))).toHaveFocus();
  });

  it('can leave out the strand', () => {
    const { container } = render(
      <CinematicDocumentaryPlate photo={photo} kind={DOCUMENTARY_KIND} lead={false} />,
    );
    expect(container.querySelector('.cine-plate__strand')).toBeNull();
  });
});

describe('Perak’s landscape in the story', () => {
  it('stands after the valley-floor reveal and before the caves and Gua Kajang', () => {
    render(<App />);
    const perak = document.getElementById('perak')!;
    const order = [
      ...perak.querySelectorAll(
        '#perak-passage, #photo-perak-lenggong-aerial, article, #photo-perak-gua-kajang',
      ),
    ].map((el) => el.id || el.querySelector('h3, h4')?.textContent);
    const passage = order.indexOf('perak-passage');
    expect(order.slice(passage, passage + 4)).toEqual([
      'perak-passage',
      'photo-perak-lenggong-aerial',
      'Beneath the limestone',
      'photo-perak-gua-kajang',
    ]);
    // Once in Perak; since Phase 8C.2.4B Penang has its own (the shophouses), and since
    // Phase 8C.2.5 Kuala Lumpur (the village and the towers, framed).
    expect(perak.querySelectorAll('.cine-plate')).toHaveLength(1);
    expect([...document.querySelectorAll('.cine-plate')].map((plate) => plate.id)).toEqual([
      'photo-penang-shophouses',
      'photo-perak-lenggong-aerial',
      'photo-kuala-lumpur-skyline-2023',
    ]);
    expect(chapterContent['kuala-lumpur'].reveal?.composition).toBe('framed');
  });

  it('is shown in full whether or not the camera travels (reduced motion, low tier, no WebGL)', () => {
    // The passage before it exists only while the camera travels; the photograph is plain
    // content, so it is in the reading order either way.
    for (const travel of [false, true]) {
      if (travel) document.documentElement.setAttribute('data-camera-travel', '');
      const { unmount } = render(<App />);
      // In the chapter (since Phase 8C.2.6 it is also the epilogue's Perak memory).
      const figure = within(document.getElementById('perak')!).getByRole('figure', {
        name: photo.caption,
      });
      expect(figure).not.toHaveAttribute('aria-hidden');
      expect(figure).not.toHaveAttribute('hidden');
      expect(within(figure).getByRole('img', { name: photo.alt })).toBeInTheDocument();
      expect(within(figure).getByRole('link', { name: /Pexels Licence/ })).toBeInTheDocument();
      unmount();
    }
  });
});
