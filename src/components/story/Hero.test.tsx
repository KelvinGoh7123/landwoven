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

  it('lists the three destinations as text, in story order', () => {
    render(<Hero />);
    const route = heroRegion().querySelector('.hero__route');
    expect(route).toHaveTextContent(/^Penang, Perak, Kuala Lumpur$/);
  });

  it('makes no claim about a Volume 02', () => {
    render(<Hero />);
    expect(heroRegion()).not.toHaveTextContent(/volume\s*0?2/i);
  });

  it('leads to the Penang chapter with a plain link', () => {
    render(<App />);
    const cta = within(heroRegion()).getByRole('link', { name: 'Explore the Stories' });
    expect(cta).toHaveAttribute('href', '#penang');
    expect(document.getElementById('penang')).toHaveAttribute('tabindex', '-1');
  });

  it('keeps the strand artwork decorative: hidden, unfocusable, with no text of its own', () => {
    render(<Hero />);
    const art = heroRegion().querySelector('svg.first-thread') as SVGSVGElement;
    expect(art).toHaveAttribute('aria-hidden', 'true');
    expect(art).toHaveAttribute('focusable', 'false');
    expect(art.querySelector('a, [tabindex], text, title, desc, foreignObject')).toBeNull();
    // The only focusable elements in the opening are the destination names (Phase 8D.1)
    // and the call to explore; nothing in the artwork.
    const focusable = heroRegion().querySelectorAll(
      'a[href], button, [tabindex]:not([tabindex="-1"])',
    );
    expect([...focusable].map((el) => el.textContent)).toEqual([
      'Penang',
      'Perak',
      'Kuala Lumpur',
      'Explore the Stories',
    ]);
  });

  it('names each destination as a link to its chapter, in story order (8D.1)', () => {
    render(<Hero />);
    const route = heroRegion().querySelector('.hero__route') as HTMLElement;
    const links = within(route).getAllByRole('link');
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Penang', '#penang'],
      ['Perak', '#perak'],
      ['Kuala Lumpur', '#kuala-lumpur'],
    ]);
  });

  it('keeps the horizon decorative: hidden, unfocusable, one view over each name (8D.1)', () => {
    render(<Hero />);
    const land = heroRegion().querySelector('.opening-land') as HTMLElement;
    expect(land).toHaveAttribute('aria-hidden', 'true');
    expect(land.querySelector('a, button, [tabindex], text, title, desc')).toBeNull();
    // Its photographs are decorative here (each is described on its chapter plate).
    const images = [...land.querySelectorAll('img')];
    expect(images).toHaveLength(3);
    for (const image of images) expect(image).toHaveAttribute('alt', '');
    // Above the names, in the same order as the links below it.
    const places = [...land.querySelectorAll('.opening-land__place')].map((g) =>
      [...g.classList].find((name) => name.startsWith('opening-land__place--')),
    );
    expect(places).toEqual([
      'opening-land__place--penang',
      'opening-land__place--perak',
      'opening-land__place--kuala-lumpur',
    ]);
    const route = heroRegion().querySelector('.hero__route')!;
    expect(land.compareDocumentPosition(route) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('credits the horizon photographs visibly, with photographer, licence and plate (8D.1)', () => {
    render(<Hero />);
    const credit = heroRegion().querySelector('.hero__credit') as HTMLElement;
    expect(credit.textContent).toBe(
      'Photographs: Supanut Arunoprayote (CC BY 4.0, Plate 01·1) · ' +
        'Kz Chai (Pexels Licence, Plate 02·1) · Wiki Farazi (CC0 1.0, Plate 03·2)',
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

  it('hands over to the 3D thread: dips past the corner, turns upwards and fades out first', () => {
    // The centre line's samples, as numbers.
    const points = [...FIRST_THREAD.core.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(
      ([, x, y]) => [Number(x), Number(y)] as const,
    );
    const end = points.at(-1)!;
    const before = points.at(-2)!;
    const lowest = Math.max(...points.map(([, y]) => y));
    // It leaves the artwork past its lower-right corner (the SVG overflows visibly)...
    expect(end[0]).toBeGreaterThan(VIEW_W);
    expect(lowest).toBeGreaterThan(VIEW_H);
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
    expect(weavePoint(1)).toEqual([VIEW_W + 20, 248]);
    // The plies have fully opened out there.
    expect(plyAmplitude(t)).toBeGreaterThan(plyAmplitude(0));
  });
});
