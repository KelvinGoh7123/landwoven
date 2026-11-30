/**
 * Phase 8C.2.3: Perak's cinematic documentary plate in the production build. The real
 * valley after the interpretive one, requested only as it nears, in AVIF at the width it
 * is shown, with its space reserved. Its strand and opening follow the scroll and reverse
 * with it; with reduced motion, on the low tier and without WebGL the complete photograph
 * is simply there. It never scrolls sideways, at 320px or with 200% text.
 */
import type { Browser, Page } from '@playwright/test';
import { expect, openStory, test } from './fixtures.ts';

const ID = 'photo-perak-lenggong-aerial';
const FILE = 'perak-lenggong-aerial';

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

/** Scrolls so the plate's photograph frame has its top `fraction` of the way down the screen. */
async function frameAt(page: Page, fraction: number) {
  await page.evaluate((f) => {
    const frame = document.querySelector('#photo-perak-lenggong-aerial .cine-plate__frame')!;
    const top = frame.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top - innerHeight * f, behavior: 'instant' });
  }, fraction);
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
}

/** How much of the photograph is shown: 1 when fully open (clip-path and opacity). */
const openness = (page: Page) =>
  page.locator(`#${ID} .cine-plate__image-wrap`).evaluate((el) => {
    const style = getComputedStyle(el);
    const bottom = /inset\(\S+ \S+ ([\d.]+)%/.exec(style.clipPath)?.[1];
    return {
      shown: style.clipPath === 'none' ? 1 : 1 - Number(bottom ?? 0) / 100,
      opacity: Number(style.opacity),
    };
  });

/** The files of this photograph that the opening's portal images show (8D.1). */
async function portalFiles(page: Page) {
  const files = () =>
    page
      .locator('.portal img')
      .evaluateAll(
        (imgs, file) =>
          imgs
            .map((img) => (img as HTMLImageElement).currentSrc)
            .filter((src) => src.includes(file)),
        FILE,
      );
  await expect.poll(async () => (await files()).length).toBeGreaterThan(0);
  return files();
}

async function loaded(page: Page) {
  const image = page.locator(`#${ID} img`);
  await expect
    .poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth))
    .toBeGreaterThan(0);
  return image.evaluate((img: HTMLImageElement) => img.currentSrc);
}

test('it follows the valley-floor reveal, loads only as it nears, in AVIF, without a shift', async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const requested: string[] = [];
  page.on('request', (r) => requested.push(r.url()));
  await openStory(page);
  const figure = page.locator(`#${ID}`);
  // After the passage, before Beat 03 (whose exhibit is Gua Kajang).
  expect(await figure.evaluate((el) => el.previousElementSibling?.id)).toBe('perak-passage');
  expect(await figure.evaluate((el) => el.nextElementSibling?.querySelector('h3')?.id)).toBe(
    'perak-caves-heading',
  );
  // The opening's portal (8D.1) shows this photograph at its own, smaller width from the
  // start: the only requests of it so far are exactly the files the portal shows, and the
  // plate has no image yet.
  const opening = await portalFiles(page);
  expect(opening).toHaveLength(1);
  expect([...new Set(requested.filter((url) => url.includes(FILE)))]).toEqual(opening);
  await expect(figure.locator('img')).toHaveCount(0);
  // Still two screens away (outside the three-quarter-screen load-ahead): nothing more.
  await frameAt(page, 2);
  await expect(figure.locator('img')).toHaveCount(0);
  expect([...new Set(requested.filter((url) => url.includes(FILE)))]).toEqual(opening);
  const reserved = (await figure.boundingBox())!.height;
  await frameAt(page, 0.5);
  const src = await loaded(page);
  // At 1440 CSS px and DPR 2: the largest AVIF, and only that one file of the photograph.
  expect(src).toMatch(/perak-lenggong-aerial-2400-[\w-]+\.avif$/);
  // Only that one file of the photograph is requested for the plate, and it is not the
  // opening's (so the plate's own request is seen, not hidden by the cache).
  expect([
    ...new Set(requested.filter((url) => url.includes(FILE) && !opening.includes(url))),
  ]).toEqual([src]);
  expect(opening).not.toContain(src);
  expect(Math.abs((await figure.boundingBox())!.height - reserved)).toBeLessThan(1);
  // Near-full width: the window less its gutters.
  const frame = (await figure.locator('.cine-plate__frame').boundingBox())!;
  expect(frame.width / 1440).toBeGreaterThan(0.9);
  // 2:1, at most 68% of the screen's height (so the plate and its label fit one screen).
  expect(frame.height).toBeLessThanOrEqual(Math.min(frame.width / 2, 0.68 * 900) + 0.5);
  expect(frame.height).toBeGreaterThan(0.66 * 900);
  await expect(figure.locator('.plate__kind')).toHaveText('· Documentary photograph');
  await expect(figure.locator('.plate__credit')).toContainText(
    'by Kz Chai, Pexels, Pexels Licence',
  );
  await page.close();
});

