/**
 * Text-only zoom (WCAG 1.4.4 Resize Text): the reader's browser text size set to 200%
 * (a 32px default font), not page zoom and not a CSS approximation. Chromium's
 * Page.setFontSizes changes the same default font size as the browser's own setting, so
 * rem-based media queries respond exactly as they do for a reader.
 *
 * The header must keep every control inside the viewport without overlap, stay as tall
 * as the scroll padding that chapter links rely on, and keep the Motion toggle usable.
 * The page must not scroll sideways, and the discovery buttons and the chapter rail must
 * stay inside the viewport.
 */
import type { Page } from '@playwright/test';
import { expect, openStory, test } from './fixtures.ts';

async function setTextSize(page: Page, standard: number) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.enable');
  await cdp.send('Page.setFontSizes', {
    fontSizes: { standard, fixed: Math.round((standard * 13) / 16) },
  });
}

for (const width of [320, 360, 390, 1440]) {
  test(`200% text at ${width}px: the header reflows with every control in view`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await setTextSize(page, 32);
    await openStory(page);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe(
      '32px',
    );

    const header = await page.evaluate(() => {
      const banner = document.querySelector('header')!;
      const boxes = [...banner.querySelectorAll('a, button')]
        .map((el) => ({ name: el.textContent!.trim(), box: el.getBoundingClientRect() }))
        .filter(({ box }) => box.width > 0);
      const overlaps = boxes.flatMap((a, i) =>
        boxes
          .slice(i + 1)
          .filter(
            (b) =>
              a.box.left < b.box.right - 1 &&
              b.box.left < a.box.right - 1 &&
              a.box.top < b.box.bottom - 1 &&
              b.box.top < a.box.bottom - 1,
          )
          .map((b) => `${a.name} × ${b.name}`),
      );
      return {
        outside: boxes
          .filter(({ box }) => box.left < 0 || box.right > innerWidth + 0.5)
          .map(({ name }) => name),
        overlaps,
        overflowsHeader: banner.scrollWidth - banner.clientWidth,
        height: banner.getBoundingClientRect().height,
        scrollPadding: parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop),
      };
    });
    expect(header.outside, 'header controls outside the viewport').toEqual([]);
    expect(header.overlaps, 'overlapping header controls').toEqual([]);
    expect(header.overflowsHeader).toBeLessThanOrEqual(0);
    // Chapter links land below the sticky header: its height matches the scroll padding.
    expect(Math.abs(header.height - header.scrollPadding)).toBeLessThanOrEqual(1);

    // No sideways scrolling, and every discovery button and chapter-rail link fits.
    const layout = await page.evaluate(() => {
      const outside = (selector: string) =>
        [...document.querySelectorAll(selector)]
          .map((el) => ({ name: el.textContent!.trim(), box: el.getBoundingClientRect() }))
          .filter(({ box }) => box.width > 0 && (box.left < -0.5 || box.right > innerWidth + 0.5))
          .map(({ name }) => name);
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        discoveries: document.querySelectorAll('.features__toggle').length,
        discoveriesOutside: outside('.features__toggle'),
        railOutside: outside('nav[aria-label="Chapters"] a, nav[aria-label="Chapters"] a *'),
      };
    });
    expect(layout.overflow, 'document-level horizontal overflow').toBeLessThanOrEqual(0);
    expect(layout.discoveries).toBeGreaterThan(0);
    expect(layout.discoveriesOutside, 'discovery buttons outside the viewport').toEqual([]);
    expect(layout.railOutside, 'chapter rail outside the viewport').toEqual([]);

    // The Motion toggle stays fully usable by keyboard.
    const toggle = page.getByRole('switch', { name: 'Reduce motion' });
    await expect(toggle).toBeInViewport({ ratio: 1 });
    const before = await toggle.getAttribute('aria-checked');
    await toggle.focus();
    await page.keyboard.press('Space');
    await expect(toggle).toHaveAttribute('aria-checked', before === 'true' ? 'false' : 'true');

    // A chapter link lands with the chapter's top edge at the header's bottom edge.
    await page.evaluate(() => {
      location.hash = '#perak';
    });
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.getElementById('perak')!.getBoundingClientRect().top -
            document.querySelector('header')!.getBoundingClientRect().bottom,
        ),
      )
      .toBeGreaterThanOrEqual(-1);
  });
}
