import { describe, expect, it } from 'vitest';
import {
  buildCameraTimeline,
  cameraProgressAt,
  PASSAGE_SHARE,
  type TimelineSection,
} from './cameraTimeline.ts';
import { sectionProgress } from './useScrollTracking.ts';

/** A phone-like page: hero, three chapters arriving 357px below their tops, epilogue. */
const VIEWPORT = 844;
const sections: TimelineSection[] = [
  { top: 0, height: 1600, arrival: VIEWPORT / 2 },
  { top: 1600, height: 3100, arrival: 1600 + 357 },
  { top: 4700, height: 3450, arrival: 4700 + 357 },
  { top: 8150, height: 3200, arrival: 8150 + 357 },
  { top: 11350, height: 2600 },
];
const boxes = sections.map((s, i) => ({ id: `s${i}`, top: s.top, height: s.height }));
const raw = (line: number) => sectionProgress(line, boxes).progress;
const camera = (line: number, factor = 1) =>
  cameraProgressAt(line, raw(line), buildCameraTimeline(sections, factor, 0.5));
const end = sections.at(-1)!.top + sections.at(-1)!.height;

describe('portrait camera timeline', () => {
  it('is plain section progress when the screen is not portrait', () => {
    expect(buildCameraTimeline(sections, 0, 0.5)).toEqual([]);
    for (let line = 0; line <= end; line += 97) expect(camera(line, 0)).toBe(raw(line));
  });

  it('reaches each chapter pose as the chapter arrives, and holds it while reading', () => {
    for (const [index, section] of sections.slice(1, 4).entries()) {
      const k = index + 1;
      expect(camera(section.arrival!)).toBeCloseTo(k + 0.5, 9);
      // Held through the introduction, discoveries and early beats (to half the chapter).
      expect(camera(section.top + section.height * 0.3)).toBeCloseTo(k + 0.5, 9);
      expect(camera(section.top + section.height * 0.5)).toBeCloseTo(k + 0.5, 9);
      // Then flies on towards the next chapter.
      expect(camera(section.top + section.height * 0.8)).toBeGreaterThan(k + 0.5);
    }
  });

  it('starts the flight to the first chapter with the page, and keeps the epilogue', () => {
    // At the top of the page the camera holds the hero pose (progress 0.5 or less).
    expect(camera(VIEWPORT / 2)).toBeCloseTo(0.5, 9);
    expect(camera(VIEWPORT / 2 + 200)).toBeGreaterThan(0.5);
    for (const line of [12650, 13000, end + 100]) expect(camera(line)).toBe(raw(line));
  });

  it('keeps the hero hold at its middle when no hold line is given', () => {
    const plain = sections.map((s, i) => (i === 0 ? { top: s.top, height: s.height } : s));
    const knots = buildCameraTimeline(plain, 1, 0.5);
    expect(cameraProgressAt(800, raw(800), knots)).toBeCloseTo(0.5, 9);
  });

  it('is continuous and never runs backwards along the page', () => {
    let previous = camera(0);
    for (let line = 1; line <= end + 50; line += 1) {
      const next = camera(line);
      expect(next).toBeGreaterThanOrEqual(previous - 1e-9);
      expect(next - previous).toBeLessThan(0.01); // No jump between neighbouring pixels.
      previous = next;
    }
  });

  it('blends smoothly between portrait and landscape', () => {
    const line = sections[2]!.arrival!;
    const values = [0, 0.25, 0.5, 0.75, 1].map((factor) => camera(line, factor));
    for (let i = 1; i < values.length; i += 1) {
      expect(values[i]).toBeGreaterThanOrEqual(values[i - 1]!);
    }
    expect(values[0]).toBe(raw(line));
    expect(values[4]).toBeCloseTo(2.5, 9);
  });

  it('gives chapter-to-chapter flights of about two phone screens or more', () => {
    const flight = (k: number) => {
      let start = 0;
      let finish = 0;
      for (let line = 0; line <= end; line += 1) {
        const value = camera(line);
        if (!start && line > VIEWPORT / 2 && value > k + 0.5 + 1e-6) start = line;
        if (!finish && value >= k + 1.5 - 1e-6) finish = line;
      }
      return finish - start;
    };
    for (const k of [1, 2]) expect(flight(k)).toBeGreaterThan(2 * VIEWPORT);
    // The flight into the first chapter spans the (short, in this fixture) hero.
    expect(flight(0)).toBeGreaterThan(1.5 * VIEWPORT);
  });

  it("holds until a chapter's discoveries have been read, if that is later", () => {
    const withFeatures = sections.map((s, i) =>
      i === 1 ? { ...s, holdThrough: s.top + s.height * 0.7 } : s,
    );
    const knots = buildCameraTimeline(withFeatures, 1, 0.5);
    const at = (line: number) => cameraProgressAt(line, raw(line), knots);
    expect(at(1600 + 3100 * 0.69)).toBeCloseTo(1.5, 9);
    expect(at(1600 + 3100 * 0.75)).toBeGreaterThan(1.5);
    // Never beyond the chapter's end.
    const overlong = sections.map((s, i) => (i === 1 ? { ...s, holdThrough: 99999 } : s));
    expect(buildCameraTimeline(overlong, 1, 0.5).length).toBeGreaterThan(0);
  });

  it('falls back to section progress for a layout that cannot be ordered', () => {
    const broken: TimelineSection[] = sections.map((s, i) =>
      i === 2 ? { ...s, arrival: s.top + s.height * 2 } : s,
    );
    expect(buildCameraTimeline(broken, 1, 0.5)).toEqual([]);
    expect(buildCameraTimeline([{ top: 0, height: 0 }], 1, 0.5)).toEqual([]);
  });
});

