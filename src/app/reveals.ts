/**
 * Editorial reveals (Phase 6E, DESIGN_SYSTEM.md §6): chapter titles and story-beat headings
 * make a short, once-only entrance the first time the visitor sees them. The choreography
 * is CSS (layout.css, "editorial reveals"); this controller only decides when each element
 * reveals, through one shared IntersectionObserver.
 *
 * Elements opt in with `data-reveal`. They are hidden only while
 * `<html data-reveals="armed">` is set, which happens last, once the observer is running,
 * so content is never hidden if IntersectionObserver is missing, initialisation throws or
 * JavaScript fails. Each element then moves, once, to `data-revealed`:
 * - `play`: it crossed the trigger line 12% inside the visible band (below the fixed
 *   header, above the bottom chapter bar on narrow screens; both measured, and re-measured
 *   when they resize, e.g. with enlarged text), or rested visible just inside the band's
 *   lower edge for a moment. The CSS entrance runs, and `done` follows when it ends.
 * - `instant`: it was already visible or above when the controller armed, it came into
 *   view from above, or it came into view while a Back/Forward traversal or a restored
 *   load settled (see settleInstantly). Shown at once: nothing visible is ever hidden.
 * - `done`: the entrance has finished. Nothing hides or replays it again.
 * Fast scrolling can carry an element past the band between two frames; when scrolling
 * ends, a sweep reveals anything visible or already passed, so no heading stays invisible.
 * Disarming (reduced motion chosen, or unmount) completes every entrance at once.
 *
 * No layout is changed and nothing is read per frame: entries, one sweep per scroll end
 * and a re-measure when the header or chapter bar resizes (plus a brief scroll listener
 * only while a restored position settles).
 */

/** How far inside the visible band an element's top must be to start its entrance. */
export const TRIGGER_FRACTION = 0.12;
/** How long an element must rest visible below the trigger line before it reveals. */
export const DWELL_MS = 600;
/** After a traversal or a restored load, arrivals within this window are shown at once. */
export const INSTANT_WINDOW_MS = 1200;
/** A hash change this soon after a fragment-link click is the link's, not a traversal. */
const LINK_WINDOW_MS = 1000;
const THRESHOLDS = Array.from({ length: 21 }, (_, index) => index / 20);

export type RevealState = 'play' | 'instant' | 'done';

interface Band {
  top: number;
  bottom: number;
}

/** The visible band: below the header, above a bottom chapter bar (narrow screens). */
export function measureBand(doc: Document = document, win: Window = window): Band {
  const header = doc.querySelector('.site-header')?.getBoundingClientRect();
  const top = header ? Math.min(Math.max(0, header.bottom), win.innerHeight) : 0;
  const rail = doc.querySelector('.chapter-rail')?.getBoundingClientRect();
  const bar = rail && rail.width >= win.innerWidth - 1 && rail.top > win.innerHeight / 2;
  const bottom = bar ? rail.top : win.innerHeight;
  return { top, bottom: Math.max(top + 1, bottom) };
}

/**
 * Where an element stands against the band: `above` (top above the band: passed, or
 * coming in from above), `past` (top at or above the trigger line), `peeking` (visible
 * just inside the lower edge) or `below`.
 */
export function classify(
  rect: Pick<DOMRect, 'top' | 'bottom'>,
  band: Band,
): 'above' | 'past' | 'peeking' | 'below' {
  if (rect.top < band.top) return 'above';
  const line = band.bottom - TRIGGER_FRACTION * (band.bottom - band.top);
  if (rect.top <= line) return 'past';
  if (rect.top < band.bottom) return 'peeking';
  return 'below';
}

