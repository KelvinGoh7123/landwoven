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
   * while it has height. Its start and end anchor the chapter's camera to its story
   * (Phase 8C.2.4A.3), on every screen:
   *
   * - the chapter's pose (its arrival, k + 0.5) is reached where the passage begins
   *   (portrait screens hold it from the chapter's arrival until then);
   * - the passage spans a fixed share of the chapter's camera progress, to k + 0.5 +
   *   PASSAGE_SHARE at its end, so the stations inside it keep their place and spacing;
   * - on blended and portrait screens, the flight to the next chapter is centred no
   *   earlier than the end of the chapter's discoveries (`holdThrough`).
   *
   * Editorial content around the passage (an opening photograph moved, documentary
   * photographs, opened discoveries, larger text) therefore cannot move the arrival past
   * the passage's stations or squeeze them together. Until then the desktop arrival was
   * held at the chapter's middle (`top + (height - passage) / 2`) and the rest of the
   * chapter mapped evenly: added content silently re-ordered or dropped stations
   * (journeyKeyframes, MIN_GAP), Perak's since its documentary photograph (Phase 8C.2.3).
   */
  passage?: { top: number; height: number };
}

/** [reading line (document px), camera progress]. */
export type TimelineKnot = readonly [line: number, progress: number];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * The share of a chapter's camera progress its passage spans (Phase 8C.2.4A.3): from the
 * arrival (k + 0.5) at the passage's start to k + 0.5 + PASSAGE_SHARE at its end. 0.15
 * keeps the stations where the approved desktop journeys measured them (Penang's kerb at
 * about k + 0.6, Perak's stop at k + 0.61, Kuala Lumpur's kerb at k + 0.6) while every
 * station stays well over MIN_GAP (cameraJourney.ts) from its neighbours.
 */
export const PASSAGE_SHARE = 0.15;

const passageOf = (section: TimelineSection) =>
  section.passage && section.passage.height > 0 ? section.passage : null;

/**
 * Where a section's pose is held on desktop: where its camera passage begins, or its
 * middle when it has none.
 */
const desktopHold = (section: TimelineSection) =>
  passageOf(section)?.top ?? section.top + section.height / 2;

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
    const passage = passageOf(section);
    if (!passage || index === 0 || index === sections.length - 1) return;
    const previous = knots.at(-1);
    if (!previous || previous[0] < section.top) knots.push([section.top, index]);
    knots.push([passage.top, index + 0.5]);
    knots.push([passage.top + passage.height, index + 0.5 + PASSAGE_SHARE]);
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

  interface Hold {
    start: number;
    end: number;
    /** The passage's end (k + 0.5 + PASSAGE_SHARE). */
    passageEnd?: number;
    /** Where the flight to the next section is centred from, if not `end`. */
    depart?: number;
  }
  const holds = sections.map((section, index): Hold => {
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
      // Hold until the passage begins; the stations after it take over (Phase 7B). The
      // passage keeps its share of progress, and the flight out is centred no earlier than
      // the end of the discoveries (Phase 8C.2.4A.3).
      const bottom = section.top + section.height;
      const until = Math.min(bottom, Math.max(arrival, passage.top));
      const depart = Math.min(bottom, Math.max(until, section.holdThrough ?? until));
      return {
        start: lerp(mid, arrival, f),
        end: lerp(mid, until, f),
        passageEnd: passage.top + passage.height,
        depart: lerp(mid, depart, f),
      };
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
    const hold = holds[index] as Hold;
    if (index > 0) {
      const previous = holds[index - 1] as Hold;
      knots.push([
        lerp(section.top, ((previous.depart ?? previous.end) + hold.start) / 2, f),
        index,
      ]);
    }
    knots.push([hold.start, index + 0.5]);
    if (hold.end > hold.start) knots.push([hold.end, index + 0.5]);
    if (hold.passageEnd !== undefined) knots.push([hold.passageEnd, index + 0.5 + PASSAGE_SHARE]);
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
