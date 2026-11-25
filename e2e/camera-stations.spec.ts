/**
 * Phase 8C.2.4A.3: camera stations on measured layouts. Each test changes the real page
 * the way future editorial work could (a photograph moved before or after the passage,
 * screens of documentary content, opened discoveries, other fonts, 200% text, a resize),
 * lets the browser lay it out, measures it exactly as the Stage does (useScrollTracking:
 * section boxes, scroll padding, `.chapter-passage`, `.features` and the milestone
 * elements) and runs the measured lines through the production camera engine. Every
 * authored station must survive, in order, and be reached at its own pose where its
 * element meets the reading line; the camera must stay continuous.
 *
 * Phase 8C.2.4A.1 found that such layouts silently re-ordered or dropped stations
 * (Perak's at 1440 and 1280 since its photograph; Penang's kerb under the planned
 * photography; Kuala Lumpur's with 200% text; most in short landscape windows). The broad
 * synthetic sweep is src/engine/stationOrder.test.ts; this covers representative pages.
 */
import type { Page } from '@playwright/test';
import { cameraPoses, PORTRAIT_COMPOSITION } from '../src/content/cameraPath.ts';
import {
  journeyKeyframes,
  milestoneElements,
  milestoneKey,
  MIN_GAP,
  parseMilestoneKey,
} from '../src/engine/cameraJourney.ts';
import { portraitFactor, posesForComposition, sampleCamera } from '../src/engine/cameraPath.ts';
import {
  buildCameraTimeline,
  cameraProgressAt,
  type TimelineSection,
} from '../src/engine/cameraTimeline.ts';
import { sectionProgress } from '../src/engine/useScrollTracking.ts';
import { expect, openStory, settleAnimations, test } from './fixtures.ts';

const SECTIONS = ['hero', 'penang', 'perak', 'kuala-lumpur', 'epilogue'];
const KEYS = milestoneElements(cameraPoses).map((key) => {
  const { element, offset } = parseMilestoneKey(key);
  return [key, element, offset] as const;
});

/** Lets layout (and the app's own re-measurement) settle after a change. */
const settle = async (page: Page) => {
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  await settleAnimations(page);
};

/** The page geometry the Stage measures (useScrollTracking.ts measure/measureTimeline). */
async function measure(page: Page) {
  return page.evaluate(
    ([ids, keys]) => {
      const y = window.scrollY;
      const box = (el: Element) => {
        const r = el.getBoundingClientRect();
        return { top: r.top + y, height: r.height };
      };
      const sections = (ids as string[]).map((id) => {
        const el = document.getElementById(id)!;
        const passage = el.querySelector('.chapter-passage');
        const features = el.querySelector('.features');
        const p = passage && box(passage);
        return {
          id,
          ...box(el),
          chapter: el.classList.contains('chapter-section'),
          passage: p && p.height > 0 ? p : null,
          featuresBottom: features ? features.getBoundingClientRect().bottom + y : null,
        };
      });
      const elements: Record<string, number> = {};
      for (const [key, element, offset] of keys as [string, string, number][]) {
        const el = document.getElementById(element);
        if (!el) continue;
        const r = box(el);
        elements[key] = r.top + offset * r.height;
      }
      return {
        sections,
        elements,
        padding: parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0,
        width: window.innerWidth,
        height: window.innerHeight,
        narrow: window.matchMedia('(width < 64rem)').matches,
        travel: document.documentElement.hasAttribute('data-camera-travel'),
      };
    },
    [SECTIONS, KEYS] as const,
  );
}

