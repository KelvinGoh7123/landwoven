/**
 * "The Land Awakens" (Phase 8D.1): the opening's horizon. Three approved documentary
 * photographs, one per destination, stand as softly feathered views on one gold horizon
 * line, each centred over its name and its strand of "The First Thread" (firstThread.ts):
 * Penang's shophouses on Armenian Street (Plate 01·1), Lenggong from the air (Plate 02·1)
 * and Kampung Baru under Kuala Lumpur's skyline (Plate 03·2). They stay three separate
 * views, divided by dark seams: never blended into one invented landscape.
 *
 * Pure and deterministic. The horizon shares the strand artwork's horizontal units: its
 * centre 0–VIEW_W span is exactly the artwork's width, and it extends LAND_MARGIN beyond
 * either side, so each view stands centred over its label (STRAND_X) at every width.
 * OpeningLand.tsx places the views from these numbers, as shares of the horizon.
 */
import {
  kualaLumpurSkyline2023,
  penangShophouses,
  perakLenggongAerial,
  type Photograph,
} from '../../content/photographs.ts';
import { STRAND_X, VIEW_W } from './firstThread.ts';

/** How far the horizon extends beyond the strand artwork on each side (user units). */
export const LAND_MARGIN = 200;
/** The ground line, and the horizon's height (the ground band below it). */
export const GROUND = 158;
export const LAND_H = 168;
/** The top of the horizon's view: the sky above it is the page's own. */
export const LAND_TOP = 20;
export const LAND_X0 = -LAND_MARGIN;
export const LAND_W = VIEW_W + 2 * LAND_MARGIN;

/** One destination's view: its photograph, framing, place on the horizon and sky glow. */
export interface LandView {
  readonly id: string;
  readonly photo: Photograph;
  /** The view's box, in user units: centred on its strand, standing on the ground. */
  readonly x: number;
  readonly width: number;
  readonly height: number;
  /** The photograph's framing inside the view (CSS object-position). */
  readonly focus: string;
  /** The chapter's sky glow behind it (an ellipse, user units). */
  readonly glow: { cx: number; cy: number; rx: number; ry: number };
}

function view(
  index: 0 | 1 | 2,
  id: string,
  photo: Photograph,
  size: { width: number; height: number; focus: string },
  glow: { dy: number; rx: number; ry: number },
): LandView {
  const cx = STRAND_X[index];
  return {
    id,
    photo,
    x: cx - size.width / 2,
    width: size.width,
    height: size.height,
    focus: size.focus,
    glow: { cx, cy: GROUND - glow.dy, rx: glow.rx, ry: glow.ry },
  };
}

/**
 * Perak, in the middle, is the tallest and nearest; Penang and Kuala Lumpur stand a little
 * lower beside it, so the three read in depth. Together they fill nearly the strand
 * artwork's width (a broad editorial panorama), but their boxes never touch: a narrow dark
 * seam divides each from the next, so they read as three views, not one landscape.
 */
export const OPENING_LAND: readonly LandView[] = [
  view(
    0,
    'penang',
    penangShophouses,
    { width: 200, height: 122, focus: '30% 40%' },
    { dy: 52, rx: 200, ry: 86 },
  ),
  view(
    1,
    'perak',
    perakLenggongAerial,
    { width: 202, height: 136, focus: '50% 62%' },
    { dy: 62, rx: 210, ry: 76 },
  ),
  view(
    2,
    'kuala-lumpur',
    kualaLumpurSkyline2023,
    { width: 200, height: 122, focus: '68% 58%' },
    { dy: 52, rx: 200, ry: 86 },
  ),
];

const fmt = (n: number) => String(Math.round(n * 10) / 10);
const percent = (share: number) => `${Math.round(share * 10000) / 100}%`;

/** The ground band, and the gold horizon line that runs under all three views. */
export const LAND_GROUND = `M${LAND_X0} ${GROUND}h${LAND_W}v${fmt(LAND_H - GROUND)}h${-LAND_W}Z`;
export const LAND_HORIZON = `M${LAND_X0} ${GROUND}H${LAND_X0 + LAND_W}`;

/** A view's box as shares of the horizon (CSS percentages), standing on the ground. */
export function viewBox({ x, width, height }: LandView) {
  const tall = LAND_H - LAND_TOP;
  return {
    left: percent((x - LAND_X0) / LAND_W),
    width: percent(width / LAND_W),
    height: percent(height / tall),
    bottom: percent((LAND_H - GROUND) / tall),
  };
}
