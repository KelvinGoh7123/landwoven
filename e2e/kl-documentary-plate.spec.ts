/**
 * Phase 8C.2.5: Kuala Lumpur's framed cinematic documentary plate in the production
 * build. The 2023 photograph of the village before the towers (Plate 03·2), between "A
 * rising skyline" and "Between two worlds": requested only as it nears, one file in the
 * best format at the width it is shown (the 2:1 crop on desktop and on short landscape
 * screens, the 4:3 crop on narrow portrait screens), with its space reserved. Its strand
 * and opening follow the scroll and reverse with it; with reduced motion, on the low tier
 * and without WebGL the complete photograph is simply there. Never sideways scroll.
 */
import type { Browser, Page } from '@playwright/test';
import { expect, openStory, test } from './fixtures.ts';

const ID = 'photo-kuala-lumpur-skyline-2023';
const FILE = 'kuala-lumpur-skyline-2023';

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

/** Scrolls so the plate's photograph frame has its top `fraction` of the way down the screen. */
async function frameAt(page: Page, fraction: number) {
  await page.evaluate(
    ({ id, f }) => {
      const frame = document.querySelector(`#${id} .cine-plate__frame`)!;
      const top = frame.getBoundingClientRect().top + scrollY;
      scrollTo({ top: top - innerHeight * f, behavior: 'instant' });
    },
    { id: ID, f: fraction },
  );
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

test('it follows "A rising skyline", loads only as it nears, one AVIF file, without a shift', async ({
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
  await expect(figure).toHaveClass(/cine-plate--framed/);
  expect(await figure.evaluate((el) => el.previousElementSibling?.querySelector('h3')?.id)).toBe(
    'kl-ascent-heading',
  );
  expect(await figure.evaluate((el) => el.nextElementSibling?.querySelector('h3')?.id)).toBe(
    'kl-two-worlds-heading',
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
  // At 1440 CSS px and DPR 2 the framed window (about 950 CSS px) takes the 2000w AVIF,
  // and only that one file of the photograph is requested.
  expect(src).toMatch(/kuala-lumpur-skyline-2023-2000-[\w-]+\.avif$/);
  // Only that one file of the photograph is requested for the plate, and it is not the
  // opening's (so the plate's own request is seen, not hidden by the cache).
  expect([
    ...new Set(requested.filter((url) => url.includes(FILE) && !opening.includes(url))),
  ]).toEqual([src]);
  expect(opening).not.toContain(src);
  expect(Math.abs((await figure.boundingBox())!.height - reserved)).toBeLessThan(1);
  // A framed window, not the full width: about two thirds of the screen, at 2:1.
  const frame = (await figure.locator('.cine-plate__frame').boundingBox())!;
  expect(frame.width / 1440).toBeGreaterThan(0.6);
  expect(frame.width / 1440).toBeLessThan(0.8);
  expect(frame.width / frame.height).toBeCloseTo(2, 1);
  await expect(figure.locator('.plate__kind')).toHaveText('· Documentary photograph');
  await expect(figure.locator('.plate__credit')).toContainText(
    'by Wiki Farazi, Wikimedia Commons, CC0 1.0',
  );
  await page.close();
});

test('phones load the 4:3 crop; a short landscape screen keeps the 2:1 one', async ({
  browser,
}) => {
  for (const [width, height, crop, ratio] of [
    [390, 844, /skyline-2023-narrow-\d+-[\w-]+\.avif$/, 4 / 3],
    [320, 568, /skyline-2023-narrow-\d+-[\w-]+\.avif$/, 4 / 3],
    [844, 390, /skyline-2023-\d+-[\w-]+\.avif$/, 2],
  ] as const) {
    const page = await browser.newPage({ viewport: { width, height } });
    await openStory(page);
    await frameAt(page, 0.3);
    expect(await loaded(page)).toMatch(crop);
    const frame = (await page.locator(`#${ID} .cine-plate__frame`).boundingBox())!;
    expect(frame.width / frame.height).toBeCloseTo(ratio, 1);
    // Framed within the column, not edge to edge.
    expect(frame.x).toBeGreaterThan(0);
    expect(frame.x + frame.width).toBeLessThan(width);
    await page.close();
  }
});

test('the strand draws and the photograph opens with the scroll, and both reverse', async ({
  browser,
}) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await openStory(page);
  test.skip(
    (await page.locator('html').getAttribute('data-camera-travel')) === null,
    'needs camera travel',
  );
  const supported = await page.evaluate(() => CSS.supports('animation-timeline: view()'));
  test.skip(!supported, 'scroll-driven animations unsupported: the static plate is covered below');
  await frameAt(page, 1.1); // below the screen: closed
  expect((await openness(page)).shown).toBeLessThan(0.05);
  await frameAt(page, 0.88); // entering: the line drawing, the photograph already opening
  const line = await page
    .locator(`#${ID} .cine-plate__line`)
    .evaluate((el) => Number(getComputedStyle(el).scale.split(' ')[0]));
  const partial = (await openness(page)).shown;
  expect(partial).toBeGreaterThan(0.05);
  expect(line).toBeLessThan(1);
  await frameAt(page, 0.3); // the whole frame on screen: fully open
  expect(await openness(page)).toEqual({ shown: 1, opacity: 1 });
  await frameAt(page, 0.88); // and back: the same partial state as on the way down
  expect((await openness(page)).shown).toBeCloseTo(partial, 2);
  await expect(page.locator(`#${ID} figcaption`)).toHaveCSS('opacity', '1');
  await page.close();
});

/** The complete, still photograph wherever it is shown without motion. */
async function expectStatic(page: Page) {
  const figure = page.locator(`#${ID}`);
  await figure.scrollIntoViewIfNeeded();
  await loaded(page);
  await frameAt(page, 0.9);
  expect(await openness(page)).toEqual({ shown: 1, opacity: 1 });
  expect(
    await page.evaluate(
      (id) => [...document.querySelectorAll(`#${id} *`)].flatMap((el) => el.getAnimations()).length,
      ID,
    ),
  ).toBe(0);
  await expect(figure.getByRole('img')).toBeVisible();
  await expect(figure.locator('.cine-plate__line')).toHaveCSS('scale', 'none');
}

async function noWebGl(browser: Browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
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

  const low = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await low.goto('./?quality=low');
  await expect(low.locator('html')).not.toHaveAttribute('data-camera-travel', /.*/);
  await expectStatic(low);
  await low.close();

  const page = await noWebGl(browser);
  await openStory(page);
  await expect(page.getByTestId('stage')).toHaveAttribute('data-state', 'fallback');
  await expectStatic(page);
  await page.close();
});

test('no sideways scroll at 320 or 390, or with 200% text; caption and credit in the screen', async ({
  browser,
}) => {
  for (const [width, height, text] of [
    [320, 568, 16],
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
    const caption = (await figure.locator('figcaption').boundingBox())!;
    expect(caption.x + caption.width).toBeLessThanOrEqual(width + 0.5);
    // Its links are reachable by keyboard and show a focus ring.
    const source = figure.getByRole('link', { name: /20230828 145020/ });
    await source.focus();
    await expect(source).toBeFocused();
    await expect(source).not.toHaveCSS('outline-style', 'none');
    await page.close();
  }
});
