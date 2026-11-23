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
 * Waits until the page is visually stable (Phase 7A): no finite animation on the document
 * timeline is still running and the scroll position has not changed since the previous
 * frame. Entrance animations (the hero sequence, editorial reveals, plate unveils) fade text
 * in from transparent, so a scan taken part-way through measures a blend that no reader is
 * meant to read. Scroll-driven animations and infinite ones never "finish" and are ignored
 * here; `expectEntrancesSettled` asserts separately that text never relies on them.
 *
 * Deterministic: it polls once per frame for the condition, never for a fixed time.
 */
export async function settleAnimations(page: Page): Promise<void> {
  await page.waitForFunction(
    () => {
      const running = document.getAnimations().some((animation) => {
        if (animation.timeline !== document.timeline || animation.playState !== 'running') {
          return false;
        }
        return Number.isFinite(animation.effect?.getComputedTiming().endTime ?? Infinity);
      });
      const w = window as Window & { __settleY?: number };
      const still = w.__settleY === window.scrollY;
      w.__settleY = window.scrollY;
      return !running && still;
    },
    undefined,
    { polling: 'raf' },
  );
}

/**
 * The guard that keeps `settleAnimations` from masking a real problem: every animation on
 * an element that contains text must be finite, and once the page has settled each such
 * element must be fully opaque. Text held part-transparent (an infinite or paused fade, or
 * a fill that ends below 1) would fail here even though the later axe scan would also
 * measure it.
 */
export async function expectEntrancesSettled(page: Page): Promise<void> {
  const problems = await page.evaluate(() => {
    const found: string[] = [];
    const describe = (el: Element) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`;
    const opacity = (el: Element) => {
      let value = 1;
      for (let e: Element | null = el; e; e = e.parentElement) {
        value *= Number(getComputedStyle(e).opacity);
      }
      return value;
    };
    for (const animation of document.getAnimations()) {
      if (animation.timeline !== document.timeline) continue;
      const target = (animation.effect as KeyframeEffect | null)?.target;
      if (!target || !target.textContent?.trim()) continue;
      const { endTime } = animation.effect!.getComputedTiming();
      if (!Number.isFinite(endTime ?? Infinity)) found.push(`infinite: ${describe(target)}`);
      else if (animation.playState === 'paused') found.push(`paused: ${describe(target)}`);
      else if (opacity(target) < 0.999) found.push(`not fully shown: ${describe(target)}`);
    }
    return found;
  });
  expect(problems, 'text entrance animations').toEqual([]);
}

/**
 * A link in the chapter navigation shown at the current width: the header's list from
 * 64rem, the bottom chapter bar below (only one is rendered at a time, Phase 6I.5).
 */
export const chapterLink = (page: Page, name: string | RegExp) =>
  page.getByRole('navigation', { name: /^(Primary|Chapters)$/ }).getByRole('link', { name });
