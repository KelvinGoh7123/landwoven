/**
 * scrollStore (PROJECT_PLAN.md §1.2): the single place scroll-derived state lives.
 * Written only by useScrollTracking (GSAP ScrollTrigger); read by:
 *  - the camera rig, imperatively via subscribeProgress (no React renders per scroll),
 *  - useActiveChapter, via subscribeSection (fires only when the section changes).
 *
 * `progress` is "section space": 0 at the top of the first story section, k + f when the
 * viewport centre is the fraction f through section k, up to the section count.
 *
 * `cameraProgress` is the same scale as seen by the camera (engine/cameraTimeline.ts): on
 * portrait screens it reaches each chapter's pose as the chapter opens and holds it while
 * reading; elsewhere it equals `progress`. Reduced motion uses `progress` (the camera
 * changes with the section).
 *
 * `line` is the reading line itself (the document position of the middle of the
 * viewport), and `layout` the measured section tops and chapter arrivals, so the 3D
 * stage can time each chapter-to-chapter handover in screens from the palette change
 * (Phase 6H; engine/cameraPath.ts, `sceneVisibility`).
 */
type Listener = () => void;

/** The measured layout the scene handovers are timed against (document px). */
export interface ScrollLayout {
  /** Each story section's top: where the middle of the screen crosses into it. */
  tops: readonly number[];
  /** Each chapter's arrival reading line (its top under the header); NaN for the rest. */
  arrivals: readonly number[];
  /** The viewport height the layout was measured at. */
  viewport: number;
  /**
   * Phase 7A: camera progress at which the reading line reaches each camera-milestone
   * element (engine/cameraJourney.ts). Empty while no camera station refers to one.
   */
  milestones?: Readonly<Record<string, number>>;
}

const sameMilestones = (a: ScrollLayout['milestones'], b: ScrollLayout['milestones']) => {
  const keysA = Object.keys(a ?? {});
  return (
    keysA.length === Object.keys(b ?? {}).length &&
    keysA.every((key) => Object.is(a?.[key], b?.[key]))
  );
};

let progress = 0;
let cameraProgress = 0;
let line = Number.NaN;
let layout: ScrollLayout | null = null;
let sectionId: string | null = null;
const progressListeners = new Set<Listener>();
const sectionListeners = new Set<Listener>();

export const scrollStore = {
  getProgress: () => progress,
  getCameraProgress: () => cameraProgress,
  getLine: () => line,
  getLayout: () => layout,
  getSectionId: () => sectionId,

  subscribeProgress(listener: Listener): () => void {
    progressListeners.add(listener);
    return () => progressListeners.delete(listener);
  },

  subscribeSection(listener: Listener): () => void {
    sectionListeners.add(listener);
    return () => sectionListeners.delete(listener);
  },

  /** Called by the scroll tracker only. */
  publish(
    nextProgress: number,
    nextSectionId: string | null,
    nextCamera = nextProgress,
    nextLine = Number.NaN,
  ): void {
    if (nextProgress !== progress || nextCamera !== cameraProgress || !Object.is(nextLine, line)) {
      progress = nextProgress;
      cameraProgress = nextCamera;
      line = nextLine;
      for (const listener of progressListeners) listener();
    }
    if (nextSectionId !== sectionId) {
      sectionId = nextSectionId;
      for (const listener of sectionListeners) listener();
    }
  },

  /**
   * Called by the scroll tracker after each measurement. Progress listeners hear of a
   * layout that really changed (a section above or below resized), since the handovers
   * move with it even when the scroll position does not.
   */
  setLayout(next: ScrollLayout | null): void {
    const same =
      next !== null &&
      layout !== null &&
      next.viewport === layout.viewport &&
      next.tops.length === layout.tops.length &&
      next.tops.every((top, index) => top === layout?.tops[index]) &&
      next.arrivals.every((arrival, index) => Object.is(arrival, layout?.arrivals[index])) &&
      sameMilestones(next.milestones, layout.milestones);
    if (same || (next === null && layout === null)) return;
    layout = next;
    for (const listener of progressListeners) listener();
  },
};
