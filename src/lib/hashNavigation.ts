/**
 * In-page navigation helpers. Navigation uses native fragment links (`href="#perak"`),
 * which resolve against the current document URL, so they work under any Vite base path
 * (e.g. /landwoven/) without building URLs by hand.
 */

/** Section id of the top-of-page target (the hero). */
export const TOP_ID = 'hero';
/** Id of the main landmark, targeted by the skip link. */
export const MAIN_ID = 'story';

/** `#perak` → `perak`; empty or undecodable hashes → ''. */
export function idFromHash(hash: string): string {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  try {
    return decodeURIComponent(raw);
  } catch {
    return '';
  }
}

export function hrefFor(id: string): string {
  return `#${id}`;
}

/**
 * Moves keyboard and screen-reader focus to an in-page target (which carries
 * tabIndex={-1}) without scrolling: the native fragment navigation owns the scroll,
 * so the reduced-motion preference and `scroll-padding` keep applying.
 */
export function focusTarget(id: string): void {
  const target = document.getElementById(id);
  target?.focus({ preventScroll: true });
}

/**
 * Makes the in-page navigation that is about to happen instant (Phase 8B.1). Called from a
 * fragment link's click handler, before the browser follows the link: the link, its hash,
 * history entry and focus handling are unchanged; only the scroll skips the smooth
 * behaviour for this one navigation. Used by "Return to the Beginning", where a smooth
 * scroll would rush back through every chapter. The page's own behaviour is restored once
 * the hash has changed (or shortly after, if the hash was already the target's).
 */
export function navigateInstantly(): void {
  const root = document.documentElement;
  root.style.scrollBehavior = 'auto';
  let restored = false;
  const restore = () => {
    if (restored) return;
    restored = true;
    window.removeEventListener('hashchange', restore);
    root.style.removeProperty('scroll-behavior');
  };
  window.addEventListener('hashchange', restore);
  window.setTimeout(restore, 250);
}
