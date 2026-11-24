/**
 * The epilogue, "The Woven Memory" (Phase 6): its text, the three remembered places with
 * their full photo credits, the decorative thread motif and the way back to the beginning.
 */
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../../App.tsx';
import {
  kualaLumpurKampungBaru,
  penangStreetJunction,
  perakGuaKajang,
} from '../../content/photographs.ts';
import { Epilogue } from './Epilogue.tsx';
import { DROP_X, MEMORY_GAP, MEMORY_W, WOVEN_MEMORY, ARRIVAL_PATHS } from './wovenMemory.ts';

/** The text as a literal pattern (titles contain brackets and dots). */
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The caption a photograph carries as an epilogue memory. */
const memoryCaption = (photo: { caption: string; memoryCaption?: string }) =>
  photo.memoryCaption ?? photo.caption;

const region = () => screen.getByRole('region', { name: 'Three places. One woven story.' });
const MEMORIES = [
  ['Penang', 'The Streets of Memory', penangStreetJunction],
  ['Perak', 'The Echoes of Time', perakGuaKajang],
  // Phase 8A: the 2010 house (the chapter's opening plate); the 2023 photograph moved
  // into the chapter, beside "A rising skyline".
  ['Kuala Lumpur', 'Between Two Worlds', kualaLumpurKampungBaru],
] as const;

