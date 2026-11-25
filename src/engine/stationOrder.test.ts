/**
 * Phase 8C.2.4A.3: every authored camera station survives editorial content changes.
 *
 * Phase 8C.2.4A.1 found that a chapter's desktop arrival was held at the middle of its
 * height and its portrait exit at its passage start, while its stations follow their
 * story elements; when the content around a passage changed, journeyKeyframes silently
 * re-ordered a station before the arrival or dropped it (Perak's station since 8C.2.3);
 * on short landscape passages and 200% text the stations were squeezed under MIN_GAP.
 * This sweeps synthetic page layouts with the real journey (cameraPoses, every chapter at
 * once) through the same functions the Stage uses: the timeline, the milestone mapping,
 * journeyKeyframes and sampleCamera. The measured-layout counterpart is
 * e2e/camera-stations.spec.ts.
 */
import { describe, expect, it } from 'vitest';
import { cameraPoses, PORTRAIT_COMPOSITION, type CameraStation } from '../content/cameraPath.ts';
import { journeyKeyframes, milestoneElements, milestoneKey, MIN_GAP } from './cameraJourney.ts';
import { posesForComposition, sampleCamera } from './cameraPath.ts';
import { buildCameraTimeline, cameraProgressAt, type TimelineSection } from './cameraTimeline.ts';
import { sectionProgress } from './useScrollTracking.ts';

interface Chapter {
  /** Content before the passage (title, lede, an opening photograph). */
  pre: number;
  /** Content between the passage and the discoveries heading. */
  between: number;
  /** Content after the discoveries (beats, documentary photographs). */
  after: number;
}

const DISCOVERIES = 520;
const CHAPTERS = ['penang', 'perak', 'kuala-lumpur'] as const;

/** A page: hero, three chapters with a passage, epilogue; the document lines of each part. */
function page(viewport: number, passage: number, chapters: readonly Chapter[]) {
  const sections: TimelineSection[] = [{ top: 0, height: viewport * 1.4, arrival: viewport / 2 }];
  const elements: Record<string, { top: number; height: number }> = {};
  let top = viewport * 1.4;
  chapters.forEach(({ pre, between, after }, i) => {
    const id = CHAPTERS[i] as string;
    const passageTop = top + pre;
    const features = passageTop + passage + between;
    const height = pre + passage + between + DISCOVERIES + after;
    elements[`${id}-passage`] = { top: passageTop, height: passage };
    elements[`${id}-features-heading`] = { top: features, height: 40 };
    sections.push({
      top,
      height,
      arrival: top - 64 + viewport / 2,
      passage: { top: passageTop, height: passage },
      holdThrough: features + DISCOVERIES,
    });
    top += height;
  });
  sections.push({ top, height: viewport * 2 });
  return { sections, elements };
}

/** The journey exactly as the Stage builds it for this page and composition factor. */
function journey(viewport: number, passage: number, chapters: readonly Chapter[], factor: number) {
  const { sections, elements } = page(viewport, passage, chapters);
  const boxes = sections.map((s, i) => ({ id: `s${i}`, top: s.top, height: s.height }));
  const knots = buildCameraTimeline(sections, factor, PORTRAIT_COMPOSITION.holdUntil);
  const at = (line: number) => cameraProgressAt(line, sectionProgress(line, boxes).progress, knots);
  const milestones: Record<string, number> = {};
  for (const key of milestoneElements(cameraPoses)) {
    const [element, offset] = key.split('@');
    const box = elements[element as string];
    if (box) milestones[key] = at(box.top + Number(offset ?? 0) * box.height);
  }
  const poses = posesForComposition(factor);
  return {
    poses,
    milestones,
    at,
    knots,
    sections,
    keyframes: journeyKeyframes(poses, { milestones, travel: true }),
  };
}

const stationKey = ({ milestone }: CameraStation) =>
  milestone === 'middle' ? 'middle' : milestoneKey(milestone);
const authored = (section: number) => [
  'primary',
  ...(cameraPoses[section]?.stations ?? []).map(stationKey),
];

