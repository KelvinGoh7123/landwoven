/**
 * Editorial reveals (Phase 6E): chapter titles and story-beat headings make a once-only
 * entrance the first time they are seen, and nothing in view is ever left hidden: after a
 * normal scroll, a chapter link, Back/Forward, rapid scrolling or a deep link. Reduced
 * motion and a missing IntersectionObserver show everything from the start.
 */
import type { Page } from '@playwright/test';
import { expect, openStory, test } from './fixtures.ts';

const PARTS =
  '.chapter-title__numeral-glyphs, .chapter-title__place, .chapter-title__word-inner, .chapter-title__rule, .beat__eyebrow, .beat__heading';

/** Animated parts inside the visible band that are still hidden and not mid-entrance. */
function hiddenInView(page: Page) {
  return page.evaluate((parts) => {
    const header = document.querySelector('.site-header')!.getBoundingClientRect();
    const rail = document.querySelector('.chapter-rail')!.getBoundingClientRect();
    const bar = rail.width >= innerWidth - 1 && rail.top > innerHeight / 2;
    const bottom = bar ? rail.top : innerHeight;
    return [...document.querySelectorAll(parts)]
      .filter((element) => {
        const box = element.getBoundingClientRect();
        return (
          box.bottom > header.bottom &&
          box.top < bottom &&
          Number(getComputedStyle(element).opacity) < 0.99 &&
          !element.closest('[data-revealed="play"]')
        );
      })
      .map((element) => `${element.closest('section')?.id}: ${element.className}`);
  }, PARTS);
}

const revealState = (page: Page, selector: string) =>
  page.locator(selector).first().getAttribute('data-revealed');

/** Reveal entrances currently running (CSS animations only). */
const running = (page: Page) =>
  page.evaluate(
    () =>
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation instanceof CSSAnimation &&
            (animation.effect as KeyframeEffect | null)?.target instanceof Element &&
            ((animation.effect as KeyframeEffect).target as Element).closest('[data-reveal]'),
        ).length,
  );

async function scrollToFraction(page: Page, selector: string, fraction: number) {
  await page
    .locator(selector)
    .first()
    .evaluate((element, f) => {
      window.scrollBy({
        top: element.getBoundingClientRect().top - innerHeight * f,
        behavior: 'instant',
      });
    }, fraction);
}

test.describe('editorial reveals', () => {
  test('a chapter title makes its entrance once, and never replays', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openStory(page);
    await expect(page.locator('html')).toHaveAttribute('data-reveals', 'armed');

    await scrollToFraction(page, '#penang .chapter-title', 0.45);
    await expect(page.locator('#penang .chapter-title')).toHaveAttribute('data-revealed', 'play');
    await expect(page.locator('#penang .chapter-title')).toHaveAttribute('data-revealed', 'done', {
      timeout: 4000,
    });
    expect(await hiddenInView(page)).toEqual([]);

    // Back to the top and down again: it stays done, with nothing running.
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await scrollToFraction(page, '#penang .chapter-title', 0.45);
    await page.waitForTimeout(150);
    expect(await revealState(page, '#penang .chapter-title')).toBe('done');
    expect(await running(page)).toBe(0);
  });

  test('a deep link reveals on arrival; chapters above appear at once', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openStory(page, '#perak');
    await expect.poll(() => revealState(page, '#perak .chapter-title')).toMatch(/^(play|done)$/);
    await expect.poll(() => hiddenInView(page), { timeout: 4000 }).toEqual([]);

    await scrollToFraction(page, '#penang .chapter-title', 0.4);
    await expect.poll(() => revealState(page, '#penang .chapter-title')).toBe('instant');
    await expect.poll(() => hiddenInView(page)).toEqual([]);
  });

  test('chapter links and Back/Forward never leave content hidden in view', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openStory(page);
    const rail = page.getByRole('navigation', { name: 'Chapters' });
    await rail.getByRole('link', { name: /Kuala Lumpur/ }).click();
    await expect(page).toHaveURL(/#kuala-lumpur$/);
    await expect.poll(() => hiddenInView(page), { timeout: 5000 }).toEqual([]);
    await rail.getByRole('link', { name: /Penang/ }).click();
    await expect(page).toHaveURL(/#penang$/);
    await expect.poll(() => hiddenInView(page), { timeout: 5000 }).toEqual([]);

    await page.goBack();
    await expect(page).toHaveURL(/#kuala-lumpur$/);
    await expect.poll(() => hiddenInView(page), { timeout: 5000 }).toEqual([]);
    await page.goForward();
    await expect(page).toHaveURL(/#penang$/);
    await expect.poll(() => hiddenInView(page), { timeout: 5000 }).toEqual([]);
  });

  test('rapid scrolling and jumps never leave a heading hidden in view', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openStory(page);
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    for (const fraction of [0.2, 0.9, 0.35, 0.65, 0.05, 0.5]) {
      for (let i = 0; i < 4; i += 1) {
        const y = await page.evaluate(() => window.scrollY);
        await page.mouse.wheel(0, (fraction * max - y) / 2);
      }
      await expect.poll(() => hiddenInView(page), { timeout: 4000 }).toEqual([]);
    }
    for (const top of [max, Math.round(max * 0.45), 0]) {
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
      await expect.poll(() => hiddenInView(page), { timeout: 4000 }).toEqual([]);
    }
  });

  test('reducing motion during an entrance completes it at once', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openStory(page);
    await scrollToFraction(page, '#penang .chapter-title', 0.45);
    await expect(page.locator('#penang .chapter-title')).toHaveAttribute('data-revealed', 'play');
    await page.getByRole('switch', { name: 'Reduce motion' }).click();
    await expect(page.locator('html')).not.toHaveAttribute('data-reveals', /.*/);
    await expect(page.locator('#penang .chapter-title')).toHaveAttribute('data-revealed', 'done');
    expect(await running(page)).toBe(0);
    expect(await hiddenInView(page)).toEqual([]);
  });

  test.describe('reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });
    test('shows every heading from the start, without arming', async ({ page }) => {
      await openStory(page, '#kuala-lumpur');
      await expect(page.locator('html')).not.toHaveAttribute('data-reveals', /.*/);
      const hidden = await page.evaluate(
        (parts) =>
          [...document.querySelectorAll(parts)].filter(
            (element) => getComputedStyle(element).opacity !== '1',
          ).length,
        PARTS,
      );
      expect(hidden).toBe(0);
    });
  });

  test('without IntersectionObserver nothing is hidden', async ({ page }) => {
    await page.addInitScript(() => {
      // @ts-expect-error simulating a browser without IntersectionObserver
      delete window.IntersectionObserver;
    });
    await openStory(page);
    await expect(page.locator('html')).not.toHaveAttribute('data-reveals', /.*/);
    const hidden = await page.evaluate(
      (parts) =>
        [...document.querySelectorAll(parts)].filter(
          (element) => getComputedStyle(element).opacity !== '1',
        ).length,
      PARTS,
    );
    expect(hidden).toBe(0);
  });
});
