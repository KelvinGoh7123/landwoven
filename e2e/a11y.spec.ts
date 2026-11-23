/**
 * axe-core WCAG 2.x A/AA scans of representative states. Passing axe is a floor, not
 * proof of WCAG conformance: manual keyboard and screen-reader review still applies.
 */
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, openStory, chapterLink, test } from './fixtures.ts';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function violations(page: Page) {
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

test.describe('mobile (360px)', () => {
  test.use({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });

  test('dark Penang palette with the bottom bar has no axe WCAG A/AA violations', async ({
    page,
  }) => {
    await openStory(page, '#penang');
    await expect(page.locator('html')).toHaveAttribute('data-chapter', 'penang');
    expect(await violations(page)).toEqual([]);
  });
});
