/**
 * The opening, "The First Thread" (Phase 6): the hero's text, its call to explore and the
 * decorative strand artwork.
 */
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../../App.tsx';
import { FIRST_THREAD, KNOT, LEAVE, STRAND_X, VIEW_H, VIEW_W } from './firstThread.ts';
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
    // The only focusable element in the opening is the call to explore.
    const focusable = heroRegion().querySelectorAll(
      'a[href], button, [tabindex]:not([tabindex="-1"])',
    );
    expect([...focusable].map((el) => el.textContent)).toEqual(['Explore the Stories']);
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
});
