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
 */
type Listener = () => void;

let progress = 0;
let cameraProgress = 0;
let sectionId: string | null = null;
const progressListeners = new Set<Listener>();
const sectionListeners = new Set<Listener>();

export const scrollStore = {
  getProgress: () => progress,
  getCameraProgress: () => cameraProgress,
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
  publish(nextProgress: number, nextSectionId: string | null, nextCamera = nextProgress): void {
    if (nextProgress !== progress || nextCamera !== cameraProgress) {
      progress = nextProgress;
      cameraProgress = nextCamera;
      for (const listener of progressListeners) listener();
    }
    if (nextSectionId !== sectionId) {
      sectionId = nextSectionId;
      for (const listener of sectionListeners) listener();
    }
  },
};