describe('camera passage (Phase 7B)', () => {
  // A desktop page as it was, and the same page with an 800px passage inside chapter 1
  // (below its arrival hold), so everything after it moves down by 800px.
  const X = 800;
  const desktop: TimelineSection[] = [
    { top: 0, height: 900 },
    { top: 900, height: 2800 },
    { top: 3700, height: 2900 },
    { top: 6600, height: 3000 },
    { top: 9600, height: 2000 },
  ];
  const passageTop = 900 + 1500;
  const withPassage: TimelineSection[] = desktop.map((s, i) =>
    i === 1
      ? { ...s, height: s.height + X, passage: { top: passageTop, height: X } }
      : i > 1
        ? { ...s, top: s.top + X }
        : s,
  );
  const progressAt = (page: TimelineSection[], line: number, factor = 0) =>
    cameraProgressAt(
      line,
      sectionProgress(
        line,
        page.map((s, i) => ({ id: `s${i}`, top: s.top, height: s.height })),
      ).progress,
      buildCameraTimeline(page, factor, 0.5),
    );

  // Phase 8C.2.4A.3: these replace "keeps the arrival exactly" (the arrival held at the
  // chapter's middle), the timing that let added content re-order or drop stations.
  it('reaches the chapter as its passage begins, and gives the passage its own share', () => {
    expect(progressAt(withPassage, 900)).toBeCloseTo(1, 12);
    expect(progressAt(withPassage, 900 + 750)).toBeCloseTo(1.25, 12);
    expect(progressAt(withPassage, passageTop)).toBeCloseTo(1.5, 12);
    expect(progressAt(withPassage, passageTop + X / 2)).toBeCloseTo(1.5 + PASSAGE_SHARE / 2, 12);
    expect(progressAt(withPassage, passageTop + X)).toBeCloseTo(1.5 + PASSAGE_SHARE, 12);
  });

  it('spreads the rest of the chapter evenly to its end, and leaves other sections alone', () => {
    const passageEnd = passageTop + X;
    const end = 3700 + X;
    expect(progressAt(withPassage, (passageEnd + end) / 2)).toBeCloseTo(
      1.5 + PASSAGE_SHARE + (0.5 - PASSAGE_SHARE) / 2,
      12,
    );
    expect(progressAt(withPassage, end)).toBeCloseTo(2, 12);
    // Every later section is plain section progress, shifted by the passage.
    for (let line = 3700; line < 11600; line += 113) {
      expect(progressAt(withPassage, line + X)).toBe(progressAt(desktop, line));
    }
  });

  it('on portrait screens, holds the arrival until the passage, then travels', () => {
    const phone = withPassage.map((s, i) => (i > 0 && i < 4 ? { ...s, arrival: s.top + 357 } : s));
    phone[0] = { ...phone[0]!, arrival: 450 };
    expect(progressAt(phone, 900 + 357, 1)).toBeCloseTo(1.5, 9);
    expect(progressAt(phone, passageTop, 1)).toBeCloseTo(1.5, 9);
    expect(progressAt(phone, passageTop + X / 2, 1)).toBeGreaterThan(1.5);
    // The passage keeps its share on every screen (Phase 8C.2.4A.3).
    for (const factor of [0.5, 1]) {
      expect(progressAt(phone, passageTop + X, factor)).toBeCloseTo(1.5 + PASSAGE_SHARE, 9);
    }
  });

  it('on portrait screens, centres the flight out no earlier than the end of the discoveries', () => {
    const phone = withPassage.map((s, i) => (i > 0 && i < 4 ? { ...s, arrival: s.top + 357 } : s));
    phone[0] = { ...phone[0]!, arrival: 450 };
    const discoveriesEnd = passageTop + X + 900;
    const read = phone.map((s, i) => (i === 1 ? { ...s, holdThrough: discoveriesEnd } : s));
    const knots = buildCameraTimeline(read, 1, 0.5);
    const midpoint = knots.find(([, progress]) => progress === 2)![0];
    expect(midpoint).toBeCloseTo((discoveriesEnd + (phone[2]!.top + 357)) / 2, 9);
    // Without discoveries the flight is centred from the passage's start, as before.
    const plain = buildCameraTimeline(phone, 1, 0.5);
    expect(plain.find(([, progress]) => progress === 2)![0]).toBeCloseTo(
      (passageTop + (phone[2]!.top + 357)) / 2,
      9,
    );
  });

  it('has no effect while the passage has no height (reduced motion, low tier, no WebGL)', () => {
    const collapsed = desktop.map((s, i) =>
      i === 1 ? { ...s, passage: { top: 2400, height: 0 } } : s,
    );
    expect(buildCameraTimeline(collapsed, 0, 0.5)).toEqual([]);
  });
});
