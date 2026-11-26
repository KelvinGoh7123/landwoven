/**
 * axe-core WCAG 2.x A/AA scans of representative states. Passing axe is a floor, not
 * proof of WCAG conformance: manual keyboard and screen-reader review still applies.
 */
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import {
  chapterLink,
  expect,
  expectEntrancesSettled,
  openStory,
  settleAnimations,
  test,
} from './fixtures.ts';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/**
 * Scans the settled page (Phase 7A). Entrance animations fade text in from transparent; a
 * scan taken part-way through measured that blend, and failed or passed depending on how
 * far the fade had got when it ran (and on whether the lazily loaded 3D canvas, which axe
 * cannot see through, was already behind the text). The scan now waits for the deterministic
 * settled state, and first asserts that every text entrance really ends fully shown, so a
 * fade that never completes still fails.
 */
async function violations(page: Page) {
  await settleAnimations(page);
  await expectEntrancesSettled(page);
  const { violations: found } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  // Readable failure output: rule, impact and the affected elements.
  return found.map((v) => ({
    rule: v.id,
    impact: v.impact,
    help: v.help,
    targets: v.nodes.map((n) => n.target.join(' ')),
  }));
}

test('desktop: dark opening palette has no axe WCAG A/AA violations', async ({ page }) => {
  await openStory(page);
  await expect(page.locator('html')).not.toHaveAttribute('data-chapter', /./);
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'opening');
  expect(await violations(page)).toEqual([]);
});

test('desktop: dark Perak palette has no axe WCAG A/AA violations', async ({ page }) => {
  await openStory(page);
  await chapterLink(page, 'Chapter 02 Perak').click();
  await expect(page.locator('html')).toHaveAttribute('data-chapter', 'perak');
  expect(await violations(page)).toEqual([]);
});

/**
 * Phase 8C.3E: Kuala Lumpur, which no scan visited before. The chapter's composition
 * relies on local veils rather than the column wash, so the scans cover its opening and
 * its discoveries, closed and with one open. axe cannot see through the WebGL canvas: the
 * contrast over the live scene is measured separately, from pixels.
 */
test('desktop: Kuala Lumpur, with a discovery open, has no axe WCAG A/AA violations', async ({
  page,
}) => {
  await openStory(page);
  await chapterLink(page, 'Chapter 03 Kuala Lumpur').click();
  await expect(page.locator('html')).toHaveAttribute('data-chapter', 'kuala-lumpur');
  expect(await violations(page)).toEqual([]);
  const discovery = page.locator('#kuala-lumpur .features__toggle').first();
  await discovery.scrollIntoViewIfNeeded();
  await discovery.click();
  await expect(discovery).toHaveAttribute('aria-expanded', 'true');
  expect(await violations(page)).toEqual([]);
});

test.describe('mobile (360px)', () => {
  test.use({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });

  test('dark Penang palette with the bottom bar has no axe WCAG A/AA violations', async ({
    page,
  }) => {
    await openStory(page, '#penang');
    await expect(page.locator('html')).toHaveAttribute('data-chapter', 'penang');
    expect(await violations(page)).toEqual([]);
  });

  test('dark Kuala Lumpur palette, discovery open, has no axe WCAG A/AA violations', async ({
    page,
  }) => {
    await openStory(page, '#kuala-lumpur');
    await expect(page.locator('html')).toHaveAttribute('data-chapter', 'kuala-lumpur');
    expect(await violations(page)).toEqual([]);
    const discovery = page.locator('#kuala-lumpur .features__toggle').first();
    await discovery.scrollIntoViewIfNeeded();
    await discovery.click();
    await expect(discovery).toHaveAttribute('aria-expanded', 'true');
    expect(await violations(page)).toEqual([]);
  });
});
