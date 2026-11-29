/**
 * When the opening sequence of "The First Thread" plays (Phase 6, signature hero motion).
 *
 * The sequence is a one-time entrance, decided once as the page first renders:
 * - it plays only when the visitor arrives at the opening (no hash, or the opening's own),
 *   not on a direct chapter link, where the opening is out of sight;
 * - never when motion is reduced: the reader's saved Motion choice wins, otherwise the
 *   system preference (the same order as MotionPreference.tsx);
 * - and once: the hero removes its trigger when the sequence ends (or is cancelled), so
 *   returning to the opening, palette changes and Motion toggles never replay it.
 * Without JavaScript nothing is rendered at all; without CSS animation support the content
 * is simply shown, because every keyframe animates from a hidden state to the natural one.
 */
import { MOTION_STORAGE_KEY, REDUCED_MOTION_QUERY } from '../../app/MotionPreference.tsx';
import { readStorage } from '../../lib/storage.ts';
import { TOP_ID } from '../../lib/hashNavigation.ts';

/** The final animation of the sequence: the glint along the woven thread (Phase 6I.2). */
export const OPENING_FINAL_ANIMATION = 'opening-glint';
export const OPENING_FINAL_CLASS = 'first-thread__glint';

export function decideOpening({
  hash,
  storedChoice,
  systemReduced,
}: {
  hash: string;
  storedChoice: string | null;
  systemReduced: boolean;
}): boolean {
  const atOpening = hash === '' || hash === '#' || hash === `#${TOP_ID}`;
  const reduced = storedChoice === 'reduced' || (storedChoice !== 'full' && systemReduced);
  return atOpening && !reduced;
}

/**
 * When the sequence started, on the navigation clock (performance.now()), so the 3D
 * thread's draw and glint (threadOpening.ts) keep time with the CSS sequence, which
 * starts as the hero first renders, not at navigation (Phase 8D.1B: a few hundred ms
 * later, or more on a slow load; the two were drawn apart in the middle of the sequence).
 * Marked once, by the hero; 0 until then.
 */
let sequenceStart: number | null = null;

export function markOpeningStart(at: number): void {
  sequenceStart ??= at;
}

export function openingStart(): number {
  return sequenceStart ?? 0;
}

/** Reads the current page's state; safe where matchMedia or storage are unavailable. */
export function shouldPlayOpening(): boolean {
  if (typeof window === 'undefined') return false;
  return decideOpening({
    hash: window.location.hash,
    storedChoice: readStorage(MOTION_STORAGE_KEY),
    systemReduced:
      typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_MOTION_QUERY).matches,
  });
}
