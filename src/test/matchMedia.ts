/**
 * Controllable `window.matchMedia` for jsdom (which does not implement it).
 * Only `(prefers-reduced-motion: reduce)` is meaningful to the app; every other query
 * reports false.
 */
const REDUCE = '(prefers-reduced-motion: reduce)';

let prefersReduced = false;
const listeners = new Set<(event: MediaQueryListEvent) => void>();

export function installMatchMedia(): void {
  prefersReduced = false;
  listeners.clear();
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string): MediaQueryList => {
      const isReduce = query === REDUCE;
      return {
        get matches() {
          return isReduce && prefersReduced;
        },
        media: query,
        onchange: null,
        addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
          if (isReduce) listeners.add(listener);
        },
        removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
          listeners.delete(listener);
        },
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      } as MediaQueryList;
    },
  });
}

/** Simulates the OS reduced-motion setting changing (or being set before render). */
export function setSystemReducedMotion(reduced: boolean): void {
  prefersReduced = reduced;
  for (const listener of listeners) {
    listener({ matches: reduced, media: REDUCE } as MediaQueryListEvent);
  }
}
