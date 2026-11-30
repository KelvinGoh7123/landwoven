/**
 * Navigation modes (Phase 8C.5B, "Adaptive Cinematic Navigation").
 *
 * - Desktop, from 64rem wide: the header holds the chapter list.
 * - Below 64rem: the header (wordmark, Motion toggle) and the three-chapter bottom bar.
 * - Compact, below 64rem wide and below 34rem tall: a short screen (a phone on its side)
 *   or enlarged text (at 200% text, 34rem is 1088px, so most phones and laptops). The
 *   header scrolls away with the page, and one slim labelled chapter control replaces the
 *   bar; it opens a contents panel that also holds the Motion toggle.
 *
 * The same query is written in layout.css, where it decides what is shown: rem in a
 * media query follows the browser's text-size setting (not the page's own font size),
 * so it responds to the reader's preference and to window and orientation changes
 * without any listener. Scripts read it only to keep focus and the panel consistent when
 * the mode changes.
 */
export const COMPACT_NAV_QUERY = '(width < 64rem) and (height < 34rem)';

export function compactNavigationMatches(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(COMPACT_NAV_QUERY).matches;
}

/** Subscribes to compact-mode changes; returns the unsubscribe function. */
export function onCompactNavigationChange(listener: (compact: boolean) => void): () => void {
  if (typeof window.matchMedia !== 'function') return () => {};
  const query = window.matchMedia(COMPACT_NAV_QUERY);
  const handle = (event: MediaQueryListEvent) => listener(event.matches);
  query.addEventListener('change', handle);
  return () => query.removeEventListener('change', handle);
}
