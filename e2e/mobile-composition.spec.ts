/**
 * Mobile cinematic composition (Phase 6F): on portrait screens below 64rem each chapter
 * opening is composed as one frame (title, a clear window for the establishing view, the
 * introduction). Landscape, desktop, enlarged text and pages without WebGL keep the
 * ordinary opening, with no empty space.
 */
import type { Page } from '@playwright/test';
import { expect, openStory, chapterLink, test } from './fixtures.ts';

const CHAPTERS = ['penang', 'perak', 'kuala-lumpur'] as const;
/** The ordinary gap between the title block and the introduction (--space-6). */
const ORDINARY_GAP = 32;

/** Space between the chapter title block and its introduction, in CSS px. */
function openingGap(page: Page, id: string) {
  return page.evaluate((chapter) => {
    const section = document.getElementById(chapter)!;
    const title = section.querySelector('.chapter-title')!.getBoundingClientRect();
    const lede = section.querySelector('.chapter-section__lede')!.getBoundingClientRect();
    return Math.round(lede.top - title.bottom);
  }, id);
}

const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

function withoutWebGL(page: Page) {
  return page.addInitScript(() => {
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
}

test.describe('portrait phones', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('each chapter opens on a clear window between its title and introduction', async ({
    page,
  }) => {
    await openStory(page);
    await expect(page.getByTestId('stage')).not.toHaveAttribute('data-state', 'fallback');
    for (const id of CHAPTERS) {
      expect(await openingGap(page, id)).toBeGreaterThanOrEqual(160);
    }
    // A chapter link lands on the composed opening: the title at the top, the
    // introduction starting within the first screen, above the chapter bar.
    await chapterLink(page, 'Chapter 02 Perak').click();
    await expect(page).toHaveURL(/#perak$/);
    await expect
      .poll(() =>
        page.evaluate(() => {
          const title = document.querySelector('#perak .chapter-title')!.getBoundingClientRect();
          const lede = document
            .querySelector('#perak .chapter-section__lede')!
            .getBoundingClientRect();
          const bar = document.querySelector('.chapter-rail')!.getBoundingClientRect();
          return title.top < 200 && lede.top < bar.top;
        }),
      )
      .toBe(true);
    expect(await sideways(page)).toBe(0);
  });

  test('without WebGL the opening keeps its ordinary flow, with no empty window', async ({
    page,
  }) => {
    await withoutWebGL(page);
    await openStory(page);
    await expect(page.getByTestId('stage')).toHaveAttribute('data-state', 'fallback');
    for (const id of CHAPTERS) expect(await openingGap(page, id)).toBe(ORDINARY_GAP);
  });

  test.describe('reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });
    test('keeps the composed opening, shown at once', async ({ page }) => {
      await openStory(page, '#kuala-lumpur');
      await expect(page.locator('html')).not.toHaveAttribute('data-reveals', /.*/);
      expect(await openingGap(page, 'kuala-lumpur')).toBeGreaterThanOrEqual(160);
    });
  });

  test('turning to landscape and back restores each layout, without sideways scroll', async ({
    page,
  }) => {
    await openStory(page, '#penang');
    expect(await openingGap(page, 'penang')).toBeGreaterThanOrEqual(160);
    // Let the photographs finish loading first: a resize mid-download makes the browser
    // abort and re-request them for the new size, which the error fixture would report.
    await page.waitForLoadState('networkidle');
    await page.setViewportSize({ width: 844, height: 390 });
    await expect.poll(() => openingGap(page, 'penang')).toBe(ORDINARY_GAP);
    expect(await sideways(page)).toBe(0);
    await page.waitForLoadState('networkidle');
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => openingGap(page, 'penang')).toBeGreaterThanOrEqual(160);
    expect(await sideways(page)).toBe(0);
  });
});

test.describe('enlarged text on phones', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('200% text keeps the ordinary opening and its gap', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Browser text size is set through Chromium (CDP)');
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Page.enable');
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
    await openStory(page);
    for (const id of CHAPTERS) expect(await openingGap(page, id)).toBe(2 * ORDINARY_GAP);
    expect(await sideways(page)).toBe(0);
  });
});

test.describe('desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('keeps the ordinary opening', async ({ page }) => {
    await openStory(page);
    for (const id of CHAPTERS) expect(await openingGap(page, id)).toBe(ORDINARY_GAP);
  });
});
