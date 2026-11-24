/**
 * Phase 8A documentary exhibits: each chapter's photograph among its beats (Penang's
 * portrait, Perak's evidence plate, Kuala Lumpur's panorama), loaded lazily with its
 * space reserved, and Penang's optional "Look closer", by keyboard and by touch, keeping
 * focus and the reading position, at every width and with enlarged text.
 */
import type { Page } from '@playwright/test';
import { expect, openStory, test } from './fixtures.ts';

const EXHIBITS = [
  { id: 'photo-penang-five-foot-way', file: 'penang-five-foot-way', after: 'penang-shophouse-row' },
  { id: 'photo-perak-gua-kajang', file: 'perak-gua-kajang', after: 'perak-caves' },
  {
    id: 'photo-kuala-lumpur-skyline-2023',
    file: 'kuala-lumpur-skyline-2023',
    after: 'kl-ascent',
  },
];

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

/** The page scrolls smoothly (CSS scroll-behavior): wait until it has come to rest. */
async function settledScroll(page: Page): Promise<number> {
  let last = Number.NaN;
  await expect
    .poll(async () => {
      const now = await page.evaluate(() => scrollY);
      const still = now === last;
      last = now;
      return still;
    })
    .toBe(true);
  return last;
}

async function setTextSize(page: Page, standard: number) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.enable');
  await cdp.send('Page.setFontSizes', {
    fontSizes: { standard, fixed: Math.round((standard * 13) / 16) },
  });
}

test('each exhibit follows its beat, labelled, and loads only as it nears, without a shift', async ({
  page,
}) => {
  const requested: string[] = [];
  page.on('request', (r) => requested.push(r.url()));
  await openStory(page);
  for (const { id, file, after } of EXHIBITS) {
    const figure = page.locator(`#${id}`);
    // Not requested before it nears the viewport.
    expect(requested.filter((url) => url.includes(file))).toHaveLength(0);
    await expect(figure).toHaveClass(/plate--exhibit/);
    expect(await figure.evaluate((el) => el.previousElementSibling?.querySelector('h3')?.id)).toBe(
      `${after}-heading`,
    );
    // Its height is reserved before the image arrives, so nothing moves when it does.
    const reserved = (await figure.boundingBox())!.height;
    await figure.scrollIntoViewIfNeeded();
    const image = figure.locator('img');
    await expect(image).toHaveAttribute('loading', 'lazy');
    await expect(image).toHaveAttribute('decoding', 'async');
    await expect
      .poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth))
      .toBeGreaterThan(0);
    expect(Math.abs((await figure.boundingBox())!.height - reserved)).toBeLessThan(1);
    // Labelled as the real photograph it is, and credited.
    await expect(figure.locator('.plate__kind')).toHaveText('· Documentary photograph');
    await expect(figure.locator('.plate__credit')).toContainText('Photo:');
  }
});

test('Look closer: keyboard opens and closes it, focus and the reading position stay', async ({
  page,
}) => {
  await openStory(page);
  const figure = page.locator('#photo-penang-five-foot-way');
  const button = figure.getByRole('button', { name: 'Look closer' });
  await button.scrollIntoViewIfNeeded();
  await button.focus();
  const before = await settledScroll(page);
  const at = (await button.boundingBox())!.y;
  await page.keyboard.press('Enter');
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(button).toBeFocused();
  const list = page.getByRole('list', { name: 'Look closer' });
  await expect(list).toBeVisible();
  await expect(list.getByRole('listitem')).toHaveCount(5);
  // The markers sit on the photograph, inside its frame.
  const frame = (await figure.locator('.plate__frame').boundingBox())!;
  for (const marker of await figure.locator('.plate__marker').all()) {
    const box = (await marker.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(frame.x);
    expect(box.x + box.width).toBeLessThanOrEqual(frame.x + frame.width);
    expect(box.y).toBeGreaterThanOrEqual(frame.y);
    expect(box.y + box.height).toBeLessThanOrEqual(frame.y + frame.height);
  }
  expect(await page.evaluate(() => scrollY)).toBe(before);
  expect((await button.boundingBox())!.y).toBe(at);
  await page.keyboard.press('Escape');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(button).toBeFocused();
  await expect(list).toBeHidden();
  await expect(figure.locator('.plate__marker')).toHaveCount(0);
});

test('Look closer works by touch on a phone, with no sideways scroll at 390 or 320', async ({
  browser,
}) => {
  for (const width of [390, 320]) {
    const context = await browser.newContext({
      viewport: { width, height: 740 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    await openStory(page);
    const button = page.getByRole('button', { name: 'Look closer' });
    await button.scrollIntoViewIfNeeded();
    await button.tap();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('list', { name: 'Look closer' })).toBeVisible();
    expect(await overflow(page)).toBe(0);
    await button.tap();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await context.close();
  }
});

test('200% text: the exhibits and the open details never scroll sideways', async ({ browser }) => {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    await setTextSize(page, 32);
    await openStory(page);
    const button = page.getByRole('button', { name: 'Look closer' });
    await button.scrollIntoViewIfNeeded();
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    for (const { id } of EXHIBITS) await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    expect(await overflow(page)).toBe(0);
    // Nothing in a chapter reaches past the right edge.
    const wide = await page.evaluate(() =>
      [...document.querySelectorAll('.chapter-section *')]
        .filter((el) => el.getBoundingClientRect().right > innerWidth + 0.5)
        .filter((el) => !el.closest('[aria-hidden="true"]'))
        .map((el) => el.className.toString() || el.tagName),
    );
    expect(wide).toEqual([]);
    await page.close();
  }
});

test('reduced motion: the details open at once, with nothing animated', async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  await openStory(page);
  const button = page.getByRole('button', { name: 'Look closer' });
  await button.scrollIntoViewIfNeeded();
  await button.click();
  await expect(page.locator('.plate__marker')).toHaveCount(5);
  expect(
    await page.evaluate(
      () =>
        [...document.querySelectorAll('.plate__markers, .plate__marker, .plate__legend')].flatMap(
          (el) => el.getAnimations(),
        ).length,
    ),
  ).toBe(0);
  await page.close();
});

test('the Stage stays idle beside an open exhibit: nothing is drawn while still', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const counter = window as unknown as { __draws: number };
    counter.__draws = 0;
    const proto = WebGL2RenderingContext.prototype;
    for (const name of ['drawElements', 'drawArrays'] as const) {
      const draw = proto[name] as (...args: unknown[]) => void;
      Object.defineProperty(proto, name, {
        value(this: WebGL2RenderingContext, ...args: unknown[]) {
          counter.__draws += 1;
          return draw.apply(this, args);
        },
      });
    }
  });
  const draws = () => page.evaluate(() => (window as unknown as { __draws: number }).__draws);
  await page.goto('./?quality=high');
  await expect(page.getByTestId('stage')).toHaveAttribute('data-state', /^(ready|fallback)$/);
  test.skip(
    (await page.getByTestId('stage').getAttribute('data-state')) !== 'ready',
    'needs WebGL',
  );
  const button = page.getByRole('button', { name: 'Look closer' });
  await button.scrollIntoViewIfNeeded();
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await settledScroll(page);
  await page.waitForTimeout(1500);
  const settled = await draws();
  expect(settled).toBeGreaterThan(0);
  await page.waitForTimeout(1500);
  expect(await draws()).toBe(settled);
});