/** The camera journey for a measured page, built as the Stage builds it. */
function journeyFor(m: Awaited<ReturnType<typeof measure>>) {
  const factor = m.narrow ? portraitFactor(m.width / m.height) : 0;
  const boxes = m.sections.map(({ id, top, height }) => ({ id, top, height }));
  const timelineSections: TimelineSection[] = m.sections.map((s, index) => {
    const withPassage = s.passage ? { passage: s.passage } : {};
    if (index === 0) return { top: s.top, height: s.height, arrival: m.height / 2 };
    if (!s.chapter) return { top: s.top, height: s.height, ...withPassage };
    return {
      top: s.top,
      height: s.height,
      arrival: s.top - m.padding + m.height / 2,
      ...withPassage,
      ...(s.featuresBottom === null ? {} : { holdThrough: s.featuresBottom }),
    };
  });
  const knots =
    factor === 0 && !m.sections.some((s) => s.passage)
      ? []
      : buildCameraTimeline(timelineSections, factor, PORTRAIT_COMPOSITION.holdUntil);
  const progressAt = (line: number) =>
    cameraProgressAt(line, sectionProgress(line, boxes).progress, knots);
  const milestones = Object.fromEntries(
    Object.entries(m.elements).map(([key, line]) => [key, progressAt(line)]),
  );
  const poses = posesForComposition(factor);
  const options = { travel: m.travel, milestones };
  return { factor, poses, options, progressAt, knots, keyframes: journeyKeyframes(poses, options) };
}

const stationKey = (point: unknown) => {
  const milestone = (point as { milestone: 'middle' | { element: string; offset?: number } })
    .milestone;
  return milestone === 'middle' ? 'middle' : milestoneKey(milestone);
};

/** The checks every applicable layout must pass. */
function expectJourney(m: Awaited<ReturnType<typeof measure>>, label: string) {
  const { poses, options, progressAt, knots, keyframes } = journeyFor(m);
  for (const section of [1, 2, 3]) {
    const own = keyframes.filter((k) => k.section === section);
    const authored = (cameraPoses[section]?.stations ?? []).map(stationKey);
    // Every authored station, after the arrival, in authored order, none dropped or repeated.
    expect(
      own.map((k) => (k.primary ? 'primary' : stationKey(k.point))),
      `${label}: section ${section}`,
    ).toEqual(m.travel ? ['primary', ...authored] : ['primary']);
    for (let i = 1; i < own.length; i += 1) {
      expect(own[i]!.at - own[i - 1]!.at, `${label}: gap`).toBeGreaterThanOrEqual(MIN_GAP);
    }
    // Each station is reached at its own pose where its element meets the reading line.
    for (const keyframe of own.filter((k) => !k.primary)) {
      const key = stationKey(keyframe.point);
      const line = m.elements[key]!;
      expect(progressAt(line), `${label}: ${key} line`).toBeCloseTo(keyframe.at + 0.5, 9);
      const pose = sampleCamera(progressAt(line), poses, options);
      pose.position.forEach((v, i) =>
        expect(v, `${label}: ${key} pose`).toBeCloseTo(keyframe.point.position[i]!, 9),
      );
      pose.target.forEach((v, i) =>
        expect(v, `${label}: ${key} target`).toBeCloseTo(keyframe.point.target[i]!, 9),
      );
    }
  }
  // Continuous along the whole story, single-valued (the same forwards and backwards).
  const first = m.sections[0]!;
  const last = m.sections.at(-1)!;
  const lines: number[] = [];
  for (let line = first.top; line <= last.top + last.height; line += 8) lines.push(line);
  const forward = lines.map(progressAt);
  expect([...lines].reverse().map(progressAt).reverse()).toEqual(forward);
  for (let i = 1; i < forward.length; i += 1) {
    expect(forward[i]! - forward[i - 1]!, `${label}: progress at ${lines[i]}`).toBeGreaterThan(
      -1e-9,
    );
  }
  // No jump wherever the map changes piece: at every knot and section edge.
  for (const line of [...knots.map(([l]) => l), ...m.sections.map((s) => s.top)]) {
    expect(
      Math.abs(progressAt(line + 1e-6) - progressAt(line - 1e-6)),
      `${label}: jump at ${line}`,
    ).toBeLessThan(1e-4);
  }
}

