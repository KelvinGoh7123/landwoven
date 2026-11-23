import { expect, test as base, type Page } from '@playwright/test';

/**
 * Shared fixture: every test fails if the page logs a console error, throws, or any
 * same-origin request fails or returns an HTTP error (broken asset).
 */
export const test = base.extend<{ browserErrors: string[] }>({
  browserErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
      });
      page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
      page.on('requestfailed', (request) =>
        errors.push(`requestfailed: ${request.url()} ${request.failure()?.errorText ?? ''}`),
      );
      page.on('response', (response) => {
        if (response.status() >= 400) errors.push(`HTTP ${response.status()}: ${response.url()}`);
      });
      await use(errors);
      expect(errors, 'browser errors').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Opens the page (optionally at a hash) and waits until React has hydrated the shell. */
export async function openStory(page: Page, hash = ''): Promise<void> {
  await page.goto(`./${hash}`);
  await expect(page.locator('html')).toHaveAttribute('data-motion', /^(full|reduced)$/);
}

/**
 * A link in the chapter navigation shown at the current width: the header's list from
 * 64rem, the bottom chapter bar below (only one is rendered at a time, Phase 6I.5).
 */
export const chapterLink = (page: Page, name: string | RegExp) =>
  page.getByRole('navigation', { name: /^(Primary|Chapters)$/ }).getByRole('link', { name });
