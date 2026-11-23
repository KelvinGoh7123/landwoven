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
import { cameraPoses, PORTRAIT_COMPOSITION } from '../content/cameraPath.ts';
import { milestoneElements, parseMilestoneKey } from './cameraJourney.ts';
import { viewportComposition } from './cameraPath.ts';
import {
  buildCameraTimeline,
  cameraProgressAt,
  type TimelineKnot,
  type TimelineSection,
} from './cameraTimeline.ts';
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

/** The scroll padding under the fixed header, where a chapter link lands a chapter. */
const scrollPadding = () =>
  parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;

/**
 * A chapter (a `.chapter-section`) arrives when its top meets the scroll padding under
 * the header, where a chapter link lands it: the reading line at that moment. NaN for
 * the other sections.
 */
function measureArrivals(boxes: readonly SectionBox[], padding: number): number[] {
  return boxes.map(({ id, top }) =>
    document.getElementById(id)?.classList.contains('chapter-section')
      ? top - padding + window.innerHeight / 2
      : Number.NaN,
  );
}

/**
 * The portrait camera timeline for the measured sections (cameraTimeline.ts). A chapter
 * arrives as above and holds at least until the end of its discoveries (`.features`)
 * reaches the reading line. Opening a discovery resizes the section, which re-measures
 * this through the trigger's refresh.
 */
function measureTimeline(
  boxes: readonly SectionBox[],
  arrivals: readonly number[],
): TimelineKnot[] {
  const factor = viewportComposition();
  // Phase 7B: a camera passage, while it has height (data-camera-travel).
  const passages = boxes.map(({ id }) => {
    const rect = document
      .getElementById(id)
      ?.querySelector('.chapter-passage')
      ?.getBoundingClientRect();
    return rect && rect.height > 0 ? { top: rect.top + window.scrollY, height: rect.height } : null;
  });
  if (factor === 0 && !passages.some(Boolean)) return [];
  const sections: TimelineSection[] = boxes.map(({ id, top, height }, index) => {
    const passage = passages[index];
    const withPassage = passage ? { passage } : {};
    // Below 64rem the Stage is hidden behind the opening, so the flight to the first
    // chapter can begin with the page itself.
    if (index === 0) return { top, height, arrival: window.innerHeight / 2 };
    const arrival = arrivals[index] ?? Number.NaN;
    if (Number.isNaN(arrival)) return { top, height, ...withPassage };
    const features = document
      .getElementById(id)
      ?.querySelector('.features')
      ?.getBoundingClientRect();
    return {
      top,
      height,
      arrival,
      ...withPassage,
      ...(features ? { holdThrough: features.bottom + window.scrollY } : {}),
    };
  });
  return buildCameraTimeline(sections, factor, PORTRAIT_COMPOSITION.holdUntil);
}

/** The story elements camera stations are held at (Phase 7A); none in today's journey. */
const MILESTONE_IDS = milestoneElements(cameraPoses);
const NO_MILESTONES: Readonly<Record<string, number>> = Object.freeze({});

/**
 * Camera progress at which the reading line reaches the top of each milestone element
 * (Phase 7A, engine/cameraJourney.ts), or a point part-way down it (`id@offset`, a
 * fraction of its height; Phase 7B): the document position, mapped through section
 * progress and the camera timeline exactly as the reading line is, so a station is held
 * when its text arrives at every screen size. Missing elements are left out (their
 * stations use their fallback).
 */
export function measureMilestones(
  ids: readonly string[],
  boxes: readonly SectionBox[],
  timeline: readonly TimelineKnot[],
): Readonly<Record<string, number>> {
  if (ids.length === 0) return NO_MILESTONES;
  const found: Record<string, number> = {};
  for (const key of ids) {
    const { element, offset } = parseMilestoneKey(key);
    const el = document.getElementById(element);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    const line = rect.top + (offset ? offset * rect.height : 0) + window.scrollY;
    found[key] = cameraProgressAt(line, sectionProgress(line, boxes).progress, timeline);
  }
  return found;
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
    let timeline: TimelineKnot[] = [];

    const measure = () => {
      boxes = ids.flatMap((id) => {
        const el = document.getElementById(id);
        if (!el) return [];
        const rect = el.getBoundingClientRect();
        return [{ id, top: rect.top + window.scrollY, height: rect.height }];
      });
      const arrivals = measureArrivals(boxes, scrollPadding());
      timeline = measureTimeline(boxes, arrivals);
      // The scene handovers are timed from these (Phase 6H); nothing without layout.
      scrollStore.setLayout(
        boxes.some((box) => box.height > 0)
          ? {
              tops: boxes.map((box) => box.top),
              arrivals,
              viewport: window.innerHeight,
              milestones: measureMilestones(MILESTONE_IDS, boxes, timeline),
            }
          : null,
      );
    };

    const update = () => {
      // No layout (e.g. jsdom, or display: none): publish nothing rather than nonsense.
      if (!boxes.some((box) => box.height > 0)) return;
      const line = window.scrollY + window.innerHeight / 2;
      const { progress, sectionId } = sectionProgress(line, boxes);
      scrollStore.publish(progress, sectionId, cameraProgressAt(line, progress, timeline), line);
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

    // The portrait camera timeline follows the aspect while a window is being resized
    // (ScrollTrigger's own refresh waits until resizing settles), so the camera re-blends
    // smoothly instead of catching up in one step. It only runs when the portrait factor
    // actually changes, so a phone's toolbar showing or hiding does nothing here.
    let factor = viewportComposition();
    let resizeFrame = 0;
    const onResize = () => {
      if (resizeFrame) return;
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        const next = viewportComposition();
        if (cancelled || next === factor) return;
        factor = next;
        measure();
        update();
      });
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelled = true;
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(resizeFrame);
      observer?.disconnect();
      cancelAnimationFrame(frame);
      ctx.revert(); // Kills the trigger; safe under StrictMode's double effects.
    };
  }, [key]);
}
