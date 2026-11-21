import { useEffect, useState, type RefObject } from 'react';

/**
 * How far ahead of the viewport an image starts loading: three quarters of a screen.
 * Native lazy loading alone starts much further out (about 1250px in Chromium), which
 * would fetch the first plate while the visitor is still at the hero.
 */
const LOAD_AHEAD = '75% 0px';

/**
 * Whether the element has come within LOAD_AHEAD of the viewport (it stays true once it
 * has). Photographs are only created then, so nothing is requested while the visitor is
 * far away. Without IntersectionObserver it is true straight away.
 */
export function useNearViewport(ref: RefObject<Element | null>) {
  const [near, setNear] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    const element = ref.current;
    if (near || !element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          setNear(true);
        }
      },
      { rootMargin: LOAD_AHEAD },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [near, ref]);

  return near;
}
