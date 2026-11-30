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
  perakLenggongAerial,
} from '../../content/photographs.ts';
import { Epilogue } from './Epilogue.tsx';
import {
  BRAID_COLUMN,
  BRAID_ROW,
  type BraidGeometry,
  COLUMN_WIDTHS,
  DROP_X,
  FRAME_HEIGHTS,
  linkPaths,
  MEMORY_GAP,
  MEMORY_H,
  MEMORY_OFFSETS,
  MEMORY_STAGGER,
  MEMORY_W,
  PERAK_SCALE,
  WOVEN_MEMORY,
} from './wovenMemory.ts';

/** The text as a literal pattern (titles contain brackets and dots). */
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The caption a photograph carries as an epilogue memory. */
const memoryCaption = (photo: { caption: string; memoryCaption?: string }) =>
  photo.memoryCaption ?? photo.caption;

const region = () => screen.getByRole('region', { name: 'Three places. One woven story.' });
const MEMORIES = [
  ['Penang', 'The Streets of Memory', penangStreetJunction],
  // Phase 8C.2.6: the valley from the air (Plate 02·1); Gua Kajang until then.
  ['Perak', 'The Echoes of Time', perakLenggongAerial],
  // Phase 8A: the 2010 house (the chapter's opening plate); the 2023 photograph moved
  // into the chapter, beside "A rising skyline".
  ['Kuala Lumpur', 'Between Two Worlds', kualaLumpurKampungBaru],
] as const;

