/**
 * The opening sequence (Phase 6): when it plays, and that it plays only once.
 */
import { act, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MOTION_STORAGE_KEY } from '../../app/MotionPreference.tsx';
import { Hero } from './Hero.tsx';
import { decideOpening, OPENING_FINAL_ANIMATION, OPENING_FINAL_CLASS } from './openingSequence.ts';

describe('decideOpening', () => {
  const at = (hash: string, storedChoice: string | null = null, systemReduced = false) =>
    decideOpening({ hash, storedChoice, systemReduced });

  it('plays on arrival at the opening, with motion allowed', () => {
    expect(at('')).toBe(true);
    expect(at('#')).toBe(true);
    expect(at('#hero')).toBe(true);
  });

  it('does not play on a direct chapter link, where the opening is out of sight', () => {
    expect(at('#penang')).toBe(false);
    expect(at('#kuala-lumpur')).toBe(false);
    expect(at('#epilogue')).toBe(false);
  });

  it('never plays with reduced motion; a saved Motion choice wins over the system', () => {
    expect(at('', null, true)).toBe(false);
    expect(at('', 'reduced', false)).toBe(false);
    expect(at('', 'full', true)).toBe(true);
  });
});

describe('Hero opening trigger', () => {
  const hero = () => document.querySelector('section.hero') as HTMLElement;
  const end = (target: Element, animationName: string, type = 'animationend') => {
    const event = new Event(type, { bubbles: true });
    Object.assign(event, { animationName });
    act(() => {
      target.dispatchEvent(event);
    });
  };

  afterEach(() => {
    window.localStorage.removeItem(MOTION_STORAGE_KEY);
    window.history.replaceState(null, '', window.location.pathname);
    vi.restoreAllMocks();
  });

  it('starts on arrival and ends for good when the last strand finishes', () => {
    render(createElement(Hero));
    expect(hero()).toHaveAttribute('data-opening', 'play');

    // Earlier animations finishing do not end it.
    end(hero().querySelector('.hero__title') as Element, 'opening-unveil');
    end(hero().querySelector('.first-thread__ply--1') as Element, OPENING_FINAL_ANIMATION);
    expect(hero()).toHaveAttribute('data-opening', 'play');

    end(hero().querySelector(`.${OPENING_FINAL_CLASS}`) as Element, OPENING_FINAL_ANIMATION);
    expect(hero()).not.toHaveAttribute('data-opening');
  });

  it('ends with the glint along the woven thread, its one and only final element (6I.2)', () => {
    expect(OPENING_FINAL_ANIMATION).toBe('opening-glint');
    expect(OPENING_FINAL_CLASS).toBe('first-thread__glint');
    render(createElement(Hero));
    expect(hero().querySelectorAll(`.${OPENING_FINAL_CLASS}`)).toHaveLength(1);
    // A ply finishing drawing no longer ends it; the glint does.
    end(hero().querySelector('.first-thread__ply--2') as Element, 'opening-draw');
    expect(hero()).toHaveAttribute('data-opening', 'play');
    end(hero().querySelector(`.${OPENING_FINAL_CLASS}`) as Element, OPENING_FINAL_ANIMATION);
    expect(hero()).not.toHaveAttribute('data-opening');
  });

  it('ends at once if its animations are cancelled (motion reduced part-way)', () => {
    render(createElement(Hero));
    end(hero().querySelector('.hero__tagline') as Element, 'opening-rise', 'animationcancel');
    expect(hero()).not.toHaveAttribute('data-opening');
  });

  it('is complete from the start with reduced motion or on a chapter link', () => {
    window.localStorage.setItem(MOTION_STORAGE_KEY, 'reduced');
    const { unmount } = render(createElement(Hero));
    expect(hero()).not.toHaveAttribute('data-opening');
    unmount();

    window.localStorage.removeItem(MOTION_STORAGE_KEY);
    window.history.replaceState(null, '', '#perak');
    render(createElement(Hero));
    expect(hero()).not.toHaveAttribute('data-opening');
  });
});
