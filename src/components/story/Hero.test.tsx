/**
 * The opening, "The First Thread" (Phase 6): the hero's text, its call to explore and the
 * decorative strand artwork.
 */
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../../App.tsx';
import { OPENING_STAGE } from '../../content/opening.ts';
import {
  FIRST_THREAD,
  KNOT,
  LEAVE,
  LEAVE_HOLD,
  plyAmplitude,
  STRAND_X,
  VIEW_H,
  VIEW_W,
  weavePoint,
} from './firstThread.ts';
import { Hero } from './Hero.tsx';

const heroRegion = () => screen.getByRole('region', { name: 'Landwoven.' });

describe('Hero', () => {
  it('names the volume: wordmark heading, tagline and the Volume 01 line', () => {
    render(<Hero />);
    expect(screen.getByRole('heading', { level: 1, name: 'Landwoven.' })).toBeInTheDocument();
    expect(screen.getByText('Every Land Has a Story.')).toBeInTheDocument();
    const volume = screen.getByText('Threads of the Peninsula').closest('p');
    expect(volume).toHaveTextContent(/^Volume 01 — Threads of the Peninsula$/);
  });

  it('lists the three destinations as a list, in story order, with number, place and title', () => {
    render(<Hero />);
    const gateway = heroRegion().querySelector('.gateway') as HTMLElement;
    const items = within(gateway).getAllByRole('listitem');
    expect(items.map((item) => within(item).getByRole('link'))).toEqual([
      within(gateway).getByRole('link', { name: '01 Penang The Streets of Memory' }),
      within(gateway).getByRole('link', { name: '02 Perak The Echoes of Time' }),
      within(gateway).getByRole('link', { name: '03 Kuala Lumpur Between Two Worlds' }),
    ]);
  });

  it('makes no claim about a Volume 02', () => {
    render(<Hero />);
    expect(heroRegion()).not.toHaveTextContent(/volume\s*0?2/i);
  });

  it('leads to the Penang chapter with a plain link', () => {
    render(<App />);
    const cta = within(heroRegion()).getByRole('link', { name: 'Begin the Journey' });
    expect(cta).toHaveAttribute('href', '#penang');
    expect(document.getElementById('penang')).toHaveAttribute('tabindex', '-1');
  });

  it('keeps the strand artwork decorative: hidden, unfocusable, with no text of its own', () => {
    render(<Hero />);
    const art = heroRegion().querySelector('svg.first-thread') as SVGSVGElement;
    expect(art).toHaveAttribute('aria-hidden', 'true');
    expect(art).toHaveAttribute('focusable', 'false');
    expect(art.querySelector('a, [tabindex], text, title, desc, foreignObject')).toBeNull();
    // The only focusable elements in the opening are the three portals (Phase 8D.1B) and
    // the call to begin; nothing in the artwork or the photographs.
    const focusable = heroRegion().querySelectorAll(
      'a[href], button, [tabindex]:not([tabindex="-1"])',
    );
    expect([...focusable].map((el) => el.textContent)).toEqual([
      '01 Penang The Streets of Memory',
      '02 Perak The Echoes of Time',
      '03 Kuala Lumpur Between Two Worlds',
      'Begin the Journey',
    ]);
  });

  it('makes each whole portal one link to its chapter, named by its words (8D.1B)', () => {
    render(<Hero />);
    const gateway = heroRegion().querySelector('.gateway') as HTMLElement;
    const links = within(gateway).getAllByRole('link');
    expect(links.map((link) => [link.getAttribute('href'), link.textContent])).toEqual([
      ['#penang', '01 Penang The Streets of Memory'],
      ['#perak', '02 Perak The Echoes of Time'],
      ['#kuala-lumpur', '03 Kuala Lumpur Between Two Worlds'],
    ]);
    for (const link of links) {
      // The photograph is inside the link but decorative: no nested control, no alt text.
      expect(link.querySelector('a, button, [tabindex]')).toBeNull();
      const window = link.querySelector('.portal__window') as HTMLElement;
      expect(window).toHaveAttribute('aria-hidden', 'true');
      expect(window.querySelector('img')).toHaveAttribute('alt', '');
    }
  });

  it('stands the portals over their strands: the gateway precedes the artwork (8D.1B)', () => {
    render(<Hero />);
    const gateway = heroRegion().querySelector('.gateway')!;
    const art = heroRegion().querySelector('svg.first-thread')!;
    expect(gateway.compareDocumentPosition(art) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(gateway.querySelectorAll('img')).toHaveLength(3);
  });

  it('credits the portal photographs visibly, with plate, photographer and licence (8D.1B)', () => {
    render(<Hero />);
    const credit = heroRegion().querySelector('.hero__credit') as HTMLElement;
    expect(credit.textContent).toBe(
      'Photographs Plate 01·1, Supanut Arunoprayote (CC BY 4.0) · ' +
        'Plate 02·1, Kz Chai (Pexels Licence) · Plate 03·2, Wiki Farazi (CC0 1.0)',
    );
  });

  it('draws one glint along the woven thread, and holds the fade for the 3D handover (6I.2)', () => {
    render(<Hero />);
    const art = heroRegion().querySelector('svg.first-thread') as SVGSVGElement;
    // A single static path along the centre line, shown only by the opening sequence.
    const glints = art.querySelectorAll('.first-thread__glint');
    expect(glints).toHaveLength(1);
    expect(glints[0]).toHaveAttribute('d', FIRST_THREAD.core);
    expect(glints[0]).toHaveAttribute('pathLength', '1');
    // The leaving fade gains a stop part-way, between the opaque and the clear stops.
    const stops = [...art.querySelectorAll('#first-thread-leave stop')];
    expect(stops.map((stop) => stop.getAttribute('offset'))).toEqual([
      '0',
      String(LEAVE_HOLD),
      '1',
    ]);
    expect(stops[1]).toHaveClass('first-thread__stop--hold');
  });
});

describe('First Thread geometry', () => {
  it('starts one strand under each destination and gathers them at the knot', () => {
    expect(FIRST_THREAD.strands).toHaveLength(3);
    FIRST_THREAD.strands.forEach((d, index) => {
      expect(d.startsWith(`M${STRAND_X[index]!.toFixed(1).replace(/\.0$/, '')} 0`)).toBe(true);
      expect(d.endsWith(`${KNOT[0]} ${KNOT[1]}`)).toBe(true);
    });
  });

  it('twists three plies out of the knot, as finite, static paths', () => {
    expect(FIRST_THREAD.plies).toHaveLength(3);
    for (const d of [...FIRST_THREAD.plies, FIRST_THREAD.core]) {
      expect(d.startsWith(`M${KNOT[0]} ${KNOT[1]}`)).toBe(true);
      expect(d).not.toMatch(/NaN|Infinity/);
    }
    expect(new Set(FIRST_THREAD.plies).size).toBe(3);
  });

  it('hands over to the 3D thread: runs low inside the artwork, turns upwards past the corner and fades out first (8D.1B)', () => {
    // The centre line's samples, as numbers.
    const points = [...FIRST_THREAD.core.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(
      ([, x, y]) => [Number(x), Number(y)] as const,
    );
    const end = points.at(-1)!;
    const before = points.at(-2)!;
    const lowest = Math.max(...points.map(([, y]) => y));
    // It leaves the artwork past its right edge, but stays above its bottom (8D.1B), plies
    // included, so it never runs into the call to begin beneath...
    expect(end[0]).toBeGreaterThan(VIEW_W);
    expect(lowest + plyAmplitude(1)).toBeLessThanOrEqual(VIEW_H);
    // ...and ends rising, along the 3D thread's line, not still falling away from it.
    expect(end[1]).toBeLessThan(before[1]);
    expect(end[1]).toBeLessThan(lowest);
    // The fade is complete by the end of the line, so nothing reaches the 3D thread itself.
    expect(LEAVE.from).toBeLessThan(LEAVE.to);
    expect(LEAVE.to).toBeLessThanOrEqual(end[0]);
  });

  it('joins the 3D thread where the woven thread already rises along it, within its fade (6I.2)', () => {
    const t = OPENING_STAGE.anchor.t;
    const [x, y] = weavePoint(t);
    // Inside the held part of the fade, before it is clear.
    expect(x).toBeGreaterThan(LEAVE.from + (LEAVE.to - LEAVE.from) * LEAVE_HOLD);
    expect(x).toBeLessThan(LEAVE.to);
    // Rising towards the lower right's 3D thread (screen y decreases), not still falling.
    const [, yAfter] = weavePoint(t + 0.01);
    expect(yAfter).toBeLessThan(y);
    expect(weavePoint(1)).toEqual([VIEW_W + 20, 94]);
    // It rises there at the slope the 3D thread was measured at (about −0.21), as before.
    const [x2, y2] = weavePoint(t + 0.001);
    expect((y2 - y) / (x2 - x)).toBeCloseTo(-0.21, 2);
    // The plies have fully opened out there.
    expect(plyAmplitude(t)).toBeGreaterThan(plyAmplitude(0));
  });
});
