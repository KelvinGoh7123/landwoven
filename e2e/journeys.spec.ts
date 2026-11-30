/**
 * Critical user journeys in real Chromium against the production preview.
 * Unit tests (Vitest) cover component contracts; these cover what jsdom cannot:
 * real layout, scrolling, focus rendering, history and media preferences.
 */
import { expect, openStory, chapterLink, test } from './fixtures.ts';

test('loads the production page under /landwoven/ with every story section and its fonts', async ({
  page,
}) => {
  await openStory(page);
  await expect(page).toHaveURL(/\/landwoven\/$/);
  await expect(page).toHaveTitle('LANDWOVEN. Every Land Has a Story.');
  await expect(page.getByRole('heading', { level: 1, name: 'Landwoven.' })).toBeVisible();

  const regions = page.getByRole('main').getByRole('region');
  // Five story sections, and the colophon (sources and image credits) inside the epilogue
  // with its four parts: colophon-sources, -photography, -creation and -project.
  await expect(regions).toHaveCount(10);
  for (const id of ['hero', 'penang', 'perak', 'kuala-lumpur', 'epilogue']) {
    await expect(page.locator(`main > section#${id}`)).toHaveCount(1);
  }
  await expect(page.locator('main > section#epilogue section#colophon')).toHaveCount(1);

  // Self-hosted fonts actually load (none in the "error" state).
  const failedFonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((font) => font.status === 'error').map((f) => f.family);
  });
  expect(failedFonts).toEqual([]);
  // Console errors, page errors and HTTP ≥ 400 responses fail via the shared fixture.
});

test('chapter links update the hash, focus and active chapter, and follow back/forward', async ({
  page,
}) => {
  await openStory(page);
  const primary = page.getByRole('navigation', { name: 'Primary' });

  await primary.getByRole('link', { name: 'Chapter 02 Perak' }).click();
  await expect(page).toHaveURL(/\/landwoven\/#perak$/);
  await expect(page.locator('#perak')).toBeFocused();
  await expect(page.locator('#perak h2')).toBeInViewport();
  await expect(chapterLink(page, 'Chapter 02 Perak')).toHaveAttribute('aria-current', 'step');

  await primary.getByRole('link', { name: 'Chapter 03 Kuala Lumpur' }).click();
  await expect(page).toHaveURL(/#kuala-lumpur$/);
  await expect(chapterLink(page, 'Chapter 03 Kuala Lumpur')).toHaveAttribute(
    'aria-current',
    'step',
  );
  // Header, rail and the compact chapter index (Phase 8C.5B; its panel is closed and only
  // one of the three navigations is ever shown): each marks the same, single chapter.
  const marked = page.locator('[aria-current="step"]');
  await expect(marked).toHaveCount(3);
  for (const link of await marked.all()) await expect(link).toContainText('Kuala Lumpur');
  // aria-current updates on hashchange, before the smooth scroll ends. Wait until the
  // chapter has settled at its anchor so Back can't interrupt the scroll mid-way.
  await expect
    .poll(() =>
      page.evaluate(() => {
        const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
        const top = document.getElementById('kuala-lumpur')?.getBoundingClientRect().top ?? NaN;
        return Math.round(top - padding) || 0; // a sub-pixel offset can round to -0
      }),
    )
    .toBe(0);

  await page.goBack();
  await expect(page).toHaveURL(/#perak$/);
  await expect(chapterLink(page, 'Chapter 02 Perak')).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('#perak h2')).toBeInViewport();

  await page.goForward();
  await expect(page).toHaveURL(/#kuala-lumpur$/);
  await expect(chapterLink(page, 'Chapter 03 Kuala Lumpur')).toHaveAttribute(
    'aria-current',
    'step',
  );
});

test('keyboard: skip link, logical Tab order, header chapters and visible focus', async ({
  page,
}) => {
  await openStory(page);
  const focusedName = () =>
    page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      return (el.getAttribute('aria-label') ?? el.textContent ?? '').replace(/\s+/g, ' ').trim();
    });
  const outline = () =>
    page.evaluate(() => {
      const style = getComputedStyle(document.activeElement as HTMLElement);
      return `${style.outlineStyle} ${style.outlineWidth}`;
    });

  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to story' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  expect(await outline()).toBe('solid 2px');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();

  // From the top: header, the chapters, motion switch, then the opening's three portals
  // (Phase 8D.1; whole photographic portals since 8D.1B) and its call to begin.
  // From 64rem the header's list is the only chapter navigation (no rail, Phase 6I.5).
  await page.locator('body').focus();
  await openStory(page);
  const order: string[] = [];
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('Tab');
    order.push(await focusedName());
  }
  expect(order).toEqual([
    'Skip to story',
    'Landwoven. Back to the start',
    'Chapter 01 Penang',
    'Chapter 02 Perak',
    'Chapter 03 Kuala Lumpur',
    'Reduce motion',
    '01 Penang The Streets of Memory',
    '02 Perak The Echoes of Time',
    '03 Kuala Lumpur Between Two Worlds',
    'Begin the Journey',
  ]);
  await expect(page.getByRole('navigation', { name: 'Chapters' })).toBeHidden();

  await page.keyboard.press('Shift+Tab'); // back past the opening's Kuala Lumpur,
  await page.keyboard.press('Shift+Tab'); // Perak
  await page.keyboard.press('Shift+Tab'); // and Penang (Phase 8D.1)
  await page.keyboard.press('Shift+Tab'); // to the switch
  await page.keyboard.press('Shift+Tab'); // the header's Kuala Lumpur
  await page.keyboard.press('Shift+Tab'); // and Perak
  await expect(chapterLink(page, 'Chapter 02 Perak')).toBeFocused();
  expect(await outline()).toBe('solid 2px');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#perak$/);
  await expect(page.locator('#perak')).toBeFocused();
  await expect(chapterLink(page, 'Chapter 02 Perak')).toHaveAttribute('aria-current', 'step');
});

