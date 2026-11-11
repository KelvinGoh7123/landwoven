/**
 * Cross-chapter viewport stability in Playwright WebKit (run with `npm run test:e2e:webkit`).
 *
 * Opening a discovery closes any discovery open in an earlier chapter. WebKit has no
 * native scroll anchoring, so without the app's own correction the page jumped by the
 * collapsed panel's height (400–590px) and the activated button could leave the viewport.
 * Geometry only: the activated button must stay where the visitor saw it.
 */
import type { Locator, Page } from '@playwright/test';
import { expect, openStory, test } from './fixtures.ts';

const TOLERANCE = 2;

/** Waits until scrolling (including smooth chapter navigation) has stopped. */
async function settle(page: Page) {
  let last = -1;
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
}

/** Puts an element in the middle of the viewport without animation. */
async function centre(page: Page, target: Locator) {
  await target.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await settle(page);
}

const cases = [
  {
    name: 'Perak → Kuala Lumpur at 1440px',
    viewport: { width: 1440, height: 900 },
    from: { chapter: 'perak', title: 'Workshops in stone' },
    to: { chapter: 'kuala-lumpur', place: 'Kuala Lumpur', title: 'Houses that evolve' },
  },
  {
    name: 'Perak → Kuala Lumpur at 360px',
    viewport: { width: 360, height: 740 },
    from: { chapter: 'perak', title: 'Workshops in stone' },
    to: { chapter: 'kuala-lumpur', place: 'Kuala Lumpur', title: 'Keeping a living heritage' },
  },
  {
    name: 'Penang → Perak at 1440px',
    viewport: { width: 1440, height: 900 },
    from: { chapter: 'penang', title: 'Materials of memory' },
    to: { chapter: 'perak', place: 'Perak', title: 'Perak Man' },
  },
];

for (const { name, viewport, from, to } of cases) {
  for (const activation of ['pointer', 'keyboard'] as const) {
    test(`${name}: the ${activation}-activated button keeps its place`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await openStory(page);

      // 1. Open a discovery in the earlier chapter.
      const earlier = page.locator(`#${from.chapter}`);
      const earlierButton = earlier.getByRole('button', { name: from.title, exact: true });
      await earlierButton.scrollIntoViewIfNeeded();
      await earlierButton.click();
      await expect(earlier.getByRole('group', { name: from.title })).toBeVisible();

      // 2. Navigate to the later chapter through the visible chapter navigation.
      await page
        .getByRole('link', { name: `Chapter 0${to.chapter === 'perak' ? 2 : 3} ${to.place}` })
        .filter({ visible: true })
        .first()
        .click();
      await expect(page).toHaveURL(new RegExp(`#${to.chapter}$`));
      await settle(page);
      const historyLength = await page.evaluate(() => history.length);

      // 3. Bring the later discovery button into view and record where it is.
      const later = page.locator(`#${to.chapter}`);
      const button = later.getByRole('button', { name: to.title, exact: true });
      await centre(page, button);
      await expect(earlier.getByRole('group', { name: from.title })).toBeVisible();
      const before = (await button.boundingBox())!;

      // 4. Activate it.
      if (activation === 'pointer') {
        await button.click();
      } else {
        await button.focus();
        await page.keyboard.press('Enter');
      }
      await settle(page);

      // 5. The earlier panel closed, the requested one opened, and the button stayed put.
      await expect(earlier.getByRole('group', { name: from.title })).toHaveCount(0);
      await expect(later.getByRole('group', { name: to.title })).toBeVisible();
      await expect(button).toHaveAttribute('aria-expanded', 'true');
      const after = (await button.boundingBox())!;
      expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(TOLERANCE);
      expect(after.y).toBeGreaterThanOrEqual(0);
      expect(after.y + after.height).toBeLessThanOrEqual(viewport.height);
      if (activation === 'keyboard') await expect(button).toBeFocused();

      // 6. Chapter, URL and history are unchanged.
      await expect(page.locator('html')).toHaveAttribute('data-chapter', to.chapter);
      await expect(page).toHaveURL(new RegExp(`#${to.chapter}$`));
      expect(await page.evaluate(() => history.length)).toBe(historyLength);
    });
  }
}
