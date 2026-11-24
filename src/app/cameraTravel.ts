/**
 * Camera travel on the page (Phase 7B): `data-camera-travel` on the root element gives
 * each chapter's text-free camera passage its height (layout.css, `.chapter-passage`).
 * It is set only while the 3D stage can travel: WebGL 2 available, a tier with
 * `cameraTravel`, and motion not reduced. Reduced motion, the low tier and the no-WebGL
 * fallback therefore add no scroll distance.
 *
 * Switching it changes the page height above anything below a passage, so the reader's
 * place is kept: the story block at the reading line keeps its position on screen,
 * whatever the browser's own scroll anchoring has already done (the remaining difference
 * is corrected, so it never applies twice).
 */
export const CAMERA_TRAVEL_ATTRIBUTE = 'data-camera-travel';

/**
 * The story block the reader is on: the one across the reading line (the middle of the
 * viewport), or else the nearest to it. A passage is never the anchor: its own top does
 * not move when its height changes, so anchoring to it (or to a block above it) would
 * leave what the reader is looking at to jump by the passage's height.
 */
function blockAtReadingLine(doc: Document): Element | null {
  const line = (doc.defaultView?.innerHeight ?? 0) / 2;
  let nearest: Element | null = null;
  let best = Infinity;
  // A chapter's beats count one by one (Phase 7D.1B: a passage can sit among them).
  for (const block of doc.querySelectorAll(
    'main section > :not(.chapter-section__beats), main .chapter-section__beats > *',
  )) {
    if (block.classList.contains('chapter-passage')) continue;
    const { top, bottom } = block.getBoundingClientRect();
    const distance = line < top ? top - line : line > bottom ? line - bottom : 0;
    if (distance < best) {
      nearest = block;
      best = distance;
    }
  }
  return nearest;
}

export function applyCameraTravel(on: boolean, doc: Document = document): void {
  const root = doc.documentElement;
  if (root.hasAttribute(CAMERA_TRAVEL_ATTRIBUTE) === on) return;
  const anchor = blockAtReadingLine(doc);
  const before = anchor?.getBoundingClientRect().top;
  root.toggleAttribute(CAMERA_TRAVEL_ATTRIBUTE, on);
  if (!anchor || before === undefined) return;
  const shift = anchor.getBoundingClientRect().top - before;
  if (Math.abs(shift) >= 1) doc.defaultView?.scrollBy({ top: shift, behavior: 'instant' });
}
