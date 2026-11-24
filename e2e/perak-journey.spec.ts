/**
 * Phase 7D (proof of concept): Perak's geological-scale viewpoint (station B) in the
 * production build. Its short, text-free landscape reveal (Phase 7D.1B) adds exactly its
 * own height, and only while the camera travels: none under reduced motion, the low tier
 * or without WebGL. The scene at a given scroll position is the same however it is
 * reached: scrolling forwards, scrolling back or arriving through the chapter link.
 */
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';

async function open(page: Page, query: string) {
  await page.goto(`./${query}`);
  await expect(page.locator('html')).toHaveAttribute('data-motion', /^(full|reduced)$/);
  await expect(page.getByTestId('stage')).toHaveAttribute('data-state', /^(ready|fallback)$/);
}

/**
 * Scrolls so the reading line (mid-screen) is at the top of an element, plus `offset` px
 * and `fraction` of the element's height.
 */
async function scrollToLine(page: Page, id: string, offset = 0, fraction = 0) {
  await page.evaluate(
    ([target, extra, part]) => {
      const el = document.getElementById(target as string)!;
      const box = el.getBoundingClientRect();
      const top = box.top + window.scrollY + box.height * (part as number);
      window.scrollTo({
        top: top + (extra as number) - window.innerHeight / 2,
        behavior: 'instant',
      });
    },
    [id, offset, fraction] as const,
  );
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

const perakHeight = (page: Page) =>
  page.evaluate(() => document.getElementById('perak')!.getBoundingClientRect().height);

test.describe("Perak's geological-scale viewpoint (Phase 7D)", () => {
  test('the reveal adds only its own height, and only while the camera travels', async ({
    browser,
  }) => {
    const heights: number[] = [];
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await open(page, '?quality=high');
    test.skip(
      (await page.getByTestId('stage').getAttribute('data-state')) !== 'ready',
      'needs WebGL',
    );
    await expect(page.locator('html')).toHaveAttribute('data-camera-travel', '');
    // Between Beat 02 and Beat 03. Phase 8A: its only content is the readable label
    // naming the scene as interpretive, shown at its foot. Phase 8C.2.3: the real valley's
    // documentary photograph follows it, before Beat 03.
    const reveal = page.locator('#perak-passage');
    await expect(reveal).not.toHaveAttribute('aria-hidden', /.*/);
    await expect(reveal).toHaveText('Interpretive landscape');
    await expect(reveal.locator('.scene-label')).toBeVisible();
    expect(
      await reveal.evaluate((el) => [
        el.previousElementSibling?.querySelector('h3')?.id,
        el.nextElementSibling?.id,
        el.nextElementSibling?.nextElementSibling?.querySelector('h3')?.id,
      ]),
    ).toEqual(['perak-stone-tools-heading', 'photo-perak-lenggong-aerial', 'perak-caves-heading']);
    const revealHeight = (await reveal.boundingBox())!.height;
    expect(revealHeight).toBe(450);
    const travelling = await perakHeight(page);
    await page.close();

    for (const options of [{ query: '?quality=low' }, { query: '?quality=high', reduce: true }]) {
      const other = await browser.newPage({
        viewport: { width: 1440, height: 900 },
        ...(options.reduce ? { reducedMotion: 'reduce' as const } : {}),
      });
      await open(other, options.query);
      await expect(other.locator('html')).not.toHaveAttribute('data-camera-travel', /.*/);
      heights.push(await perakHeight(other));
      await other.close();
    }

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
    heights.push(await perakHeight(noGl));
    await noGl.close();

    // Every other mode: no reveal at all, and the same chapter as each other ...
    expect(new Set(heights).size).toBe(1);
    // ... and travelling adds exactly the reveal (no extra grid gap).
    expect(travelling - heights[0]!).toBe(revealHeight);
  });

  test('the same scroll position shows the same scene forwards, backwards and on arrival', async ({
    browser,
  }) => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await open(page, '?quality=high#perak');
    test.skip(
      (await page.getByTestId('stage').getAttribute('data-state')) !== 'ready',
      'needs WebGL',
    );
    await expect
      .poll(() =>
        page.evaluate(() => document.getElementById('perak')!.getBoundingClientRect().top),
      )
      .toBeLessThan(900);
    // Let the once-only mist opening settle, so frames depend only on the scroll position.
    await scrollToLine(page, 'perak-features-heading');
    await page.waitForTimeout(5500);

    // The geological-scale view (B), reached forwards from the arrival, where it is held
    // in the landscape reveal.
    const atB = () => scrollToLine(page, 'perak-passage', 0, 0.75);
    await atB();
    const forwards = await frame(page);
    // The arrival composition (the Beats 01/02 row) differs from it ...
    await scrollToLine(page, 'perak-deep-time-heading');
    const arrival = await frame(page);
    expect(arrival.equals(forwards)).toBe(false);
    // ... and B is the same again forwards, and scrolling back from beyond it.
    await atB();
    expect((await frame(page)).equals(forwards)).toBe(true);
    await scrollToLine(page, 'perak-heritage-heading');
    await atB();
    expect((await frame(page)).equals(forwards)).toBe(true);
    await scrollToLine(page, 'perak-deep-time-heading');
    expect((await frame(page)).equals(arrival)).toBe(true);
    await page.close();
  });
});
