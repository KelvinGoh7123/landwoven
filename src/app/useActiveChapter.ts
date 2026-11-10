/**
 * Active chapter tracking for the layout shell (Phase 1).
 *
 * Sources, in order of authority:
 *  1. The URL hash on load and on every `hashchange` (link clicks, back/forward).
 *  2. Native scrolling: the chapter section crossing the vertical centre of the viewport
 *     (IntersectionObserver), so the indicator stays truthful when the reader scrolls.
 *
 * This hook only *reads* position; it never writes the URL or history, so it cannot
 * create navigation loops or extra history entries. In Phase 2, GSAP ScrollTrigger
 * becomes the single source of scroll progress (scrollStore) and replaces source 2.
 */
import { useEffect, useState } from 'react';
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
    if (typeof IntersectionObserver === 'undefined') return; // Hash tracking still works.
    const chapterIds = key.split('|') as Id[];
    const intersecting = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) intersecting.add(entry.target.id);
          else intersecting.delete(entry.target.id);
        }
        // Exactly one (or no) chapter is active: the first in document order.
        setActive(chapterIds.find((id) => intersecting.has(id)) ?? null);
      },
      // A zero-height line across the middle of the viewport.
      { rootMargin: '-50% 0px -50% 0px', threshold: 0 },
    );
    for (const id of chapterIds) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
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
    if (!id) return;
    const target = document.getElementById(id);
    target?.scrollIntoView?.({ behavior: 'instant', block: 'start' });
  }, []);
}
