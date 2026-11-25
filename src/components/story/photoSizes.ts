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

/**
 * Chapter exhibits (Phase 8A), by composition: how wide each is shown on desktop (it
 * shares rows with the beats there), and the page width less its gutters below 64rem.
 * - portrait (Penang): at most 32rem wide, so the 4:5 photograph stays within the viewport;
 * - evidence (Perak): seven of the twelve columns;
 * - panorama (Kuala Lumpur until Phase 8C.2.5, unused since): eight of the twelve columns;
 * - secondary (Penang's Lim Jetty, Phase 8C.2.4B): eight of the twelve columns, beside
 *   its beat (the 1200w file at most, so a DPR 2 screen gets 1200w).
 */
export const EXHIBIT_SIZES = {
  portrait: '(min-width: 64rem) 32rem, calc(100vw - 2rem)',
  evidence: '(min-width: 90rem) 48rem, (min-width: 64rem) 55vw, calc(100vw - 2rem)',
  panorama: '(min-width: 90rem) 54rem, (min-width: 64rem) 62vw, calc(100vw - 2rem)',
  secondary: '(min-width: 90rem) 54rem, (min-width: 64rem) 62vw, calc(100vw - 2rem)',
} as const;

/**
 * Cinematic documentary plates (Phase 8C.2.3), by composition:
 * - full: on desktop the window less its gutters (the chapter's width, 90rem, plus the
 *   scene reserve, 12rem, at most); below 64rem the whole width, edge to edge;
 * - framed: a window of 84% of the chapter's width at most (Kuala Lumpur, Phase 8C.2.5:
 *   about 950 CSS px at 1440, so a DPR 2 screen is given the 2000w file);
 * At 1440px and DPR 2 the full plate asks for about 2,650 device pixels and is given the
 * 2400w file, the largest exported (ASSETS_LICENSES.md).
 */
export const CINEMATIC_SIZES = {
  full: '(min-width: 64rem) calc(min(100vw, 102rem) - 2 * clamp(1rem, 4vw, 4rem)), 100vw',
  framed: '(min-width: 64rem) calc(0.84 * (min(100vw, 102rem) - 12rem - 8rem)), 100vw',
} as const;
