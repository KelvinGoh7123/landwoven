/**
 * Phase 8C.2.6: the epilogue's three photographic memories in the production build. Perak
 * is remembered by the Lenggong aerial (E·2), which, opened directly at 1440 CSS px and
 * DPR 2, loads one AVIF file as wide as it is shown, and its colophon thumbnail reuses
 * that file. Since Phase 8D.1C.2 ("The Eternal Thread") every memory is shown whole in its
 * own proportion (Penang and Kuala Lumpur 4:3, the aerial 16:9), in one band on desktop
 * and stacked down the centre axis on phones; nothing scrolls sideways, and with reduced
 * motion or without WebGL the three photographs are simply there, with the way back.
 */
import type { Page } from '@playwright/test';
import { expect, openStory, test } from './fixtures.ts';

type Box = { x: number; y: number; width: number; height: number };

const AERIAL = 'perak-lenggong-aerial';
/** Each memory's own proportion: nothing reframes it (Phase 8D.1C.2). */
const RATIOS = [4 / 3, 16 / 9, 4 / 3];
const ORDER = [
  'memory-photo-penang-street-junction',
  'memory-photo-perak-lenggong-aerial',
  'memory-photo-kuala-lumpur-kampung-baru',
];

async function toMemories(page: Page) {
  await page.locator('#epilogue').scrollIntoViewIfNeeded();
  await page.locator('.memories').scrollIntoViewIfNeeded();
}

/** The memories' frames, once every image has loaded. */
async function frames(page: Page) {
  const figures = page.locator('#epilogue figure.plate--memory');
  await expect(figures).toHaveCount(3);
  expect(await figures.evaluateAll((els) => els.map((el) => el.id))).toEqual(ORDER);
  for (const figure of await figures.all()) {
    await figure.scrollIntoViewIfNeeded();
    await expect
      .poll(() => figure.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
  }
  return Promise.all(
    (await figures.locator('.plate__frame').all()).map(
      async (frame) => (await frame.boundingBox())!,
    ),
  );
}

test('1440 at DPR 2: the aerial loads one AVIF file, reused by its credit; the band, Perak its anchor', async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const requested: string[] = [];
  page.on('request', (r) => r.url().includes(AERIAL) && requested.push(r.url()));
  await openStory(page);
  await toMemories(page);
  const boxes = await frames(page);
  // One band, each whole in its own proportion (Phase 8D.1C.2): Penang and Kuala Lumpur
  // the same size; Perak, in the middle, 1.3 times as tall, standing above and below both;
  // the band descending from Penang to Kuala Lumpur.
  const [penang, perak, kualaLumpur] = boxes as [Box, Box, Box];
  boxes.forEach((box, index) => {
    expect(box.width / box.height).toBeCloseTo(RATIOS[index]!, 1);
  });
  expect(penang.x + penang.width).toBeLessThan(perak.x);
  expect(perak.x + perak.width).toBeLessThan(kualaLumpur.x);
  expect(Math.abs(kualaLumpur.width - penang.width)).toBeLessThan(1);
  expect(perak.height / penang.height).toBeCloseTo(1.3, 1);
  expect(perak.y).toBeLessThan(penang.y);
  expect(penang.y).toBeLessThan(kualaLumpur.y);
  expect(kualaLumpur.y + kualaLumpur.height).toBeLessThan(perak.y + perak.height);
  // Wider than the text above it, within the screen.
  expect(penang.x).toBeGreaterThanOrEqual(40);
  expect(kualaLumpur.x + kualaLumpur.width).toBeLessThanOrEqual(1400);
  const src = await page
    .locator(`#memory-photo-${AERIAL} img`)
    .evaluate((img: HTMLImageElement) => img.currentSrc);
  // About 600 CSS px of the photograph at DPR 2: the 1200w file, as the opening's.
  expect(src).toMatch(/perak-lenggong-aerial-1200-[\w-]+\.avif$/);
  // The colophon thumbnail asks for the same file, so nothing more is fetched for it.
  // (Its image is created as its frame nears the viewport.)
  await page.locator(`#credit-photo-${AERIAL} .colophon__thumb`).scrollIntoViewIfNeeded();
  const thumb = page.locator(`#credit-photo-${AERIAL} .colophon__thumb img`);
  await expect.poll(() => thumb.evaluate((img: HTMLImageElement) => img.currentSrc)).toBe(src);
  expect([...new Set(requested)]).toEqual([src]);
  await page.close();
});

test('phones stack the three whole, within the screen; no sideways scroll at 320', async ({
  browser,
}) => {
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [844, 390],
  ] as const) {
    const page = await browser.newPage({ viewport: { width, height } });
    await openStory(page);
    await toMemories(page);
    const boxes = await frames(page);
    for (const [index, box] of boxes.entries()) {
      expect(box.width / box.height).toBeCloseTo(RATIOS[index]!, 1);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width + 0.5);
      // Seen whole on a landscape phone too, and centred on the thread's axis.
      expect(box.height).toBeLessThan(height);
      expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(1);
      if (index > 0) expect(box.y).toBeGreaterThan(boxes[index - 1]!.y + boxes[index - 1]!.height);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    await page.close();
  }
});

test('reduced motion and no WebGL: the three photographs, credits and the way back', async ({
  browser,
}) => {
  const reduced = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  const noWebGl = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await noWebGl.addInitScript(() => {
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
  for (const page of [reduced, noWebGl]) {
    await openStory(page);
    await toMemories(page);
    await frames(page);
    const aerial = page.locator(`#memory-photo-${AERIAL}`);
    await expect(aerial.locator('figcaption')).toContainText('by Kz Chai, Pexels, Pexels Licence');
    const source = aerial.getByRole('link', { name: /Aerial View of Lenggong/ });
    await source.focus();
    await expect(source).toBeFocused();
    await expect(source).not.toHaveCSS('outline-style', 'none');
    const back = page.getByRole('link', { name: 'Return to the Beginning' });
    await back.scrollIntoViewIfNeeded();
    await back.click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(10);
    await page.close();
  }
});
