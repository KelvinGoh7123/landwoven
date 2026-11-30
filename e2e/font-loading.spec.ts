/**
 * Layout stability through the web-font swap (Phase 6). The page first renders in local
 * fallback fonts (font-display: swap) and swaps when the web fonts arrive. These tests
 * hold the font responses back until released, so each check sees the fallback state and
 * then the swap, deterministically (no timers).
 */
import type { Page } from '@playwright/test';
import { expect, openStory, test } from './fixtures.ts';

/** Holds every web-font response until the returned function is called. */
async function holdFonts(page: Page): Promise<() => void> {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/*.woff2', async (route) => {
    await gate;
    await route.continue();
  });
  return release;
}

/** scrollY once it holds still across two animation frames. */
async function settledScrollY(page: Page): Promise<number> {
  let last = Number.NaN;
  await expect
    .poll(async () => {
      const y = await page.evaluate(
        () =>
          new Promise<number>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve(window.scrollY))),
          ),
      );
      const still = y === last;
      last = y;
      return still;
    })
    .toBe(true);
  return last;
}

const fontsSettled = (page: Page) => page.waitForFunction(() => document.fonts.status === 'loaded');

/** Chapter top relative to the fixed header's scroll padding (0 = aligned). */
const offsetFromAnchor = (page: Page, id: string) =>
  page.evaluate((id) => {
    const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
    const top = document.getElementById(id)?.getBoundingClientRect().top ?? NaN;
    return Math.round(top - padding) || 0;
  }, id);

test.describe('1024px: the hero through the font swap', () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test('stays contained and centred, and barely moves when the web fonts arrive', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const shifts: number[] = [];
      (window as unknown as { __shifts: number[] }).__shifts = shifts;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as unknown as { value: number }[])
          shifts.push(entry.value);
      }).observe({ type: 'layout-shift', buffered: true });
    });
    const release = await holdFonts(page);
    await openStory(page);
    expect(await page.evaluate(() => document.fonts.status)).toBe('loading');

    const geometry = () =>
      page.evaluate(() => {
        const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
        const hero = document.querySelector('.hero')!;
        const padding = parseFloat(getComputedStyle(hero).paddingInlineStart);
        const centre = (r: DOMRect) => r.left + r.width / 2;
        return {
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          // The hero's single column is never wider than the hero's content box.
          columnExcess:
            box('.hero__opening').width - (hero.getBoundingClientRect().width - 2 * padding),
          artwork: centre(box('.hero__weave')),
          cta: centre(box('.hero__begin')),
          heroCentre: hero.getBoundingClientRect().left + hero.getBoundingClientRect().width / 2,
        };
      });

    const before = await geometry();
    release();
    await fontsSettled(page);
    const after = await geometry();

    for (const state of [before, after]) {
      expect(state.overflow).toBe(0);
      expect(state.columnExcess).toBeLessThanOrEqual(0.5);
      expect(Math.abs(state.artwork - state.heroCentre)).toBeLessThanOrEqual(1);
      expect(Math.abs(state.cta - state.heroCentre)).toBeLessThanOrEqual(1);
    }
    // The original defect moved the artwork and the call to explore 47px sideways.
    expect(Math.abs(after.artwork - before.artwork)).toBeLessThanOrEqual(1);
    expect(Math.abs(after.cta - before.cta)).toBeLessThanOrEqual(1);

    // Where the metric-matched local fallbacks exist (Georgia, Arial), the swap's layout
    // shift stays small (it was 0.055 here); elsewhere the plain fallback stack applies.
    const fallbacksInstalled = await page.evaluate(async () => {
      try {
        await Promise.all(
          ["local('Georgia')", "local('Arial')"].map((src) => new FontFace('probe', src).load()),
        );
        return true;
      } catch {
        return false;
      }
    });
    if (fallbacksInstalled) {
      await expect
        .poll(() =>
          page.evaluate(() =>
            (window as unknown as { __shifts: number[] }).__shifts.reduce((a, b) => a + b, 0),
          ),
        )
        .toBeLessThan(0.01);
    }
  });
});

test.describe('768px: chapter alignment through the font swap', () => {
  test.use({ viewport: { width: 768, height: 1024 } });

  test('a direct #perak link stays aligned after the web fonts arrive', async ({ page }) => {
    const release = await holdFonts(page);
    await openStory(page, '#perak');
    await expect.poll(() => offsetFromAnchor(page, 'perak')).toBe(0);
    release();
    await fontsSettled(page);
    // Without the realignment the swap left Perak 26px under the header here.
    await expect.poll(() => offsetFromAnchor(page, 'perak')).toBe(0);
  });

  test('a chapter link followed before the fonts arrive ends aligned', async ({ page }) => {
    const release = await holdFonts(page);
    await openStory(page);
    await page
      .getByRole('navigation', { name: /^(Primary|Chapters)$/ })
      .getByRole('link', { name: /Perak/ })
      .click();
    await expect(page).toHaveURL(/#perak$/);
    release();
    await fontsSettled(page);
    await expect.poll(() => offsetFromAnchor(page, 'perak')).toBe(0);
  });

  test('Back before the fonts arrive is left to the browser', async ({ page }) => {
    const release = await holdFonts(page);
    await openStory(page);
    const chapters = page.getByRole('navigation', { name: /^(Primary|Chapters)$/ });
    // Each step arrives (its smooth scroll ends at its chapter) before the next begins, so
    // Back restores the Perak position rather than one interrupted mid-scroll.
    await chapters.getByRole('link', { name: /Perak/ }).click();
    await expect(page).toHaveURL(/#perak$/);
    await expect.poll(() => offsetFromAnchor(page, 'perak')).toBe(0);
    await settledScrollY(page);
    await chapters.getByRole('link', { name: /Kuala Lumpur/ }).click();
    await expect(page).toHaveURL(/#kuala-lumpur$/);
    await expect.poll(() => offsetFromAnchor(page, 'kuala-lumpur')).toBe(0);
    await settledScrollY(page);
    await page.goBack();
    await expect(page).toHaveURL(/#perak$/);
    const restored = await settledScrollY(page);
    expect(await offsetFromAnchor(page, 'perak')).toBe(0);
    // All of this happened in the fallback fonts: the web fonts are still held back.
    expect(await page.evaluate(() => document.fonts.status)).toBe('loading');
    release();
    await fontsSettled(page);
    // Neither the earlier Kuala Lumpur link nor the traversal is realigned: the position
    // only follows the text reflow (a line here or there), never a jump to an anchor.
    expect(Math.abs((await settledScrollY(page)) - restored)).toBeLessThan(60);
    expect(await offsetFromAnchor(page, 'kuala-lumpur')).not.toBe(0);
    await expect(page).toHaveURL(/#perak$/);
  });

  test('scrolling by hand before the fonts arrive is never overridden', async ({ page }) => {
    const release = await holdFonts(page);
    await openStory(page, '#perak');
    await expect.poll(() => offsetFromAnchor(page, 'perak')).toBe(0);
    await page.mouse.move(384, 512);
    const start = await page.evaluate(() => window.scrollY);
    await page.mouse.wheel(0, 400);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(start + 300);
    const scrolled = await settledScrollY(page);
    release();
    await fontsSettled(page);
    // No scroll back to the chapter's anchor: the reader stays where they scrolled to.
    expect(Math.abs((await settledScrollY(page)) - scrolled)).toBeLessThan(60);
    expect(await offsetFromAnchor(page, 'perak')).toBeLessThan(-300);
  });
});