/** Editorial changes, applied in the page (temporary content only). */
const CHANGES: Record<string, string> = {
  original: '',
  // Phase 8C.2.4B: Penang's cinematic photograph (before Beat 02 since then) moved back
  // before the passage, where the smaller opening photograph was until then.
  'cinematic photograph before the passage': `
    const plate = document.getElementById('photo-penang-shophouses');
    document.getElementById('penang-passage').before(plate);`,
  // Moved straight after the passage, with two more screens after it.
  'cinematic photograph after the passage, and two more screens': `
    const plate = document.getElementById('photo-penang-shophouses');
    document.getElementById('penang-passage').after(plate);
    plate.after(Object.assign(document.createElement('div'), { style: 'block-size: 200svh' }));`,
  // About one and two screens of documentary content after every chapter's passage.
  'two more screens after each passage': `
    for (const p of document.querySelectorAll('.chapter-passage'))
      p.after(Object.assign(document.createElement('div'), { style: 'block-size: 200svh' }));`,
  'one more screen before each passage': `
    for (const p of document.querySelectorAll('.chapter-passage'))
      p.before(Object.assign(document.createElement('div'), { style: 'block-size: 100svh' }));`,
  'every discovery opened': `
    for (const b of document.querySelectorAll('.features button[aria-expanded="false"]')) b.click();`,
  'another font': `
    const s = document.createElement('style');
    s.textContent = '* { font-family: Georgia, serif !important; letter-spacing: 0.02em !important }';
    document.head.append(s);`,
};

const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1280, height: 800 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 320, height: 568 },
  { width: 844, height: 390 },
];

async function open(page: Page, change = '') {
  await openStory(page);
  await expect(page.locator('html')).toHaveAttribute('data-camera-travel', '');
  await settle(page);
  if (change) {
    await page.evaluate(change);
    await settle(page);
  }
}

test.describe('camera stations on measured layouts (Phase 8C.2.4A.3)', () => {
  for (const viewport of VIEWPORTS) {
    test(`${viewport.width}×${viewport.height}: the authored journey, and with 200% text`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await open(page);
      expectJourney(await measure(page), `${viewport.width} original`);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Page.enable');
      await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
      await settle(page);
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe(
        '32px',
      );
      expectJourney(await measure(page), `${viewport.width} 200% text`);
    });
  }

  for (const viewport of [VIEWPORTS[0]!, VIEWPORTS[4]!]) {
    for (const [name, change] of Object.entries(CHANGES).slice(1)) {
      test(`${viewport.width}×${viewport.height}: ${name}`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await open(page, change);
        expectJourney(await measure(page), `${viewport.width} ${name}`);
      });
    }
  }

  test('a resize during a chapter re-measures to a valid journey', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS[0]!);
    await open(page, CHANGES['cinematic photograph after the passage, and two more screens']);
    for (const viewport of [VIEWPORTS[2]!, VIEWPORTS[4]!, VIEWPORTS[1]!]) {
      await page.setViewportSize(viewport);
      await settle(page);
      expectJourney(await measure(page), `resized to ${viewport.width}`);
    }
  });

  test('without camera travel (reduced motion) the journey is the primary poses only', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openStory(page);
    await expect(page.locator('html')).not.toHaveAttribute('data-camera-travel', /.*/);
    await settle(page);
    const m = await measure(page);
    expect(m.sections.every((s) => s.passage === null)).toBe(true);
    expectJourney(m, 'reduced motion');
  });
});

test('the kerb station renders the same frame forwards and backwards with the photograph moved', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, CHANGES['cinematic photograph after the passage, and two more screens']);
  // Moved there, the cinematic plate overlaps the canvas at the kerb line, and its
  // scroll-driven gold strand would be in the screenshot; hidden (it keeps its space, so
  // the layout is unchanged), so only the camera's frame is compared.
  await page.addStyleTag({ content: '#photo-penang-shophouses { visibility: hidden }' });
  const at = async (from: number) => {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), from);
    await settle(page);
    await page.evaluate(() => {
      const p = document.getElementById('penang-passage')!.getBoundingClientRect();
      window.scrollTo({
        top: p.top + window.scrollY + 0.7 * p.height - window.innerHeight / 2,
        behavior: 'instant',
      });
    });
    await settle(page);
    let previous = await page.locator('.stage canvas').screenshot();
    for (let i = 0; i < 20; i += 1) {
      await page.waitForTimeout(250);
      const next = await page.locator('.stage canvas').screenshot();
      if (next.equals(previous)) return next;
      previous = next;
    }
    throw new Error('the canvas never came to rest');
  };
  const forward = await at(0);
  const backward = await at(await page.evaluate(() => document.getElementById('perak')!.offsetTop));
  expect(backward.equals(forward)).toBe(true);
});
