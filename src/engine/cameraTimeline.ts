/**
 * Portrait camera timeline (Phase 6F): where along the page the camera reaches and holds
 * each chapter's pose.
 *
 * Section progress (useScrollTracking.ts) holds pose k when the middle of the viewport is
 * at the middle of section k. On a phone that is one and a half to two and a half screens
 * below the chapter title, so a chapter opened mid-flight and its view was only composed
 * under the text. On portrait screens the camera instead reaches each chapter's pose as
 * the chapter's opening fills the screen (its arrival, where a chapter link lands), holds
 * it through the introduction, the discoveries and the early beats, and flies on in the
 * rest of the chapter.
 *
 * It is a pure, piecewise-linear map from the reading line (the document position of the
 * middle of the viewport) to camera progress, so the camera stays a continuous function
 * of the scroll position: nothing is pinned, timed or added to the page. Knots, in order:
 *
 * - the first section (the hero) starts at 0 at its top and holds its pose at its middle
 *   or, when given (on phones, where the Stage is hidden behind the opening), only until
 *   the page starts, so the flight to the first chapter spans the hero;
 * - each chapter k: a flight midpoint (camera progress k), its arrival (k + 0.5) and the
 *   end of its hold (k + 0.5): half way through the chapter, or once its discoveries
 *   have been read if that is later;
 * - the last section (the epilogue): its flight midpoint and its middle, as today.
 *
 * Every knot is blended from its section-progress position by the portrait factor, so at
 * factor 0 (any screen that is not portrait) the map is exactly section progress, and
 * between portrait and landscape it changes smoothly.
 */
export interface TimelineSection {
  top: number;
  height: number;
  /**
   * For a chapter: the reading line when the chapter has just arrived (its top under the
   * header). For the first section (the hero): the reading line its pose is held until,
   * which starts the flight to the first chapter there. Sections without it keep their
   * middle.
   */
  arrival?: number;
  /**
   * For a chapter: a reading line the hold must last until at least (the end of its
   * discoveries), so a discovery is read against a still establishing view.
   */
  holdThrough?: number;
  /**
   * Phase 7B: a chapter's text-free camera passage (document lines; `.chapter-passage`),
   * while it has height. The chapter's arrival keeps exactly the timing it had without the
   * passage: on desktop the pose is still reached where the middle of the chapter was
   * (`top + (height - passage) / 2`), and everything after maps evenly onto the rest of the
   * chapter, through which the camera travels between its stations. On portrait screens
   * the arrival hold ends where the passage begins, so the camera travels through the
   * passage and the stations after it instead of holding through the discoveries.
   */
  passage?: { top: number; height: number };
}

/** [reading line (document px), camera progress]. */
export type TimelineKnot = readonly [line: number, progress: number];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const passageOf = (section: TimelineSection) =>
  section.passage && section.passage.height > 0 ? section.passage : null;

/** Where a section's pose is held on desktop: its middle, as if it had no passage. */
const desktopHold = (section: TimelineSection) =>
  section.top + (section.height - (passageOf(section)?.height ?? 0)) / 2;

/** Only strictly increasing knots; otherwise none (section progress). */
function ordered(knots: TimelineKnot[]): TimelineKnot[] {
  for (let i = 1; i < knots.length; i += 1) {
    if (!((knots[i] as TimelineKnot)[0] > (knots[i - 1] as TimelineKnot)[0])) return [];
  }
  return knots;
}

/**
 * Desktop (factor 0) with a camera passage: knots only across the chapters that have one,
 * so every other section keeps plain section progress exactly.
 */
function desktopPassageKnots(sections: readonly TimelineSection[]): TimelineKnot[] {
  const knots: TimelineKnot[] = [];
  sections.forEach((section, index) => {
    if (!passageOf(section) || index === 0 || index === sections.length - 1) return;
    const previous = knots.at(-1);
    if (!previous || previous[0] < section.top) knots.push([section.top, index]);
    knots.push([desktopHold(section), index + 0.5]);
    knots.push([section.top + section.height, index + 1]);
  });
  return ordered(knots);
}

/**
 * The timeline's knots, or none when the map is plain section progress (factor 0 without
 * a camera passage, too few sections, or a layout that would not give strictly increasing
 * knots).
 */
export function buildCameraTimeline(
  sections: readonly TimelineSection[],
  factor: number,
  holdUntil: number,
): TimelineKnot[] {
  const f = Math.min(1, Math.max(0, factor));
  if (sections.length < 3 || sections.some((s) => !(s.height > 0))) return [];
  if (f === 0) return sections.some(passageOf) ? desktopPassageKnots(sections) : [];

  const holds = sections.map((section, index) => {
    const mid = desktopHold(section);
    if (index === 0 && section.arrival !== undefined) {
      const held = lerp(mid, Math.min(mid, Math.max(section.top, section.arrival)), f);
      return { start: held, end: held };
    }
    const chapter = index > 0 && index < sections.length - 1 && section.arrival !== undefined;
    if (!chapter) return { start: mid, end: mid };
    const arrival = section.arrival as number;
    const passage = passageOf(section);
    if (passage) {
      // Hold until the passage begins; the stations after it take over (Phase 7B).
      const until = Math.min(section.top + section.height, Math.max(arrival, passage.top));
      return { start: lerp(mid, arrival, f), end: lerp(mid, until, f) };
    }
    const end = Math.min(
      section.top + section.height,
      Math.max(arrival, section.top + section.height * holdUntil, section.holdThrough ?? 0),
    );
    return { start: lerp(mid, arrival, f), end: lerp(mid, end, f) };
  });

  // From the top of the page: the hero's hold may now begin before its middle.
  const knots: TimelineKnot[] = [[(sections[0] as TimelineSection).top, 0]];
  sections.forEach((section, index) => {
    const hold = holds[index] as { start: number; end: number };
    if (index > 0) {
      const previous = holds[index - 1] as { start: number; end: number };
      knots.push([lerp(section.top, (previous.end + hold.start) / 2, f), index]);
    }
    knots.push([hold.start, index + 0.5]);
    if (hold.end > hold.start) knots.push([hold.end, index + 0.5]);
  });

  // A layout that does not give strictly increasing lines falls back to section progress.
  return ordered(knots);
}

/**
 * Camera progress at a reading line: the timeline between its first and last knots,
 * section progress (`sectionProgress`) outside them or when there is no timeline. Both
 * agree at the end knots, so the result is continuous.
 */
export function cameraProgressAt(
  line: number,
  sectionProgress: number,
  knots: readonly TimelineKnot[],
): number {
  const first = knots[0];
  const last = knots.at(-1);
  if (!first || !last || line <= first[0] || line >= last[0]) return sectionProgress;
  // Few knots (at most 3 per section), so a linear scan is cheapest.
  for (let i = 1; i < knots.length; i += 1) {
    const [lineB, progressB] = knots[i] as TimelineKnot;
    if (line <= lineB) {
      const [lineA, progressA] = knots[i - 1] as TimelineKnot;
      return progressA + ((line - lineA) / (lineB - lineA)) * (progressB - progressA);
    }
  }
  return sectionProgress;
}
