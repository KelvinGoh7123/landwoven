/**
 * Adaptive navigation (Phase 8C.5B). Below 64rem wide and 34rem tall (a phone on its side,
 * or enlarged text: rem in a media query follows the browser's text-size setting, which
 * Page.setFontSizes changes exactly as the reader's own setting does), the header scrolls
 * away with the page and one slim, labelled chapter control replaces the three-chapter
 * bar. It opens a contents panel above it. Elsewhere the header and bar are as before,
 * sized by their content.
 */
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, openStory, settleAnimations, test } from './fixtures.ts';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function setTextSize(page: Page, standard: number) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.enable');
  await cdp.send('Page.setFontSizes', {
    fontSizes: { standard, fixed: Math.round((standard * 13) / 16) },
  });
}

const contents = (page: Page) => page.getByRole('navigation', { name: 'Contents' });
const trigger = (page: Page) => contents(page).getByRole('button', { name: /, Chapters$/ });

/** The chrome as rendered: what is shown, how tall, and the band left for reading. */
function chrome(page: Page) {
  return page.evaluate(() => {
    const shown = (s: string) => {
      const el = document.querySelector(s);
      return (
        !!el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().height > 0
      );
    };
    const header = document.querySelector('.site-header')!;
    const position = getComputedStyle(header).position;
    const bar = ['.chapter-index', '.chapter-rail'].find(shown);
    const barTop = bar ? document.querySelector(bar)!.getBoundingClientRect().top : innerHeight;
    const headerBottom = position === 'sticky' ? header.getBoundingClientRect().bottom : 0;
    return {
      compact: matchMedia('(width < 64rem) and (height < 34rem)').matches,
      position,
      primary: shown('.site-header__nav'),
      rail: shown('.chapter-rail'),
      index: shown('.chapter-index'),
      headerRow: document.querySelector('.site-header__inner')!.getBoundingClientRect().height,
      railRow: shown('.chapter-rail')
        ? document.querySelector('.chapter-rail__list')!.getBoundingClientRect().height
        : null,
      band: barTop - Math.max(0, headerBottom),
      overflow: document.documentElement.scrollWidth - innerWidth,
      switches: [...document.querySelectorAll('.motion-toggle')].filter(
        (el) => el.getBoundingClientRect().height > 0,
      ).length,
    };
  });
}

/** Scrolls into a chapter's reading (header scrolled away) and returns the chrome. */
async function readingState(page: Page) {
  await openStory(page, '#perak');
  await page.evaluate(() => window.scrollBy({ top: innerHeight, behavior: 'instant' }));
  await settleAnimations(page);
  return chrome(page);
}

test.describe('ordinary navigation is unchanged', () => {
  for (const [width, height] of [
    [320, 568],
    [360, 740],
    [390, 844],
    [430, 932],
    [768, 1024],
  ] as const) {
    test(`${width}×${height}: sticky header and the three-chapter bar, 64px rows`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const c = await readingState(page);
      expect(c).toMatchObject({ compact: false, position: 'sticky', rail: true, index: false });
      expect(c.primary).toBe(false);
      // Content-sized, and as before at the standard text size.
      expect(c.headerRow).toBe(64);
      expect(c.railRow).toBe(64);
      expect(c.switches).toBe(1);
      expect(c.overflow).toBe(0);
    });
  }

  test('1440×900: the header holds the chapters; no bar, no compact control', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const c = await readingState(page);
    expect(c).toMatchObject({ compact: false, position: 'sticky', primary: true, rail: false });
    expect(c.index).toBe(false);
    expect(c.headerRow).toBe(64);
    expect(c.switches).toBe(1);
  });
});

