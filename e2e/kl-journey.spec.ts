/**
 * Phase 7C: Kuala Lumpur's travelling camera and nightfall in the production build. The
 * text-free passage adds scroll only while the camera travels, and the scene at a given
 * scroll position is the same however it is reached: scrolling forwards, scrolling back
 * or arriving there directly (the nightfall follows the scroll, with no timer).
 */
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';

const passageHeight = (page: Page) =>
  page.evaluate(
    () => document.getElementById('kuala-lumpur-passage')?.getBoundingClientRect().height ?? 0,
  );

async function open(page: Page, query: string) {
  await page.goto(`./${query}`);
  await expect(page.locator('html')).toHaveAttribute('data-motion', /^(full|reduced)$/);
  await expect(page.getByTestId('stage')).toHaveAttribute('data-state', /^(ready|fallback)$/);
}

/** Scrolls so the reading line (mid-screen) is at the top of an element, plus `offset` px. */
async function scrollToLine(page: Page, id: string, offset = 0) {
  await page.evaluate(
    ([target, extra]) => {
      const el = document.getElementById(target as string)!;
      const top = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: top + (extra as number) - window.innerHeight / 2,
        behavior: 'instant',
      });
    },
    [id, offset] as const,
  );
  // Two frames for the scroll trigger and the Stage, then a short settle.
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  await page.waitForTimeout(400);
}

/** The canvas once it has stopped changing (any scroll smoothing has come to rest). */
async function frame(page: Page) {
  let previous = await page.locator('.stage canvas').screenshot();
  for (let i = 0; i < 20; i += 1) {
    await page.waitForTimeout(250);
    const next = await page.locator('.stage canvas').screenshot();
    if (next.equals(previous)) return next;
    previous = next;
  }
  throw new Error('the canvas never came to rest');
}