test('the strand draws and the photograph opens with the scroll, and both reverse', async ({
  browser,
}) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await openStory(page);
  // It runs only while the camera travels (WebGL, the medium or high tier).
  test.skip(
    (await page.locator('html').getAttribute('data-camera-travel')) === null,
    'needs camera travel',
  );
  const supported = await page.evaluate(() => CSS.supports('animation-timeline: view()'));
  test.skip(!supported, 'scroll-driven animations unsupported: the static plate is covered below');
  await frameAt(page, 1.1); // below the screen: closed
  expect((await openness(page)).shown).toBeLessThan(0.05);
  await frameAt(page, 0.88); // entering: the curve drawn, the line drawing, the photograph opening
  const curve = await page
    .locator(`#${ID} .cine-plate__lead path`)
    .evaluate((el) => Number(getComputedStyle(el).strokeDashoffset.replace('px', '')));
  expect(curve).toBeLessThan(0.05);
  const line = await page
    .locator(`#${ID} .cine-plate__line`)
    .evaluate((el) => Number(getComputedStyle(el).scale.split(' ')[0]));
  const partial = (await openness(page)).shown;
  // Overlapped: the photograph is already opening while the line is still drawing.
  expect(partial).toBeGreaterThan(0.05);
  expect(line).toBeLessThan(1);
  expect(line).toBeGreaterThan(partial);
  // At a reading position (its top at or above 60% of the screen), no part of the
  // photograph on screen is still concealed: the opening edge is at or below the fold.
  for (const at of [0.6, 0.5]) {
    await frameAt(page, at);
    const { shown } = await openness(page);
    const edge = await page.locator(`#${ID} .cine-plate__frame`).evaluate((el, part) => {
      const box = el.getBoundingClientRect();
      return Math.min(box.top + part * box.height, box.bottom) - Math.min(innerHeight, box.bottom);
    }, shown);
    expect(edge).toBeGreaterThanOrEqual(-1);
  }
  await frameAt(page, 0.35); // the whole frame on screen: fully open
  expect(await openness(page)).toEqual({ shown: 1, opacity: 1 });
  await frameAt(page, 0.88); // and back: the same partial state as on the way down
  expect((await openness(page)).shown).toBeCloseTo(partial, 2);
  // The caption and credit never depend on the animation.
  await expect(page.locator(`#${ID} figcaption`)).toHaveCSS('opacity', '1');
  await page.close();
});