for (const { name, width, height, text } of [
  { name: '844×390', width: 844, height: 390, text: 16 },
  { name: '844×390, 200% text', width: 844, height: 390, text: 32 },
  { name: '390×844, 200% text', width: 390, height: 844, text: 32 },
  { name: '1440×900, 200% text', width: 1440, height: 900, text: 32 },
]) {
  test(`${name}: compact navigation leaves at least 300px for reading`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    if (text !== 16) await setTextSize(page, text);
    const c = await readingState(page);
    expect(c).toMatchObject({ compact: true, position: 'relative', rail: false, index: true });
    expect(c.primary).toBe(false);
    expect(c.band).toBeGreaterThanOrEqual(300);
    expect(c.overflow).toBe(0);
    // One Motion control on the page, inside the closed panel: none shown until it opens.
    expect(c.switches).toBe(0);
    await expect(trigger(page)).toHaveAccessibleName('02 Perak, Chapters');
    await expect(trigger(page)).toBeInViewport({ ratio: 1 });
    // A chapter link lands the chapter at the top edge (nothing is pinned above it).
    await page.evaluate(() => {
      location.hash = '#kuala-lumpur';
    });
    await expect
      .poll(() =>
        page.evaluate(() => document.getElementById('kuala-lumpur')!.getBoundingClientRect().top),
      )
      .toBeGreaterThanOrEqual(-1);
    await expect(trigger(page)).toHaveAccessibleName('03 Kuala Lumpur, Chapters');
  });
}

