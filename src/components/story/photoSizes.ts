/**
 * How wide each appearance of a documentary photograph is shown (the HTML sizes
 * attribute), shared so that a later appearance can ask for the same file the browser
 * already has.
 */

/** Chapter plates: the editorial column on wide screens, the page width less its gutters on small ones. */
export const PLATE_SIZES = '(min-width: 40rem) 34rem, calc(100vw - 2rem)';

/**
 * Chapter-opening plates (Phase 6G): wider on large desktops (42rem from 80rem). At 1×
 * and 2× this still selects the 800w and 1200w files the 34rem plate used, so no new files.
 */
export const OPENING_PLATE_SIZES =
  '(min-width: 80rem) 42rem, (min-width: 40rem) 34rem, calc(100vw - 2rem)';

/** The photograph in a discovery panel: a little larger on desktop (Phase 6G). */
export const PANEL_PLATE_SIZES =
  '(min-width: 64rem) 24rem, (min-width: 24rem) 20rem, calc(100vw - 5rem)';

/**
 * Epilogue memories: under a third of the row when side by side (from 72rem), about two
 * fifths of it beside their text (from 40rem), and the page width above it on phones.
 */
export const MEMORY_SIZES = '(min-width: 72rem) 25vw, (min-width: 40rem) 40vw, 100vw';

/** Colophon thumbnails of a photograph shown nowhere else on the way there. */
export const THUMB_SIZES = '6rem';