describe('Epilogue', () => {
  it('closes with the headline, a reflection and the tagline', () => {
    render(<Epilogue />);
    // Its eyebrow (the archive's "Shown in" links also name the epilogue, Phase 8D.1D).
    expect(within(region()).getByText('Epilogue', { selector: 'p' })).toHaveClass('eyebrow');
    expect(
      screen.getByRole('heading', { level: 2, name: 'Three places. One woven story.' }),
    ).toBeInTheDocument();
    expect(region()).toHaveTextContent(
      'Each has its own story; followed together, they form a single thread.',
    );
    expect(region()).not.toHaveTextContent('Woven together, they form a single cord.');
    expect(region().querySelector('.epilogue__tagline')).toHaveTextContent(
      /^Every Land Has a Story\.$/,
    );
  });

  it('makes no claim about a Volume 02 or about coloured threads', () => {
    render(<Epilogue />);
    expect(region()).not.toHaveTextContent(/volume\s*0?2|in preparation/i);
    expect(region()).not.toHaveTextContent(/indigo|jade|tungsten/i);
  });

  it('remembers the three places in order: Penang Street, the Lenggong aerial and the 2010 house', () => {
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
    // Phase 8C.2.6: the Lenggong aerial under the Pexels Licence (not Creative Commons),
    // with its chapter caption: no lake named, nothing called limestone or a massif.
    const perak = screen.getByRole('figure', { name: memoryCaption(perakLenggongAerial) });
    expect(perak).toHaveTextContent('by Kz Chai, Pexels, Pexels Licence');
    expect(perak).toHaveTextContent(
      'Lenggong, Perak, from the air. A causeway crosses the water beneath forested hills.',
    );
    expect(perak).not.toHaveTextContent(/Creative Commons|CC BY|limestone|massif|lake|Tasik/i);
    expect(perak).not.toHaveTextContent('adapted image');
    // Gua Kajang is no longer remembered here, but stays in the chapter (Plate 02·2).
    expect(document.getElementById(`memory-${perakGuaKajang.id}`)).toBeNull();
    expect(
      within(region()).getByRole('list', { name: 'Three remembered places' }),
    ).not.toHaveTextContent(/Gua Kajang|Gunung Runtuh|Perak Man/i);
  });

  it('describes each photograph with its alt text once it loads', () => {
    render(<Epilogue />); // jsdom has no IntersectionObserver: images are created at once
    for (const [, , photo] of MEMORIES) {
      expect(screen.getByRole('img', { name: photo.alt })).toHaveAttribute('loading', 'lazy');
    }
  });

  it('keeps the thread motif decorative: hidden, unfocusable, with no text', () => {
    render(<Epilogue />);
    // The arrival (one drawing per layout), the two links between the stacked memories
    // and the braid (one drawing per layout).
    expect(region().querySelectorAll('svg.woven-memory--arrive')).toHaveLength(2);
    expect(region().querySelectorAll('.memory svg.woven-link')).toHaveLength(2);
    expect(region().querySelectorAll('.epilogue__close svg.braid')).toHaveLength(2);
    const art = region().querySelectorAll('.epilogue__memories svg');
    expect(art).toHaveLength(6);
    for (const svg of art) {
      expect(svg).toHaveAttribute('aria-hidden', 'true');
      expect(svg).toHaveAttribute('focusable', 'false');
      expect(svg.querySelector('a, [tabindex], text, title, desc, foreignObject')).toBeNull();
    }
  });

  it('closes with the tagline as one sentence, the signature and the way back', () => {
    render(<Epilogue />);
    const tagline = region().querySelector('.epilogue__tagline')!;
    // Revealed a word at a time, but one sentence in the accessibility tree.
    expect(tagline.querySelectorAll('.epilogue__word')).toHaveLength(5);
    expect(tagline.textContent).toBe('Every Land Has a Story.');
    const signature = region().querySelector('.epilogue__signature')!;
    expect(signature).toHaveTextContent('Landwoven. Volume 01 · Threads of the Peninsula');
    const back = within(region()).getByRole('link', { name: 'Return to the Beginning' });
    const follows = (a: Node, b: Node) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(follows(tagline, signature)).toBe(true);
    expect(follows(signature, back)).toBe(true);
  });

  it('returns to the beginning with a plain link to the opening', () => {
    render(<App />);
    const back = within(region()).getByRole('link', { name: 'Return to the Beginning' });
    expect(back).toHaveAttribute('href', '#hero');
    // The footer's own way back (Phase 8D.1D) is named apart, so this name stays unique.
    expect(screen.getAllByRole('link', { name: 'Return to the Beginning' })).toEqual([back]);
    const footer = within(screen.getByRole('contentinfo'));
    expect(footer.getByRole('link', { name: 'Back to the opening' })).toHaveAttribute(
      'href',
      '#hero',
    );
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

/** A path's first and last points (its commands end on their end point). */
const ends = (d: string) => {
  const numbers = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
  return { start: numbers.slice(0, 2), end: numbers.slice(-2) };
};

/** A strand's pieces in order down the braid. */
const strandPieces = (braid: BraidGeometry, strand: number) =>
  braid.pieces.filter((piece) => piece.strand === strand).sort((a, b) => a.from - b.from);

describe('The Eternal Thread geometry (Phase 8D.1C.2)', () => {
  it('sets the band: each photograph in its own proportion, Perak the tallest at its centre', () => {
    expect(COLUMN_WIDTHS.reduce((sum, w) => sum + w, 0) + 2 * MEMORY_GAP).toBeCloseTo(1, 9);
    // Shown whole: Penang and Kuala Lumpur at 4:3, Perak at 16:9 and PERAK_SCALE taller.
    expect(COLUMN_WIDTHS[0]! / FRAME_HEIGHTS[0]!).toBeCloseTo(4 / 3, 9);
    expect(COLUMN_WIDTHS[1]! / FRAME_HEIGHTS[1]!).toBeCloseTo(16 / 9, 9);
    expect(FRAME_HEIGHTS[1]! / FRAME_HEIGHTS[0]!).toBeCloseTo(PERAK_SCALE, 9);
    expect(COLUMN_WIDTHS[0]).toBeCloseTo(COLUMN_WIDTHS[2]!, 9);
    // Symmetrical about the centre, so Perak sits on the epilogue's axis.
    expect(DROP_X[1]).toBeCloseTo(MEMORY_W / 2, 6);
    expect(DROP_X[0]! + DROP_X[2]!).toBeCloseTo(MEMORY_W, 6);
    // It descends from north to south, and Perak stands above and below both others.
    const [penang, perak, kl] = MEMORY_OFFSETS;
    expect(perak).toBe(0);
    expect(penang).toBeGreaterThan(0);
    expect(kl).toBeGreaterThan(penang);
    expect(kl + FRAME_HEIGHTS[2]!).toBeLessThan(perak + FRAME_HEIGHTS[1]!);
    expect(MEMORY_STAGGER).toBe(kl);
  });

  it('divides one thread on the centre axis into a strand landing on each memory', () => {
    expect(WOVEN_MEMORY.plies).toHaveLength(3);
    const fall = MEMORY_H - MEMORY_STAGGER * MEMORY_W;
    WOVEN_MEMORY.plies.forEach((d, index) => {
      expect(d).not.toMatch(/NaN|Infinity/);
      const { start, end } = ends(d);
      expect(start).toEqual([MEMORY_W / 2, 0]);
      expect(end[0]).toBeCloseTo(DROP_X[index]!, 0);
      // Each lands on its memory's knot: lower than Perak's by its offset.
      expect(end[1]).toBeCloseTo(fall + MEMORY_OFFSETS[index]! * MEMORY_W, 0);
    });
  });

  it.each([
    ['band', BRAID_ROW, DROP_X],
    ['stacked', BRAID_COLUMN, [48, 48, 48]],
  ] as const)('plaits three strands over and under into the diamond (%s)', (_, braid, startX) => {
    const centre = braid.width / 2;
    // Every crossing is within the weave: nothing crosses on the way to it.
    expect(braid.crossings.length).toBeGreaterThanOrEqual(9);
    for (const crossing of braid.crossings) {
      expect(crossing.y).toBeGreaterThan(braid.weaveIn);
      expect(crossing.y).toBeLessThan(braid.weaveOut);
    }
    for (let strand = 0; strand < 3; strand++) {
      // A plait, not a twist: each strand passes over, then under, in turn.
      const own = braid.crossings.filter((c) => c.over === strand || c.under === strand);
      expect(own.length).toBeGreaterThanOrEqual(5);
      own.slice(1).forEach((c, i) => {
        expect(c.over === strand).not.toBe(own[i]!.over === strand);
      });
      // One continuous line: its pieces meet end to start, from its memory (or knot) at
      // the top to the diamond's upper point.
      const pieces = strandPieces(braid, strand);
      expect(pieces[0]!.from).toBe(0);
      pieces.slice(1).forEach((piece, i) => {
        expect(piece.from).toBe(pieces[i]!.to);
        expect(ends(piece.d).start).toEqual(ends(pieces[i]!.d).end);
      });
      const first = ends(pieces[0]!.d);
      expect(first.start[0]).toBeCloseTo(startX[strand]!, 0);
      expect(first.start[1]).toBe(0);
      const last = ends(pieces.at(-1)!.d);
      expect(last.end[0]).toBeCloseTo(centre, 0);
      expect(last.end[1]).toBeCloseTo(braid.knot.y - braid.knot.r, 0);
      // Exactly the pieces over a crossing are drawn over (with a casing).
      expect(pieces.filter((piece) => piece.over)).toHaveLength(
        own.filter((c) => c.over === strand).length,
      );
    }
    // The diamond closes the drawing, on the centre axis.
    expect(braid.knot.x).toBe(centre);
    expect(braid.knot.y + braid.knot.r).toBe(braid.height);
    for (const piece of braid.pieces) {
      expect(piece.d).not.toMatch(/NaN|Infinity/);
      expect(piece.to).toBeGreaterThan(piece.from);
      // The highlight runs only through the weave, in order down it.
      if (piece.glint) {
        expect(piece.glint.to).toBeGreaterThan(piece.glint.from);
        expect(piece.glint.from).toBeGreaterThanOrEqual(0);
        expect(piece.glint.to).toBeLessThanOrEqual(1);
      }
    }
  });

  it('carries a strand for each memory passed down the stacked journey', () => {
    expect(linkPaths(1).plies).toHaveLength(1);
    expect(linkPaths(2).plies).toHaveLength(2);
    for (const d of [...linkPaths(1).plies, ...linkPaths(2).plies]) {
      expect(d).not.toMatch(/NaN|Infinity/);
      // From the knot under one memory to the knot above the next, on the centre axis.
      expect(ends(d).start).toEqual([24, 0]);
      expect(ends(d).end).toEqual([24, 96]);
    }
  });
});