test.describe('844×390 compact navigation', () => {
  test.use({ viewport: { width: 844, height: 390 } });

  test('names the opening and the volume outside the chapters', async ({ page }) => {
    await openStory(page);
    await expect(trigger(page)).toHaveAccessibleName('Opening, Chapters');
    await openStory(page, '#colophon');
    await expect(trigger(page)).toHaveAccessibleName('Volume 01, Chapters');
  });

  test('keyboard: Enter opens, arrows move, a chapter is followed with focus and history', async ({
    page,
  }) => {
    await openStory(page, '#penang');
    await trigger(page).focus();
    await page.keyboard.press('Enter');
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Tab');
    await expect(contents(page).getByRole('link', { name: 'Opening' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    const perak = contents(page).getByRole('link', { name: /Chapter 02 Perak/ });
    await expect(perak).toBeFocused();
    await expect(perak).not.toHaveCSS('outline-style', 'none');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#perak$/);
    await expect(page.locator('#perak')).toBeFocused();
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger(page)).toHaveAccessibleName('02 Perak, Chapters');

    await page.goBack();
    await expect(page).toHaveURL(/#penang$/);
    await expect(trigger(page)).toHaveAccessibleName('01 Penang, Chapters');
    await page.goForward();
    await expect(page).toHaveURL(/#perak$/);
    await expect(trigger(page)).toHaveAccessibleName('02 Perak, Chapters');
  });

  test('Escape closes and returns focus; Tab past the end closes; nothing hidden is focusable', async ({
    page,
  }) => {
    await openStory(page, '#penang');
    const panelLinks = contents(page).locator(
      '.chapter-index__panel a, .chapter-index__panel button',
    );
    await expect(panelLinks).toHaveCount(6);
    for (const el of await panelLinks.all()) await expect(el).toBeHidden();
    await trigger(page).click();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Escape');
    await expect(trigger(page)).toBeFocused();
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');

    await page.keyboard.press('Enter');
    for (let i = 0; i < 7; i++) await page.keyboard.press('Tab');
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
    expect(await page.evaluate(() => !!document.activeElement?.closest('.chapter-index'))).toBe(
      false,
    );
  });

  test('the panel stays on screen above the bar, every row at least 48px', async ({ page }) => {
    await openStory(page, '#perak');
    await trigger(page).click();
    // Where the panel rests: it rises 8px into place as it fades in (index-rise).
    await settleAnimations(page);
    const m = await page.evaluate(() => {
      const panel = document.querySelector('.chapter-index__panel')!.getBoundingClientRect();
      const bar = document.querySelector('.chapter-index__bar')!.getBoundingClientRect();
      const rows = [...document.querySelectorAll('.chapter-index__item')].map(
        (el) => el.getBoundingClientRect().height,
      );
      return { top: panel.top, bottom: panel.bottom, barTop: bar.top, rows };
    });
    expect(m.top).toBeGreaterThanOrEqual(0);
    expect(m.bottom).toBeLessThanOrEqual(m.barTop + 1);
    expect(Math.min(...m.rows)).toBeGreaterThanOrEqual(48);
    expect(await chrome(page)).toMatchObject({ overflow: 0, switches: 1 });
  });

  test('axe: no WCAG A/AA violations with the panel closed and open', async ({ page }) => {
    await openStory(page, '#perak');
    await settleAnimations(page);
    const scan = async () =>
      (await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze()).violations.map((v) => ({
        rule: v.id,
        targets: v.nodes.map((n) => n.target.join(' ')),
      }));
    expect(await scan()).toEqual([]);
    await trigger(page).click();
    await settleAnimations(page);
    expect(await scan()).toEqual([]);
  });

  test('the Motion toggle in the panel is the shared, remembered preference', async ({ page }) => {
    await openStory(page, '#perak');
    await trigger(page).click();
    const toggle = contents(page).getByRole('switch', { name: 'Reduce motion' });
    const before = await toggle.getAttribute('aria-checked');
    await toggle.click();
    const after = before === 'true' ? 'false' : 'true';
    await expect(toggle).toHaveAttribute('aria-checked', after);
    await expect(page.locator('html')).toHaveAttribute(
      'data-motion',
      after === 'true' ? 'reduced' : 'full',
    );
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute(
      'data-motion',
      after === 'true' ? 'reduced' : 'full',
    );
  });

  test.describe('reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });
    test('the panel opens at once, with no animation', async ({ page }) => {
      await openStory(page, '#perak');
      await trigger(page).click();
      const running = await page.evaluate(
        () =>
          document
            .querySelector('.chapter-index__panel')!
            .getAnimations({ subtree: true })
            .filter((a) => a.playState === 'running').length,
      );
      expect(running).toBe(0);
      expect(
        await page.evaluate(() =>
          Number(getComputedStyle(document.querySelector('.chapter-index__panel')!).opacity),
        ),
      ).toBe(1);
    });
  });
});

/*
 * At 844×390 the open panel fills the reading band (its contents are taller than it), so
 * there is nothing outside it to press: it closes from its button, Escape, or a choice. A
 * slightly taller compact screen leaves room above the panel for the outside press.
 */
test.describe('touch', () => {
  test.use({ viewport: { width: 900, height: 520 }, isMobile: true, hasTouch: true });

  test('a tap opens the panel, a tap on a chapter follows it, a tap outside closes', async ({
    page,
  }) => {
    await openStory(page, '#penang');
    await trigger(page).tap();
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
    await contents(page)
      .getByRole('link', { name: /Chapter 03 Kuala Lumpur/ })
      .tap();
    await expect(page).toHaveURL(/#kuala-lumpur$/);
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
    await trigger(page).tap();
    const panelTop = await page.evaluate(
      () => document.querySelector('.chapter-index__panel')!.getBoundingClientRect().top,
    );
    expect(panelTop).toBeGreaterThan(40);
    await page.touchscreen.tap(20, 20);
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(page).toHaveURL(/#kuala-lumpur$/);
  });
});

test('across the threshold: rotation and text size switch modes and keep focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openStory(page, '#perak');
  expect(await chrome(page)).toMatchObject({ compact: false, rail: true, index: false });
  // Focus on the bar, then turn the phone: focus moves to the control that replaced it.
  const railPerak = page
    .getByRole('navigation', { name: 'Chapters' })
    .getByRole('link', { name: 'Chapter 02 Perak' });
  await railPerak.focus();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(async () => (await chrome(page)).compact).toBe(true);
  await expect(trigger(page)).toBeFocused();
  // Open, focus inside, and turn back: the panel closes, focus returns to the bar.
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(async () => (await chrome(page)).rail).toBe(true);
  await expect(railPerak).toBeFocused();
  // Not shown in this mode (display: none), so found by class rather than by role.
  await expect(page.locator('.chapter-index__trigger')).toHaveAttribute('aria-expanded', 'false');
  // Enlarging the text on the portrait phone enters compact mode too.
  await setTextSize(page, 32);
  await expect.poll(async () => (await chrome(page)).compact).toBe(true);
  expect(await chrome(page)).toMatchObject({ rail: false, index: true, overflow: 0 });
});
