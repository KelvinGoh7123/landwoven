/**
 * The opening, "The First Thread" (Phase 6): at the standard text size, the wordmark, the
 * tagline, the strand artwork and the call to explore are all on the first screen, clear
 * of the sticky header and the bottom chapter bar; the call to explore is a plain link to
 * Penang that keeps hash, focus and history behaviour.
 */
import type { Page } from '@playwright/test';
import { expect, openStory, test } from './fixtures.ts';

/** The first screen's visible band: below the header, above the bottom chapter bar. */
async function firstScreen(page: Page) {
  return page.evaluate(() => {
    const box = (el: Element | null) => el?.getBoundingClientRect();
    const header = box(document.querySelector('header'))!;
    const rail = document.querySelector('.chapter-rail');
    // The rail is a bottom bar below lg; from lg it is a vertical rail at the right edge.
    const railBox = box(rail);
    const bottom = railBox && railBox.width >= innerWidth - 1 ? railBox.top : innerHeight;
    const parts = ['.hero__title', '.hero__tagline', '.first-thread', '.hero__begin'].map(
      (selector) => {
        const b = box(document.querySelector(selector))!;
        return { selector, inside: b.top >= header.bottom - 1 && b.bottom <= bottom + 1 };
      },
    );
    return parts.filter(({ inside }) => !inside).map(({ selector }) => selector);
  });
}

for (const { name, viewport } of [
  { name: 'desktop 1440×900', viewport: { width: 1440, height: 900 } },
  { name: 'mobile 390×844', viewport: { width: 390, height: 844 } },
  { name: 'mobile 320×568', viewport: { width: 320, height: 568 } },
]) {
  test(`${name}: the opening and its call to explore fit the first screen`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openStory(page);
    await expect(page.locator('html')).toHaveAttribute('data-palette', 'opening');
    expect(await firstScreen(page), 'parts of the opening off the first screen').toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });
}

test('the call to explore is a plain link: hash, focus, palette and history', async ({ page }) => {
  await openStory(page);
  const art = page.locator('svg.first-thread');
  await expect(art).toHaveAttribute('aria-hidden', 'true');
  await expect(art.locator('a, [tabindex]')).toHaveCount(0);

  const cta = page.getByRole('link', { name: 'Explore the Stories' });
  await expect(cta).toHaveAttribute('href', '#penang');
  await cta.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#penang$/);
  await expect(page.locator('#penang')).toBeFocused();
  await expect(page.locator('html')).toHaveAttribute('data-chapter', 'penang');
  await expect(page.locator('html')).not.toHaveAttribute('data-palette', /./);

  await page.goBack();
  await expect(page).not.toHaveURL(/#penang$/);
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'opening');
});

test.describe('mobile (390px)', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('the Stage stays out of the opening and returns in Penang', async ({ page }) => {
    await openStory(page);
    // The canvas is lazy: wait until the Stage has mounted it (or its fallback).
    await expect(page.getByTestId('stage')).toHaveAttribute('data-state', /^(ready|fallback)$/);
    const stageOpacity = () =>
      page.evaluate(() =>
        Number(
          getComputedStyle(document.querySelector('.stage__canvas, .stage__fallback')!).opacity,
        ),
      );
    // Only the hero's own strand artwork is visible in the opening.
    expect(await stageOpacity()).toBe(0);
    await expect(page.locator('svg.first-thread')).toBeVisible();

    await page.getByRole('link', { name: 'Explore the Stories' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-chapter', 'penang');
    await expect.poll(stageOpacity, { timeout: 5000 }).toBe(1);
  });
});

/*
 * Wide screens (Phase 6, thread continuity): the hero's woven thread is the only thread on
 * the first screen; the 3D thread emerges as the hero scrolls away, runs through the
 * chapters, and yields to the epilogue's Woven Memory motif as it rises into view (so it
 * never runs beside the closing knot or the footer), returning on the way back. Both
 * handovers follow the scroll position (CSS scroll-driven animations).
 */
test('1440px: the 3D thread takes over from the opening and yields to the epilogue', async ({
  page,
}) => {
  await openStory(page);
  await expect(page.getByTestId('stage')).toHaveAttribute('data-state', 'ready');
  const canvasOpacity = () =>
    page.evaluate(() =>
      Number(getComputedStyle(document.querySelector('.stage__canvas')!).opacity),
    );
  const scrollToEl = (selector: string, block: ScrollLogicalPosition) =>
    page.evaluate(
      ([selector, block]) =>
        document.querySelector(selector)!.scrollIntoView({ behavior: 'instant', block }),
      [selector, block] as const,
    );
  await expect.poll(canvasOpacity).toBe(0);

  await scrollToEl('#penang', 'start');
  await expect(page.locator('html')).toHaveAttribute('data-chapter', 'penang');
  await expect.poll(canvasOpacity).toBe(1);

  // The epilogue's title is current, the motif still below: the 3D thread is still there.
  await scrollToEl('#epilogue-title', 'center');
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'epilogue');
  await expect.poll(canvasOpacity).toBe(1);

  await scrollToEl('.epilogue__memories', 'start');
  await expect.poll(canvasOpacity).toBe(0);
  await page.locator('footer').scrollIntoViewIfNeeded();
  await expect.poll(canvasOpacity).toBe(0);

  await scrollToEl('#kuala-lumpur', 'start');
  await expect(page.locator('html')).toHaveAttribute('data-chapter', 'kuala-lumpur');
  await expect.poll(canvasOpacity).toBe(1);

  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await expect.poll(canvasOpacity).toBe(0);
});

test('opening → Penang: header and page background change in step at every frame', async ({
  page,
}) => {
  await openStory(page);
  const mismatches = await page.evaluate(async () => {
    const root = document.documentElement;
    const header = document.querySelector('header')!;
    (document.querySelector('.hero__begin') as HTMLElement).click();
    const found: string[] = [];
    const end = performance.now() + 1200; // > --dur-slow
    while (performance.now() < end) {
      const page = getComputedStyle(root).backgroundColor;
      const bar = getComputedStyle(header).backgroundColor;
      if (root.dataset.chapter === 'penang' && page !== bar) found.push(`${page} vs ${bar}`);
      await new Promise(requestAnimationFrame);
    }
    return found;
  });
  expect(mismatches, 'frames where the header and page backgrounds differ').toEqual([]);
  await expect(page.locator('html')).toHaveAttribute('data-chapter', 'penang');
});