test('the interpretive label leaves with its landscape, and returns with it', async ({
  browser,
}) => {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ] as const) {
    const page = await browser.newPage({ viewport: { width, height } });
    await openStory(page);
    test.skip(
      (await page.locator('html').getAttribute('data-camera-travel')) === null,
      'needs camera travel',
    );
    const label = page.locator('#perak-passage .scene-label');
    /** Scrolls the passage to `cover` (0: entering at the bottom, 1: gone at the top). */
    const coverAt = async (cover: number) => {
      await page.evaluate((c) => {
        const el = document.getElementById('perak-passage')!;
        const top = el.getBoundingClientRect().top + scrollY;
        scrollTo({
          top: top - innerHeight + c * (innerHeight + el.offsetHeight),
          behavior: 'instant',
        });
      }, cover);
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
      return label.evaluate((el) => Number(getComputedStyle(el).opacity));
    };
    expect(await coverAt(0.5)).toBe(1); // over the landscape: fully shown
    expect(await coverAt(0.97)).toBe(0); // the landscape has gone: so has the label
    expect(await coverAt(0.5)).toBe(1); // and back
    await expect(label).toHaveText('Interpretive landscape');
    await page.close();
  }
});

/** The complete, still photograph wherever it is shown without motion. */
async function expectStatic(page: Page) {
  const figure = page.locator(`#${ID}`);
  await figure.scrollIntoViewIfNeeded();
  await loaded(page);
  await frameAt(page, 0.9); // where the animated plate would still be mostly closed
  expect(await openness(page)).toEqual({ shown: 1, opacity: 1 });
  expect(
    await page.evaluate(
      (id) => [...document.querySelectorAll(`#${id} *`)].flatMap((el) => el.getAnimations()).length,
      ID,
    ),
  ).toBe(0);
  await expect(figure.getByRole('img')).toBeVisible();
  // The strand is drawn in full: its curve and its line.
  await expect(figure.locator('.cine-plate__line')).toHaveCSS('scale', 'none');
  await expect(figure.locator('.cine-plate__lead path')).toHaveCSS('stroke-dashoffset', '0px');
}

async function noWebGl(browser: Browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...rest: unknown[]
    ) {
      return /webgl/.test(type)
        ? null
        : (original as (...a: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof original;
  });
  return page;
}

test('reduced motion, the low tier and no WebGL show the complete photograph, still', async ({
  browser,
}) => {
  const reduced = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  await openStory(reduced);
  await expectStatic(reduced);
  await reduced.close();

  // The low tier: the camera does not travel, so neither does the reveal.
  const low = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await low.goto('./?quality=low');
  await expect(low.locator('html')).toHaveAttribute('data-motion', /^(full|reduced)$/);
  await expect(low.locator('html')).not.toHaveAttribute('data-camera-travel', /.*/);
  await expectStatic(low);
  await low.close();

  const page = await noWebGl(browser);
  await openStory(page);
  await expect(page.getByTestId('stage')).toHaveAttribute('data-state', 'fallback');
  await expectStatic(page);
  await page.close();
});

test('no sideways scroll at 320 or 390, or with 200% text; the causeway stays in frame', async ({
  browser,
}) => {
  for (const [width, height, text] of [
    [320, 568, 16],
    [390, 844, 16],
    [390, 844, 32],
    [1440, 900, 32],
  ] as const) {
    const page = await browser.newPage({ viewport: { width, height } });
    if (text !== 16) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Page.enable');
      await cdp.send('Page.setFontSizes', { fontSizes: { standard: text, fixed: 26 } });
    }
    await openStory(page);
    const figure = page.locator(`#${ID}`);
    await figure.scrollIntoViewIfNeeded();
    expect(await overflow(page)).toBe(0);
    const frame = (await figure.locator('.cine-plate__frame').boundingBox())!;
    expect(frame.x).toBeGreaterThanOrEqual(0);
    expect(frame.x + frame.width).toBeLessThanOrEqual(width + 0.5);
    if (width < 1024) {
      // Edge to edge, at 4:3: the landscape is not cropped to a sliver.
      expect(frame.width).toBeCloseTo(width, 0);
      expect(frame.width / frame.height).toBeCloseTo(4 / 3, 1);
    }
    // The caption and credit stay inside the screen.
    const caption = (await figure.locator('figcaption').boundingBox())!;
    expect(caption.x + caption.width).toBeLessThanOrEqual(width + 0.5);
    await page.close();
  }
});
