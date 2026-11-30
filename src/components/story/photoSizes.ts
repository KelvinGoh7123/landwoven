import { COLUMN_WIDTHS } from './wovenMemory.ts';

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
 * Epilogue memories ("The Eternal Thread", Phase 8D.1C.2): from 72rem one band across
 * MEMORY_ROW (layout.css), each photograph its column's share of it (wovenMemory.ts):
 * Perak, the 16:9 aerial, the wide centre; Penang and Kuala Lumpur (4:3) the outer two.
 * Below that, stacked down the page: its width less the gutters, at most 40rem.
 * Every memory is shown whole, in its own proportion (no frame crops it any longer).
 */
export const MEMORY_ROW = 'min(100vw - 6rem, 100rem)';

/** A memory's sizes attribute: the wide centre for a photograph wider than 4:3, else an outer column. */
export function memorySizes(photo: { width: number; height: number }): string {
  const share = COLUMN_WIDTHS[photo.width / photo.height > 4 / 3 + 0.01 ? 1 : 0]!;
  return `(min-width: 72rem) calc(${share.toFixed(3)} * ${MEMORY_ROW}), min(40rem, 100vw - 2rem)`;
}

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

/**
 * The photographic archive (Phase 8D.1D, "The Living Archive"; its rows, Phase 8D.1D.2):
 * the colophon's width is the epilogue's (on desktop the window less the scene reserve, at
 * most 90rem, less its gutters; below 64rem the window less its gutters). From 64rem the
 * catalogue is ten columns, 3rem apart, and its entries:
 * - feature: the photograph in three fifths of the width beside its record;
 * - wide: six columns of a row of two; narrow: the other four;
 * - portrait: four columns, at most 20rem (the 4:5 five-foot way).
 * A feature or wide photograph is shown at most 37.5rem wide, so at 1440 CSS px and DPR 2
 * it asks for 1,200 device pixels: the 1200w files, never the 1600w and wider ones the
 * full-bleed chapter plates use. Below 64rem each is as wide as the page (a portrait at
 * most 20rem).
 */
const ARCHIVE_DESKTOP = 'min(100vw - 12rem, 90rem) - 2 * clamp(16px, 4vw, 64px)';
const ARCHIVE_NARROW = 'calc(100vw - 2 * clamp(16px, 4vw, 64px))';

export type ArchiveLayout = 'feature' | 'wide' | 'narrow' | 'portrait';

export const ARCHIVE_SIZES: Readonly<Record<ArchiveLayout, string>> = {
  feature: `(min-width: 64rem) min(37.5rem, (${ARCHIVE_DESKTOP} - 3rem) * 0.6), ${ARCHIVE_NARROW}`,
  wide: `(min-width: 64rem) min(37.5rem, (${ARCHIVE_DESKTOP} - 27rem) * 0.6 + 15rem), ${ARCHIVE_NARROW}`,
  narrow: `(min-width: 64rem) calc((${ARCHIVE_DESKTOP} - 27rem) * 0.4 + 9rem), ${ARCHIVE_NARROW}`,
  portrait: `(min-width: 64rem) min(20rem, (${ARCHIVE_DESKTOP} - 27rem) * 0.4 + 9rem), min(20rem, ${ARCHIVE_NARROW})`,
};