test('exactly one chapter navigation at every width, with the active chapter marked', async ({
  page,
}) => {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1280, 800],
    [1440, 900],
    [1920, 1080],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('about:blank'); // a fresh load at each width
    await openStory(page, '#kuala-lumpur');
    const header = page.getByRole('navigation', { name: 'Primary' });
    const bar = page.getByRole('navigation', { name: 'Chapters' });
    const visible = [await header.isVisible(), await bar.isVisible()];
    expect(visible, `${width}px`).toEqual(width >= 1024 ? [true, false] : [false, true]);
    await expect(chapterLink(page, 'Chapter 03 Kuala Lumpur')).toHaveAttribute(
      'aria-current',
      'step',
    );
  }
});

test('below 64rem the chapter bar is one Tab stop, moved through with the arrow keys', async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await openStory(page);
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeHidden();
  await chapterLink(page, 'Chapter 01 Penang').focus();
  await page.keyboard.press('ArrowDown');
  await expect(chapterLink(page, 'Chapter 02 Perak')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#perak$/);
  await expect(page.locator('#perak')).toBeFocused();
});

test.describe('mobile (360px)', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

  test('no horizontal overflow; bottom chapter bar navigates and never hides content', async ({
    page,
  }) => {
    await openStory(page);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeHidden();

    const bar = page.getByRole('navigation', { name: 'Chapters' });
    const barBox = await bar.boundingBox();
    expect(barBox && Math.round(barBox.y + barBox.height)).toBe(740);
    const barTop = barBox?.y ?? 0;

    await chapterLink(page, 'Chapter 03 Kuala Lumpur').tap();
    await expect(page).toHaveURL(/#kuala-lumpur$/);
    await expect(page.locator('#kuala-lumpur')).toBeFocused();
    // Smooth scroll settles with the heading fully visible between header and bar.
    const heading = page.locator('#kuala-lumpur h2');
    await expect(heading).toBeInViewport({ ratio: 1 });
    await expect
      .poll(async () => {
        const box = await heading.boundingBox();
        return box ? box.y + box.height : Infinity;
      })
      .toBeLessThanOrEqual(barTop);

    // The end of the page sits above the bar, and the last link can receive a tap.
    await page.evaluate(() =>
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }),
    );
    // The footer's last content (its note, after its links) ends above the bar.
    const aboutBox = await page.locator('.site-footer__about').boundingBox();
    expect(aboutBox && aboutBox.y + aboutBox.height).toBeLessThanOrEqual(barTop);
    await page
      .getByRole('contentinfo')
      .getByRole('link', { name: 'Sources and image credits' })
      .tap({ trial: true });
    await page
      .getByRole('contentinfo')
      .getByRole('link', { name: 'Back to the opening' })
      .tap({ trial: true });
    const backToStart = page.getByRole('link', { name: 'Return to the Beginning' });
    await backToStart.scrollIntoViewIfNeeded();
    const linkBox = await backToStart.boundingBox();
    expect(linkBox && linkBox.y + linkBox.height).toBeLessThanOrEqual(barTop);
    await backToStart.tap({ trial: true }); // fails if another element would intercept it
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('follows the OS setting, the override persists across reload, navigation still works', async ({
    page,
  }) => {
    await openStory(page);
    const toggle = page.getByRole('switch', { name: 'Reduce motion' });
    const html = page.locator('html');

    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await expect(html).toHaveAttribute('data-motion', 'reduced');
    await expect(html).toHaveCSS('scroll-behavior', 'auto');

    await chapterLink(page, 'Chapter 01 Penang').click();
    await expect(page).toHaveURL(/#penang$/);
    await expect(page.locator('#penang')).toBeFocused();
    await expect(page.locator('#penang h2')).toBeInViewport(); // instant jump, no smooth scroll

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await expect(html).toHaveCSS('scroll-behavior', 'smooth');

    await page.reload();
    await expect(html).toHaveAttribute('data-motion', 'full');
    await expect(page.getByRole('switch', { name: 'Reduce motion' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });
});

test('palette swaps keep chapter text readable at every frame (regression)', async ({ page }) => {
  await openStory(page);

  /** Clicks a link, then samples text/background contrast each frame for 1.2s (> --dur-slow). */
  const minContrastDuring = (selector: string) =>
    page.evaluate(async (sel) => {
      const lum = (rgb: string) => {
        const [r = 0, g = 0, b = 0] = (rgb.match(/[\d.]+/g) ?? []).map(Number).map((v) => {
          const c = v / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const ratio = (a: string, b: string) => {
        const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number];
        return (hi + 0.05) / (lo + 0.05);
      };
      (document.querySelector(sel) as HTMLElement).click();
      let min = Infinity;
      const end = performance.now() + 1200;
      while (performance.now() < end) {
        const bg = getComputedStyle(document.documentElement).backgroundColor;
        const fg = getComputedStyle(document.querySelector('.beat__body') as Element).color;
        min = Math.min(min, ratio(fg, bg));
        await new Promise(requestAnimationFrame);
      }
      return min;
    }, selector);

  // Light → dark used to cross through ~1.1:1; the opening (ink) → Penang and chapter →
  // chapter are dark → dark and may blend.
  expect(await minContrastDuring('.hero__begin')).toBeGreaterThanOrEqual(4.5);
  await expect(page.locator('html')).toHaveAttribute('data-chapter', 'penang');
  expect(await minContrastDuring('.site-header__nav a[href="#perak"]')).toBeGreaterThanOrEqual(4.5);
  await expect(page.locator('html')).toHaveAttribute('data-chapter', 'perak');
});

test('3D stage loads lazily without blocking the story, and falls back cleanly without WebGL', async ({
  browser,
}) => {
  const stageState = (page: import('@playwright/test').Page) =>
    expect(page.getByTestId('stage')).toHaveAttribute('data-state', /^(ready|fallback)$/);

  // Normal load: the story is usable whatever the stage does; the canvas never takes input.
  const page = await browser.newPage();
  await openStory(page);
  await stageState(page);
  const canvas = page.locator('.stage canvas');
  if ((await page.getByTestId('stage').getAttribute('data-state')) === 'ready') {
    await expect(canvas).toHaveCount(1);
    await expect(canvas).toHaveCSS('pointer-events', 'none');
  }
  await chapterLink(page, 'Chapter 02 Perak').click(); // fails if the canvas intercepts it
  await expect(page.locator('#perak')).toBeFocused();
  await page.close();

  // Simulated no-WebGL: static fallback, and the 3D chunk is never downloaded.
  const noGl = await browser.newPage();
  const chunkRequests: string[] = [];
  noGl.on('request', (r) => r.url().includes('StageCanvas') && chunkRequests.push(r.url()));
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
  await openStory(noGl);
  await expect(noGl.getByTestId('stage')).toHaveAttribute('data-state', 'fallback');
  await expect(noGl.locator('.stage canvas')).toHaveCount(0);
  await expect(noGl.locator('.stage svg')).toHaveCount(1);
  await chapterLink(noGl, 'Chapter 01 Penang').click();
  await expect(noGl.locator('#penang')).toBeFocused();
  expect(chunkRequests).toEqual([]);
  await noGl.close();
});