test.describe("Kuala Lumpur's camera journey (Phase 7C)", () => {
  test('the camera passage adds scroll only while the camera travels', async ({ browser }) => {
    // High tier: the passage is a little under a screen (round(80svh) on desktop).
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await open(page, '?quality=high');
    if ((await page.getByTestId('stage').getAttribute('data-state')) === 'ready') {
      await expect(page.locator('html')).toHaveAttribute('data-camera-travel', '');
      expect(await passageHeight(page)).toBe(720);
    }
    await page.close();

    // The low tier and reduced motion: no camera travel, so no extra scroll.
    for (const options of [{ query: '?quality=low' }, { query: '?quality=high', reduce: true }]) {
      const other = await browser.newPage({
        viewport: { width: 1440, height: 900 },
        ...(options.reduce ? { reducedMotion: 'reduce' as const } : {}),
      });
      await open(other, options.query);
      await expect(other.locator('html')).not.toHaveAttribute('data-camera-travel', /.*/);
      expect(await passageHeight(other)).toBe(0);
      await other.close();
    }

    // Without WebGL: the static fallback, and no blank scroll.
    const noGl = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await noGl.addInitScript(() => {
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
    await open(noGl, '?quality=high');
    await expect(noGl.getByTestId('stage')).toHaveAttribute('data-state', 'fallback');
    expect(await passageHeight(noGl)).toBe(0);
    await noGl.close();
  });

  test('the same scroll position shows the same scene forwards, backwards and on arrival', async ({
    browser,
  }) => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await open(page, '?quality=high#kuala-lumpur');
    test.skip(
      (await page.getByTestId('stage').getAttribute('data-state')) !== 'ready',
      'needs WebGL',
    );
    // The direct link lands on the chapter (its top within the first screen).
    await expect
      .poll(() =>
        page.evaluate(() => document.getElementById('kuala-lumpur')!.getBoundingClientRect().top),
      )
      .toBeLessThan(900);

    // The skyline reveal (C, night), reached forwards from the chapter's arrival.
    await scrollToLine(page, 'kuala-lumpur-features-heading');
    const forwards = await frame(page);
    // Back to the start of the passage (dusk, between the arrival and B) ...
    await scrollToLine(page, 'kuala-lumpur-passage');
    const dusk = await frame(page);
    expect(dusk.equals(forwards)).toBe(false);
    // ... further back to the chapter's top, and forwards again: the same frame.
    await scrollToLine(page, 'kuala-lumpur');
    await scrollToLine(page, 'kuala-lumpur-features-heading');
    expect((await frame(page)).equals(forwards)).toBe(true);
    // Scrolling back from beyond (the beats) to the reveal: the same frame again.
    await scrollToLine(page, 'kl-two-worlds-heading');
    await scrollToLine(page, 'kuala-lumpur-features-heading');
    expect((await frame(page)).equals(forwards)).toBe(true);
    // Back to the passage: dusk returns, exactly.
    await scrollToLine(page, 'kuala-lumpur-passage');
    expect((await frame(page)).equals(dusk)).toBe(true);
    await page.close();

    // A fresh visit that lands at the reveal directly: the same night at once, with no
    // delayed animation (the frame does not change while the page stays still).
    const direct = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await open(direct, '?quality=high#kuala-lumpur');
    await scrollToLine(direct, 'kuala-lumpur-features-heading');
    const arrived = await frame(direct);
    expect(arrived.equals(forwards)).toBe(true);
    await direct.waitForTimeout(1500);
    expect((await frame(direct)).equals(arrived)).toBe(true);
    await direct.close();
  });

  test('the nightfall the scene applies follows the scroll, both ways, and stays off without motion', async ({
    browser,
  }) => {
    // Phase 8C.3D: the value the Stage actually applied (the canvas's data-kl-nightfall),
    // not a screenshot, so the mapping itself is checked at its endpoints and in between.
    const nightfall = async (page: Page) =>
      Number(await page.locator('.stage canvas').getAttribute('data-kl-nightfall'));
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await open(page, '?quality=high#kuala-lumpur');
    test.skip(
      (await page.getByTestId('stage').getAttribute('data-state')) !== 'ready',
      'needs WebGL',
    );
    // Dusk at the arrival, night at the skyline reveal (C).
    await scrollToLine(page, 'kuala-lumpur');
    expect(await nightfall(page)).toBe(0);
    await scrollToLine(page, 'kuala-lumpur-features-heading');
    expect(await nightfall(page)).toBe(1);
    // Part of the way back: strictly between, and the same value whichever way it is
    // reached (from the reveal above, then from the arrival below).
    await scrollToLine(page, 'kuala-lumpur-features-heading', -220);
    const between = await nightfall(page);
    expect(between).toBeGreaterThan(0);
    expect(between).toBeLessThan(1);
    await scrollToLine(page, 'kuala-lumpur');
    await scrollToLine(page, 'kuala-lumpur-features-heading', -220);
    expect(await nightfall(page)).toBe(between);
    // Further on, beyond the reveal, night holds.
    await scrollToLine(page, 'kl-two-worlds-heading');
    expect(await nightfall(page)).toBe(1);
    await page.close();

    // Reduced motion and the low tier keep the dusk frame throughout.
    for (const options of [{ query: '?quality=low' }, { query: '?quality=high', reduce: true }]) {
      const other = await browser.newPage({
        viewport: { width: 1440, height: 900 },
        ...(options.reduce ? { reducedMotion: 'reduce' as const } : {}),
      });
      await open(other, `${options.query}#kuala-lumpur`);
      if ((await other.getByTestId('stage').getAttribute('data-state')) === 'ready') {
        await scrollToLine(other, 'kuala-lumpur-features-heading');
        expect(await nightfall(other)).toBe(0);
      }
      await other.close();
    }
  });
});

/**
 * Phase 8C.3E: Kuala Lumpur's composition. On desktop the fixed column wash steps aside
 * while Kuala Lumpur is the current chapter, and comes back for the next one; the opening
 * carries the same wash itself, strong under its title and introduction, so no text loses
 * its protection; and the wash adds no horizontal overflow. Phones keep their bands.
 */
test.describe("Kuala Lumpur's composition (Phase 8C.3E)", () => {
  const columnWash = (page: Page) =>
    page.evaluate(() => getComputedStyle(document.querySelector('.stage')!, '::after').opacity);
  const openingWash = (page: Page) =>
    page.evaluate(() => {
      const opening = document.querySelector('#kuala-lumpur .chapter-section__opening')!;
      const style = getComputedStyle(opening, '::before');
      const box = opening.getBoundingClientRect();
      const right = (selector: string) =>
        document.querySelector(selector)!.getBoundingClientRect().right;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      return {
        content: style.content,
        image: style.backgroundImage,
        // Where the wash is still at full strength (76% or more): 43rem from the column.
        strongUntil: box.left + 43 * rem,
        title: right('#kuala-lumpur-title'),
        lede: right('#kuala-lumpur .chapter-section__lede'),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });

  test('desktop: the column wash gives way to local protection, and returns after', async ({
    page,
  }) => {
    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 1024, height: 768 },
    ]) {
      await page.setViewportSize(viewport);
      await open(page, '?quality=high#perak');
      await expect(page.locator('html')).toHaveAttribute('data-chapter', 'perak');
      await expect.poll(() => columnWash(page)).toBe('1');

      await scrollToLine(page, 'kuala-lumpur-features-heading');
      await expect(page.locator('html')).toHaveAttribute('data-chapter', 'kuala-lumpur');
      await expect.poll(() => columnWash(page)).toBe('0');

      const wash = await openingWash(page);
      expect(wash.content).not.toBe('none');
      expect(wash.image).toContain('linear-gradient');
      expect(wash.title).toBeLessThanOrEqual(wash.strongUntil);
      expect(wash.lede).toBeLessThanOrEqual(wash.strongUntil);
      expect(wash.overflow).toBeLessThanOrEqual(0);

      // The epilogue (and every other chapter) keeps the wash as before.
      await scrollToLine(page, 'epilogue', 200);
      await expect(page.locator('html')).not.toHaveAttribute('data-chapter', 'kuala-lumpur');
      await expect.poll(() => columnWash(page)).toBe('1');
    }
  });

  test('phones keep their full-bleed bands: no opening wash, no overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '?quality=standard#kuala-lumpur');
    const wash = await openingWash(page);
    expect(wash.content).toBe('none');
    expect(wash.overflow).toBeLessThanOrEqual(0);
  });
});
