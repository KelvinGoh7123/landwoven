/**
 * Scroll tracking (Phase 2): GSAP ScrollTrigger is the authoritative source of scroll
 * progress. One trigger spans the whole document and only *reads* native scrolling:
 * no pinning, snapping, scrubbed tweens or extra scroll length.
 *
 * The reference point is the vertical centre of the viewport, the same line the
 * chapter indicator has always used. Section offsets are re-measured on every
 * ScrollTrigger refresh (resize, orientation change, after web fonts load, and when a
 * section's own height changes, e.g. a heritage panel opening), so progress is a pure
 * function of the scroll position and the current layout.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect } from 'react';
import { scrollStore } from './scrollStore.ts';

let registered = false;
/** Registers the plugin on first use (in an effect), never at import time. */
function ensureScrollTrigger() {
  if (registered) return;
  registered = true;
  gsap.registerPlugin(ScrollTrigger);
  // Mobile browsers resize the viewport as the address bar shows and hides; don't
  // re-measure (and jolt the camera) for that.
  ScrollTrigger.config({ ignoreMobileResize: true });
}

interface SectionBox {
  id: string;
  top: number;
  height: number;
}

/** Maps a document-space reference line onto section space. Exported for unit tests. */
export function sectionProgress(
  line: number,
  sections: readonly SectionBox[],
): { progress: number; sectionId: string | null } {
  const first = sections[0];
  const last = sections.at(-1);
  if (!first || !last) return { progress: 0, sectionId: null };
  if (line < first.top) return { progress: 0, sectionId: first.id };
  for (const [index, section] of sections.entries()) {
    if (line < section.top + section.height) {
      const fraction = section.height > 0 ? (line - section.top) / section.height : 0;
      return { progress: index + Math.max(0, fraction), sectionId: section.id };
    }
  }
  // Below the last section (the footer): hold at the end of the journey.
  return { progress: sections.length, sectionId: last.id };
}

export function useScrollTracking(sectionIds: readonly string[]): void {
  const key = sectionIds.join('|');

  useEffect(() => {
    ensureScrollTrigger();
    const ids = key.split('|');
    let boxes: SectionBox[] = [];

    const measure = () => {
      boxes = ids.flatMap((id) => {
        const el = document.getElementById(id);
        if (!el) return [];
        const rect = el.getBoundingClientRect();
        return [{ id, top: rect.top + window.scrollY, height: rect.height }];
      });
    };

    const update = () => {
      // No layout (e.g. jsdom, or display: none): publish nothing rather than nonsense.
      if (!boxes.some((box) => box.height > 0)) return;
      const line = window.scrollY + window.innerHeight / 2;
      const { progress, sectionId } = sectionProgress(line, boxes);
      scrollStore.publish(progress, sectionId);
    };

    let trigger: ScrollTrigger | undefined;
    const ctx = gsap.context(() => {
      trigger = ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: update,
        onRefresh: () => {
          measure();
          update();
        },
      });
    });

    measure();
    update();
    /*
     * Re-measure this one trigger, never through the global ScrollTrigger.refresh(): that
     * scrolls the page to 0 and back to the position it recorded, which halts a native
     * smooth scroll in flight (a chapter link followed while web fonts were still
     * arriving stopped part-way, Phase 6). The instance refresh only re-reads layout (it
     * only restores scroll for pins, and there are none) and still calls onRefresh.
     */
    const remeasure = () => trigger?.refresh();
    // Web fonts change section heights after first layout.
    let cancelled = false;
    void document.fonts?.ready.then(() => {
      if (!cancelled) remeasure();
    });

    // In-page reflow (content opening or closing inside a section) changes section
    // heights without a window resize. Re-measure through the trigger's own refresh,
    // at most once per frame, and only when a height really differs from the last
    // measurement: the observer's first report and unchanged sizes cost nothing, and a
    // refresh only reads layout, so it cannot trigger itself.
    let frame = 0;
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver((entries) => {
            const changed = entries.some((entry) => {
              const box = boxes.find(({ id }) => id === entry.target.id);
              const height = entry.target.getBoundingClientRect().height;
              return !box || Math.abs(box.height - height) > 0.5;
            });
            if (!changed || frame) return;
            frame = requestAnimationFrame(() => {
              frame = 0;
              if (!cancelled) remeasure();
            });
          });
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer?.observe(el);
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
      cancelAnimationFrame(frame);
      ctx.revert(); // Kills the trigger; safe under StrictMode's double effects.
    };
  }, [key]);
}
