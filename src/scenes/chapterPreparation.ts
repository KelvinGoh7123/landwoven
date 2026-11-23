/**
 * Chapter preparation (Phase 7A): compiles a chapter's shader programs before its first
 * visible frame.
 *
 * Measured cause (LANDWOVEN-Review/Immersive-Journey-Foundation): on a cold browser each
 * chapter's first visible frame took 117–283 ms, almost all of it the main thread waiting
 * in three.js's link-status check for the GPU process to compile and link the chapter's new
 * programs. The chapter chunks had long arrived (about 0.5 s after load, during the hero)
 * and their geometry was built; buffer uploads cost about 0.2 ms. So the arrival frame
 * paid for program compilation alone.
 *
 * The scheduler asks three.js to compile one not-yet-drawn chapter at a time
 * (`WebGLRenderer.compileAsync`, which uses KHR_parallel_shader_compile where available, so
 * the GPU process compiles while the page stays responsive). It never renders a frame,
 * never makes anything visible and creates only the programs the chapter would create on
 * arrival anyway, so it adds no GPU memory that would not be used and keeps idle rendering
 * at zero. It only starts work:
 * - in an idle period (requestIdleCallback; a short timer where that is missing),
 * - once the hero's opening has finished or the reader has started scrolling, so it never
 *   competes with the opening sequence, and
 * - while no world is part-way through a handover (`isBusy`), so it never lands in a visible
 *   chapter transition.
 * A chapter the reader reaches first is simply compiled on arrival, as before: preparation
 * can only remove a stall, never add a wait. It is off on the low tier (QualitySettings).
 */
import type { Object3D } from 'three';

/** Preparation order: the shared arcade and backdrop, then the chapters in journey order. */
export const PREPARE_ORDER = ['shared', 'penang', 'perak', 'kuala-lumpur'] as const;
export type PrepareId = (typeof PREPARE_ORDER)[number];

/** `userData` key marking the root object of something to prepare. */
export const PREPARE_KEY = 'landwovenPrepare';

export interface PreparationTarget {
  id: PrepareId;
  object: Object3D;
}

export interface PreparationDeps {
  /** The tagged roots currently in the scene (a chapter appears once its chunk mounts). */
  targets: () => readonly PreparationTarget[];
  /** True while preparation must wait (the opening playing, a handover in progress). */
  isBusy: () => boolean;
  /** Compiles everything under the object; resolves when its programs are ready. */
  compile: (object: Object3D) => Promise<unknown>;
  /** Runs the callback in a later idle period; returns a cancel function. */
  schedule: (callback: () => void) => () => void;
}

/** Finds the tagged roots under `root`, in PREPARE_ORDER. */
export function findTargets(root: Object3D): PreparationTarget[] {
  const found: PreparationTarget[] = [];
  root.traverse((object) => {
    const id = object.userData[PREPARE_KEY] as PrepareId | undefined;
    if (id && PREPARE_ORDER.includes(id)) found.push({ id, object });
  });
  return found.sort((a, b) => PREPARE_ORDER.indexOf(a.id) - PREPARE_ORDER.indexOf(b.id));
}

/** Whether an object or any of its ancestors is hidden (it has not been drawn yet). */
function hidden(object: Object3D): boolean {
  for (let o: Object3D | null = object; o; o = o.parent) if (!o.visible) return true;
  return false;
}

/**
 * Starts preparing; returns a stop function. Each step prepares at most one target, so
 * the work is spread over separate idle periods.
 */
export function startPreparation(deps: PreparationDeps): () => void {
  const done = new Set<PrepareId>();
  let stopped = false;
  let cancel = () => {};
  const next = () => {
    if (!stopped) cancel = deps.schedule(step);
  };
  const step = () => {
    if (stopped) return;
    if (deps.isBusy()) {
      next();
      return;
    }
    // Something already on screen has been drawn, so compiling it would gain nothing.
    for (const target of deps.targets()) if (!hidden(target.object)) done.add(target.id);
    if (PREPARE_ORDER.every((id) => done.has(id))) return;
    const target = deps.targets().find(({ id }) => !done.has(id));
    // Not mounted yet (its chunk is still on the way): look again later.
    if (!target) {
      next();
      return;
    }
    done.add(target.id);
    deps.compile(target.object).then(next, next);
  };
  next();
  return () => {
    stopped = true;
    cancel();
  };
}

/** Idle scheduling in the browser: requestIdleCallback, or a short timer without it. */
export function idleSchedule(callback: () => void): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const handle = window.requestIdleCallback(callback);
    return () => window.cancelIdleCallback(handle);
  }
  const handle = window.setTimeout(callback, 200);
  return () => window.clearTimeout(handle);
}