describe('Epilogue', () => {
  it('closes with the headline, a reflection and the tagline', () => {
    render(<Epilogue />);
    expect(within(region()).getByText('Epilogue')).toHaveClass('eyebrow');
    expect(
      screen.getByRole('heading', { level: 2, name: 'Three places. One woven story.' }),
    ).toBeInTheDocument();
    expect(region()).toHaveTextContent(
      'Each has its own story; followed together, they form a single thread.',
    );
    expect(region()).not.toHaveTextContent('Woven together, they form a single cord.');
    expect(within(region()).getByText('Every Land Has a Story.')).toHaveClass('epilogue__tagline');
  });

  it('makes no claim about a Volume 02 or about coloured threads', () => {
    render(<Epilogue />);
    expect(region()).not.toHaveTextContent(/volume\s*0?2|in preparation/i);
    expect(region()).not.toHaveTextContent(/indigo|jade|tungsten/i);
  });

  it('remembers the three places in order: Penang Street, Gua Kajang and the 2010 house', () => {
    render(<Epilogue />);
    const list = within(region()).getByRole('list', { name: 'Three remembered places' });
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    MEMORIES.forEach(([place, title, photo], index) => {
      const item = items[index]!;
      expect(within(item).getByRole('heading', { level: 3 })).toHaveTextContent(
        `Chapter 0${index + 1}: ${place}, ${title}`,
      );
      const figure = within(item).getByRole('figure', { name: memoryCaption(photo) });
      // A distinct id, so the chapter plate's id stays unique on the page.
      expect(figure).toHaveAttribute('id', `memory-${photo.id}`);
      expect(figure).toHaveClass('plate', 'plate--memory');
    });
  });

  it('keeps every credit: photographer, source, licence, changes and ShareAlike', () => {
    render(<Epilogue />);
    for (const [, , photo] of MEMORIES) {
      const figure = screen.getByRole('figure', { name: memoryCaption(photo) });
      const caption = figure.querySelector('figcaption')!;
      expect(caption).toHaveTextContent(`by ${photo.credit}, ${photo.sourceName}`);
      expect(caption).toHaveTextContent(photo.changes);
      expect(
        within(figure).getByRole('link', { name: new RegExp(escape(photo.title)) }),
      ).toHaveAttribute('href', photo.sourceUrl);
      expect(
        within(figure).getAllByRole('link', { name: new RegExp(escape(photo.licence.name)) })[0],
      ).toHaveAttribute('href', photo.licence.url);
    }
    const penang = screen.getByRole('figure', { name: penangStreetJunction.caption });
    expect(penang).toHaveTextContent('by Sheba_Also, Wikimedia Commons, CC BY-SA 2.0');
    expect(penang).toHaveTextContent('Black border removed by cropping; resized.');
    expect(penang).toHaveTextContent('This adapted image is licensed under CC BY-SA 2.0');
    const kl = screen.getByRole('figure', { name: kualaLumpurKampungBaru.caption });
    expect(kl).toHaveTextContent('by Elisa.rolle, Wikimedia Commons, CC BY-SA 4.0');
    expect(kl).toHaveTextContent('This adapted image is licensed under CC BY-SA 4.0');
    // The memory's own short caption: no chapter comparison, and never Perak Man's cave.
    const perak = screen.getByRole('figure', { name: memoryCaption(perakGuaKajang) });
    expect(perak).toHaveTextContent('distributed via imaggeo.egu.eu');
    expect(perak).toHaveTextContent(
      'Gua Kajang, a prehistoric limestone cave site in the Lenggong Valley, Perak.',
    );
    expect(perak).not.toHaveTextContent(/Gunung Runtuh|Perak Man/i);
  });

  it('describes each photograph with its alt text once it loads', () => {
    render(<Epilogue />); // jsdom has no IntersectionObserver: images are created at once
    for (const [, , photo] of MEMORIES) {
      expect(screen.getByRole('img', { name: photo.alt })).toHaveAttribute('loading', 'lazy');
    }
  });

  it('keeps the thread motif decorative: hidden, unfocusable, with no text', () => {
    render(<Epilogue />);
    // The arrival and the close, each drawn once per layout.
    const art = region().querySelectorAll('svg.woven-memory');
    expect(art).toHaveLength(4);
    expect(region().querySelectorAll('.epilogue__close svg')).toHaveLength(2);
    for (const svg of art) {
      expect(svg).toHaveAttribute('aria-hidden', 'true');
      expect(svg).toHaveAttribute('focusable', 'false');
      expect(svg.querySelector('a, [tabindex], text, title, desc, foreignObject')).toBeNull();
    }
  });

  it('returns to the beginning with a plain link to the opening', () => {
    render(<App />);
    const back = within(region()).getByRole('link', { name: 'Return to the Beginning' });
    expect(back).toHaveAttribute('href', '#hero');
    // The footer does not repeat it: its only link is to the sources and image credits.
    const footerLinks = within(screen.getByRole('contentinfo')).getAllByRole('link');
    expect(footerLinks.map((link) => link.getAttribute('href'))).toEqual(['#colophon']);
  });

  it('ends with the colophon, after the way back and inside the epilogue', () => {
    render(<Epilogue />);
    const back = within(region()).getByRole('link', { name: 'Return to the Beginning' });
    const colophon = within(region()).getByRole('region', { name: 'Sources and Image Credits' });
    expect(colophon).toHaveAttribute('id', 'colophon');
    expect(colophon).toHaveAttribute('tabindex', '-1');
    expect(back.compareDocumentPosition(colophon) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(region().querySelector('.epilogue__colophon')).toBeNull();
  });
});

describe('Woven Memory geometry', () => {
  it('drops one strand over the centre of each column', () => {
    const column = (1 - 2 * MEMORY_GAP) / 3;
    expect(DROP_X).toHaveLength(3);
    DROP_X.forEach((x, i) =>
      expect(x / MEMORY_W).toBeCloseTo(i * (column + MEMORY_GAP) + column / 2, 6),
    );
  });

  it('draws three finite, static plies that each end on their own drop', () => {
    expect(WOVEN_MEMORY.plies).toHaveLength(3);
    WOVEN_MEMORY.plies.forEach((d, index) => {
      expect(d).not.toMatch(/NaN|Infinity/);
      // Ply 0 drops over Kuala Lumpur (rightmost), ply 2 over Penang.
      const end = d.trim().split(/[ C]/).slice(-2).map(Number);
      expect(end[0]).toBeCloseTo(DROP_X[2 - index]!, 0);
    });
    for (const d of [WOVEN_MEMORY.core, ...ARRIVAL_PATHS.plies, ARRIVAL_PATHS.core]) {
      expect(d).not.toMatch(/NaN|Infinity/);
    }
  });
});