// Desktop compositions (factor 0, at least 64rem wide) have the 80svh passage; blended and
// portrait compositions the 60svh one.
const screens = [
  { viewport: 900, passage: 720, factors: [0] },
  { viewport: 800, passage: 640, factors: [0] },
  { viewport: 768, passage: 614, factors: [0] },
  { viewport: 1024, passage: 614, factors: [0.5, 1] },
  { viewport: 844, passage: 506, factors: [0.5, 1] },
  { viewport: 568, passage: 341, factors: [1] },
  // Short landscape screens (a phone on its side, a small window): short passages.
  { viewport: 568, passage: 341, factors: [0, 0.5] },
  { viewport: 390, passage: 156, factors: [0] },
];
// Editorial arrangements, applied to every chapter at once: the original proportions, an
// opening photograph moved out of the opening, and one or two more screens of documentary
// content before the discoveries or after them.
const arrangements = (viewport: number): Chapter[] => [
  { pre: 1100, between: 0, after: 1800 },
  // 200% text: every text block over twice as tall.
  { pre: 2600, between: 0, after: 6000 },
  { pre: 600, between: 0, after: 1800 },
  { pre: 600, between: viewport, after: 1800 + viewport },
  { pre: 600, between: 2 * viewport, after: 1800 },
  { pre: 600, between: 0, after: 1800 + 2 * viewport },
  { pre: 1100 + 2 * viewport, between: 0, after: 1800 },
];

describe('camera stations under editorial content changes (Phase 8C.2.4A.2)', () => {
  const cases = screens.flatMap(({ viewport, passage, factors }) =>
    factors.flatMap((factor) =>
      arrangements(viewport).map((chapter) => ({ viewport, passage, factor, chapter })),
    ),
  );

  it('keeps every authored station, after its arrival, in authored order and apart', () => {
    for (const { viewport, passage, factor, chapter } of cases) {
      const { keyframes } = journey(viewport, passage, [chapter, chapter, chapter], factor);
      for (const section of [1, 2, 3]) {
        const own = keyframes.filter((k) => k.section === section);
        const keys = own.map((k) => (k.primary ? 'primary' : stationKey(k.point as CameraStation)));
        expect({ viewport, factor, chapter, section, keys }).toEqual({
          viewport,
          factor,
          chapter,
          section,
          keys: authored(section),
        });
        for (let i = 1; i < own.length; i += 1) {
          expect(own[i]!.at - own[i - 1]!.at).toBeGreaterThanOrEqual(MIN_GAP);
        }
      }
    }
  });

  it('reaches every station at its own pose, along a continuous, single-valued path', () => {
    for (const { viewport, passage, factor, chapter } of cases) {
      const { poses, milestones, keyframes, at, knots, sections } = journey(
        viewport,
        passage,
        [chapter, chapter, chapter],
        factor,
      );
      for (const keyframe of keyframes) {
        const { position, target } = sampleCamera(keyframe.at + 0.5, poses, {
          travel: true,
          milestones,
        });
        position.forEach((v, i) => expect(v).toBeCloseTo(keyframe.point.position[i]!, 9));
        target.forEach((v, i) => expect(v).toBeCloseTo(keyframe.point.target[i]!, 9));
      }
      // Camera progress never runs backwards down the page and never jumps; reading the
      // page upwards gives exactly the same values (the map is a pure function).
      const lines = Array.from({ length: 4000 }, (_, i) => i * 12);
      const forward = lines.map(at);
      const reverse = [...lines].reverse().map(at).reverse();
      expect(reverse).toEqual(forward);
      for (let i = 1; i < forward.length; i += 1) {
        expect(forward[i]!).toBeGreaterThanOrEqual(forward[i - 1]! - 1e-12);
      }
      // No jump anywhere the map changes piece: at every knot and section edge.
      for (const line of [...knots.map(([l]) => l), ...sections.map((s) => s.top)]) {
        expect(Math.abs(at(line + 1e-6) - at(line - 1e-6))).toBeLessThan(1e-4);
      }
    }
  });
});
