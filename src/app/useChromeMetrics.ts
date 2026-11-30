import { useLayoutEffect } from 'react';

/** The header's row (wordmark, chapter list, Motion toggle), without its hairline. */
export const HEADER_ROW_SELECTOR = '.site-header__inner';
/** The bottom navigation's row: the three-chapter bar, or the compact chapter control. */
export const BOTTOM_ROW_SELECTORS = ['.chapter-rail__list', '.chapter-index__bar'] as const;

/**
 * Navigation dimensions (Phase 8C.5B). The header and the bottom navigation are sized by
 * their content (44px targets, wrapping text), so their heights are measured rather than
 * assumed: `--header-h` and `--rail-bar-h` on <html> are the rendered heights of their
 * rows, which the scroll padding, the body's bottom padding and the composed openings
 * use (layout.css). Before this runs, and without ResizeObserver, layout.css's own
 * estimates apply (the same values at ordinary text sizes).
 *
 * Measured once before paint (a layout effect, before the initial hash scroll), then
 * again only when one of the rows changes size (text size, width, orientation, mode,
 * fonts): a ResizeObserver, no scroll or resize listener. A row that is not rendered
 * (the bar on desktop) leaves its value as it was.
 */
export function useChromeMetrics(): void {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const rows = () => ({
      header: document.querySelector<HTMLElement>(HEADER_ROW_SELECTOR),
      bottom: BOTTOM_ROW_SELECTORS.map((s) => document.querySelector<HTMLElement>(s)),
    });

    const write = (name: string, element: HTMLElement | null | undefined) => {
      const height = element?.getBoundingClientRect().height ?? 0;
      if (height <= 0) return;
      const value = `${Math.round(height * 100) / 100}px`;
      if (root.style.getPropertyValue(name) !== value) root.style.setProperty(name, value);
    };

    const measure = () => {
      const { header, bottom } = rows();
      write('--header-h', header);
      write(
        '--rail-bar-h',
        bottom.find((el) => el && el.getBoundingClientRect().height > 0),
      );
    };

    measure();
    if (typeof ResizeObserver !== 'function') {
      return () => {
        root.style.removeProperty('--header-h');
        root.style.removeProperty('--rail-bar-h');
      };
    }
    const observer = new ResizeObserver(measure);
    const { header, bottom } = rows();
    for (const el of [header, ...bottom]) if (el) observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--header-h');
      root.style.removeProperty('--rail-bar-h');
    };
  }, []);
}
