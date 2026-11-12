/**
 * Active chapter tracking.
 *
 * Sources:
 *  1. The URL hash on load and on every `hashchange` (link clicks, back/forward), which
 *     makes the target chapter active immediately, before any smooth scroll finishes.
 *  2. scrollStore (written by GSAP ScrollTrigger in useScrollTracking): the section under
 *     the vertical centre of the viewport. It emits only when the section changes, so
 *     there's no React work per scroll event, and the camera and indicator share one
 *     source of truth.
 *
 * This hook only *reads* position; it never writes the URL or history, so it can't
 * create navigation loops or extra history entries.
 */
import { useEffect, useState } from 'react';
import { scrollStore } from '../engine/scrollStore.ts';
import { idFromHash } from '../lib/hashNavigation.ts';

function fromHash<Id extends string>(ids: readonly Id[]): Id | null {
  if (typeof window === 'undefined') return null;
  const id = idFromHash(window.location.hash);
  return (ids as readonly string[]).includes(id) ? (id as Id) : null;
}

export function useActiveChapter<Id extends string>(ids: readonly Id[]): Id | null {
  const [active, setActive] = useState<Id | null>(() => fromHash(ids));

  // Keep `ids` stable for effect dependencies even if the caller passes a new array.
  const key = ids.join('|');

  useEffect(() => {
    const chapterIds = key.split('|') as Id[];
    const onHashChange = () => setActive(fromHash(chapterIds));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [key]);

  useEffect(() => {
    const chapterIds = key.split('|');
    return scrollStore.subscribeSection(() => {
      const section = scrollStore.getSectionId();
      // Exactly one (or no) chapter is active: hero and epilogue clear it.
      setActive(section !== null && chapterIds.includes(section) ? (section as Id) : null);
    });
  }, [key]);

  return active;
}

/**
 * Scrolls an initial URL hash target into view once the React tree exists. The browser's
 * own fragment scroll can run before the client-rendered section is in the DOM.
 * Focus is deliberately not moved on load.
 */
export function useInitialHashScroll(): void {
  useEffect(() => {
    const id = idFromHash(window.location.hash);
    const target = id ? document.getElementById(id) : null;
    target?.scrollIntoView?.({ behavior: 'instant', block: 'start' });
    return realignAfterWebFonts(target ? id : null);
  }, []);
}

/**
 * Keeps a fragment target where it was sent while the web fonts are still loading. The
 * swap changes text heights above the target (a line more or fewer here and there), and
 * the browser does not compensate, so a chapter opened by link or URL could end up tens
 * of pixels off. Once all fonts have settled, the target that is still current is
 * aligned once more:
 * - the URL hash on load (instantly, as on load), or a fragment link followed before the
 *   fonts settled (with the page's scroll behaviour, so reduced motion jumps; a smooth
 *   scroll still under way just ends at the corrected place);
 * - never after the reader scrolls, presses a key, touches or clicks elsewhere, and never
 *   for Back/Forward (a hash change no link click started), whose restored position is
 *   the browser's;
 * - nothing at all once the fonts have settled (the usual case on a warm load).
 * Driven by the font set's own loading events, so no timers; it never touches history.
 */
function realignAfterWebFonts(initialId: string | null): (() => void) | undefined {
  const fonts = typeof document === 'undefined' ? undefined : document.fonts;
  if (!fonts?.addEventListener || fonts.status === 'loaded') return undefined;

  let pending: { id: string; behavior: ScrollBehavior } | null = initialId
    ? { id: initialId, behavior: 'instant' }
    : null;
  let linkedId: string | null = null;

  const cancel = () => {
    pending = null;
  };
  const onClick = (event: MouseEvent) => {
    const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
    linkedId = link ? idFromHash(link.getAttribute('href') ?? '') : null;
  };
  const onHashChange = () => {
    const id = idFromHash(window.location.hash);
    pending = id !== '' && id === linkedId ? { id, behavior: 'auto' } : null;
    linkedId = null;
  };
  const onSettled = () => {
    if (fonts.status !== 'loaded') return;
    stop();
    if (!pending || idFromHash(window.location.hash) !== pending.id) return;
    document.getElementById(pending.id)?.scrollIntoView({
      behavior: pending.behavior,
      block: 'start',
    });
  };

  const input = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
  const options = { capture: true, passive: true } as const;
  for (const type of input) window.addEventListener(type, cancel, options);
  window.addEventListener('click', onClick, options);
  window.addEventListener('hashchange', onHashChange);
  fonts.addEventListener('loadingdone', onSettled);
  fonts.addEventListener('loadingerror', onSettled);

  function stop() {
    for (const type of input) window.removeEventListener(type, cancel, options);
    window.removeEventListener('click', onClick, options);
    window.removeEventListener('hashchange', onHashChange);
    fonts?.removeEventListener('loadingdone', onSettled);
    fonts?.removeEventListener('loadingerror', onSettled);
  }
  return stop;
}

/**
 * Whether the opening (the hero) is the current section, from the same two sources as
 * the active chapter: the URL hash (immediately) and scrollStore (the section under the
 * viewport centre). A page opened without a section hash starts at the opening.
 */
export function useOpeningActive(openingId: string, sectionIds: readonly string[]): boolean {
  const key = sectionIds.join('|');
  const [active, setActive] = useState(() => {
    if (typeof window === 'undefined') return true;
    const id = idFromHash(window.location.hash);
    return id === openingId || !sectionIds.includes(id);
  });

  useEffect(() => {
    const ids = key.split('|');
    const onHashChange = () => {
      const id = idFromHash(window.location.hash);
      // No hash is the top of the page (as on load). Other targets (e.g. the skip link's
      // #story) leave it to scrollStore.
      if (id === '' || ids.includes(id)) setActive(id === '' || id === openingId);
    };
    window.addEventListener('hashchange', onHashChange);
    const unsubscribe = scrollStore.subscribeSection(() => {
      const section = scrollStore.getSectionId();
      if (section !== null) setActive(section === openingId);
    });
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      unsubscribe();
    };
  }, [key, openingId]);

  return active;
}