/** Arms the reveals; returns the disarm function (which completes every entrance). */
export function startReveals(doc: Document = document, win: Window = window): () => void {
  if (typeof IntersectionObserver !== 'function') return () => {};
  const root = doc.documentElement;
  const now = () => win.performance.now();

  let band = measureBand(doc, win);
  let observer: IntersectionObserver | null = null;
  let instantUntil = 0;
  let lastLinkClick = -Infinity;
  let frame = 0;
  let settleTimer = 0;
  const dwell = new Map<Element, number>();

  const pending = () =>
    Array.from(doc.querySelectorAll<HTMLElement>('[data-reveal]:not([data-revealed])'));

  const reveal = (element: Element, state: RevealState) => {
    (element as HTMLElement).dataset.revealed = state;
    observer?.unobserve(element);
    win.clearTimeout(dwell.get(element));
    dwell.delete(element);
  };

  const consider = (element: Element, rect: Pick<DOMRect, 'top' | 'bottom'>) => {
    if ((element as HTMLElement).dataset.revealed) return;
    const where = classify(rect, band);
    if (where === 'above') reveal(element, 'instant');
    else if (where === 'past') reveal(element, now() < instantUntil ? 'instant' : 'play');
    else if (where === 'peeking' && !dwell.has(element)) {
      dwell.set(
        element,
        win.setTimeout(() => {
          dwell.delete(element);
          const where = classify(element.getBoundingClientRect(), band);
          if (where === 'above') reveal(element, 'instant');
          else if (where !== 'below') reveal(element, now() < instantUntil ? 'instant' : 'play');
        }, DWELL_MS),
      );
    }
  };

  /** Everything visible or already passed is revealed (used on arming and scroll end). */
  const sweep = (state: 'instant' | 'consider') => {
    for (const element of pending()) {
      const rect = element.getBoundingClientRect();
      if (rect.top >= band.bottom) continue;
      if (state === 'instant') reveal(element, 'instant');
      else consider(element, rect);
    }
  };

  const observe = () => {
    observer?.disconnect();
    const bottomInset = win.innerHeight - band.bottom;
    const next = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) consider(entry.target, entry.boundingClientRect);
          else {
            win.clearTimeout(dwell.get(entry.target));
            dwell.delete(entry.target);
          }
        }
      },
      {
        rootMargin: `${-Math.round(band.top)}px 0px ${-Math.round(bottomInset)}px 0px`,
        threshold: THRESHOLDS,
      },
    );
    for (const element of pending()) next.observe(element);
    observer = next;
  };

  // The header and bottom bar change size with the viewport and the reader's text size.
  const remeasure = () => {
    win.cancelAnimationFrame(frame);
    frame = win.requestAnimationFrame(() => {
      const next = measureBand(doc, win);
      if (Math.abs(next.top - band.top) < 1 && Math.abs(next.bottom - band.bottom) < 1) return;
      band = next;
      observe();
    });
  };
  const resizeObserver =
    typeof ResizeObserver === 'function' ? new ResizeObserver(remeasure) : null;

  const onScrollEnd = () => sweep('consider');

  /*
   * While a restored position or a Back/Forward traversal settles, arrivals are shown at
   * once. The observer reports a frame or more late (later still while the Stage starts
   * up), so for that short while a passive scroll listener shows them in the same frame
   * as the jump; it is removed again afterwards, so ordinary scrolling does no work here.
   */
  const onSettlingScroll = () => sweep('instant');
  const settleInstantly = (until: 'load' | number) => {
    instantUntil = Infinity;
    win.addEventListener('scroll', onSettlingScroll, { passive: true });
    sweep('instant');
    const release = (ms: number) => {
      win.clearTimeout(settleTimer);
      settleTimer = win.setTimeout(() => {
        instantUntil = 0;
        win.removeEventListener('scroll', onSettlingScroll);
      }, ms);
    };
    if (until !== 'load' || doc.readyState === 'complete') {
      release(until === 'load' ? INSTANT_WINDOW_MS : until);
    } else {
      win.addEventListener('load', () => release(INSTANT_WINDOW_MS), { once: true });
    }
  };
  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (target instanceof Element && target.closest('a[href^="#"]')) lastLinkClick = now();
  };
  // Back/Forward between fragments: the hash changes without a link click.
  const onHashChange = () => {
    if (now() - lastLinkClick > LINK_WINDOW_MS) settleInstantly(INSTANT_WINDOW_MS);
  };
  const onAnimationEnd = (event: AnimationEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const element = target.closest<HTMLElement>('[data-revealed="play"]');
    if (!element || typeof element.getAnimations !== 'function') return;
    if (element.getAnimations({ subtree: true }).length === 0) element.dataset.revealed = 'done';
  };

  try {
    // Anything already visible or above is shown as it is; nothing visible is hidden.
    sweep('instant');
    observe();
    // A reload or history traversal may restore a scroll position (up to the load event
    // and shortly after): show what it lands on at once.
    const navigation = win.performance.getEntriesByType?.('navigation')[0] as
      PerformanceNavigationTiming | undefined;
    if (navigation?.type === 'reload' || navigation?.type === 'back_forward') {
      settleInstantly('load');
    }
    const header = doc.querySelector('.site-header');
    const rail = doc.querySelector('.chapter-rail');
    if (header) resizeObserver?.observe(header);
    if (rail) resizeObserver?.observe(rail);
    win.addEventListener('resize', remeasure);
    win.addEventListener('scrollend', onScrollEnd);
    win.addEventListener('hashchange', onHashChange);
    doc.addEventListener('click', onClick, true);
    doc.addEventListener('animationend', onAnimationEnd);
    root.dataset.reveals = 'armed';
  } catch {
    disarm();
    return () => {};
  }

  function disarm() {
    delete root.dataset.reveals;
    observer?.disconnect();
    observer = null;
    resizeObserver?.disconnect();
    win.cancelAnimationFrame(frame);
    win.clearTimeout(settleTimer);
    win.removeEventListener('scroll', onSettlingScroll);
    for (const timer of dwell.values()) win.clearTimeout(timer);
    dwell.clear();
    win.removeEventListener('resize', remeasure);
    win.removeEventListener('scrollend', onScrollEnd);
    win.removeEventListener('hashchange', onHashChange);
    doc.removeEventListener('click', onClick, true);
    doc.removeEventListener('animationend', onAnimationEnd);
    // Any entrance under way completes at once and can never replay.
    for (const element of doc.querySelectorAll<HTMLElement>('[data-revealed="play"]')) {
      element.dataset.revealed = 'done';
    }
  }

  return disarm;
}
