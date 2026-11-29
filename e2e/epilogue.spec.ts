/**
 * The epilogue, "The Woven Memory" (Phase 6): its photographs load only as it approaches,
 * it never scrolls sideways (standard and 200% text), it keeps the ink palette in step
 * with the header from Kuala Lumpur, it stays complete without WebGL and with reduced
 * motion, and "Return to the Beginning" brings the reader back to the opening.
 */
import type { Page } from '@playwright/test';
import { expect, openStory, test } from './fixtures.ts';

/**
 * The memories in story order (the exact alt text and credits are checked against the
 * photograph records in Epilogue.test.tsx; WebP imports cannot load here).
 */
const MEMORIES = [
  { id: 'photo-penang-street-junction', place: 'Penang', file: 'penang-street-junction' },
  // Phase 8C.2.6: the Lenggong aerial (Plate 02·1); Gua Kajang until then.
  { id: 'photo-perak-lenggong-aerial', place: 'Perak', file: 'perak-lenggong-aerial' },
  // Phase 8A: the 2010 house; the 2023 photograph is now in the Kuala Lumpur chapter.
  {
    id: 'photo-kuala-lumpur-kampung-baru',
    place: 'Kuala Lumpur',
    file: 'kuala-lumpur-kampung-baru',
  },
];

/** Every documentary photograph's files (chapter plates and epilogue memories). */
const PHOTOS =
  /(penang-shophouses|penang-street-junction|perak-gua-kajang|perak-lenggong-aerial|kuala-lumpur-kampung-baru|kuala-lumpur-skyline-2023)-\d+/;

async function setTextSize(page: Page, standard: number) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.enable');
  await cdp.send('Page.setFontSizes', {
    fontSizes: { standard, fixed: Math.round((standard * 13) / 16) },
  });
}

async function toEpilogue(page: Page) {
  await page.locator('#epilogue').scrollIntoViewIfNeeded();
  await page.locator('.memories').scrollIntoViewIfNeeded();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'epilogue');
}

/** Elements of the epilogue and footer that reach past the right edge, and the page overflow. */
async function overflow(page: Page) {
  return page.evaluate(() => ({
    page: document.documentElement.scrollWidth - innerWidth,
    wide: [...document.querySelectorAll('#epilogue *, footer *')]
      .filter((el) => el.getBoundingClientRect().right > innerWidth + 0.5)
      .map((el) => el.className.toString() || el.tagName),
  }));
}

/** The three memory figures show their images, alt text and credits. */
async function expectMemories(page: Page) {
  const figures = page.locator('#epilogue figure.plate--memory');
  await expect(figures).toHaveCount(3);
  for (const [index, figure] of (await figures.all()).entries()) {
    const photo = MEMORIES[index]!;
    await figure.scrollIntoViewIfNeeded();
    await expect(figure).toHaveAttribute('id', `memory-${photo.id}`);
    await expect(figure.locator('img')).toHaveAttribute('src', new RegExp(`${photo.file}-\\d+`));
    await expect(figure.locator('figcaption')).toContainText(photo.place);
    await expect(figure.locator('figcaption')).toContainText('Photo:');
    const image = figure.locator('img');
    // A real description: a full sentence, not the caption repeated.
    const alt = (await image.getAttribute('alt')) ?? '';
    expect(alt.length).toBeGreaterThan(60);
    expect(await figure.locator('.plate__text').textContent()).not.toBe(alt);
    await expect
      .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
    await expect(figure.locator('figcaption a[rel~="license"]').first()).toBeVisible();
  }
}

test('memory photographs load only as the epilogue approaches', async ({ page }) => {
  const requested: string[] = [];
  page.on('request', (r) => PHOTOS.test(r.url()) && requested.push(r.url()));
  await openStory(page);
  await page.waitForLoadState('networkidle');
  // At the opening, the only photographs asked for are the opening's three portals
  // (Phase 8D.1, its horizon views, then 8D.1B; until then none at all), one responsive
  // width of each: no chapter plate, epilogue memory or colophon photograph loads before it
  // is near.
  const OPENING = ['penang-shophouses', 'perak-lenggong-aerial', 'kuala-lumpur-skyline-2023'];
  expect(requested).toHaveLength(OPENING.length);
  for (const file of OPENING) {
    expect(requested.filter((url) => url.includes(`/${file}-`))).toHaveLength(1);
  }
  const atOpening = requested.length;
  await expect(page.locator('#epilogue img')).toHaveCount(0);

  await toEpilogue(page);
  await expectMemories(page);
  // The three memories (the colophon, also inside the epilogue, loads its thumbnails as
  // it nears in turn, which depends on how far the epilogue's height carries it).
  await expect(page.locator('#epilogue .memories img')).toHaveCount(3);
  // Each memory loads one responsive width of its own file; one the opening has already
  // shown (the Lenggong aerial) may come from the cache instead, so at most one.
  const later = requested.slice(atOpening);
  for (const { file } of MEMORIES) {
    const loads = later.filter((url) => url.includes(file)).length;
    if (OPENING.includes(file)) expect(loads).toBeLessThanOrEqual(1);
    else expect(loads).toBe(1);
  }
  // No duplicate ids on the page.
  expect(
    await page.evaluate(() => {
      const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
      return ids.filter((id, index) => ids.indexOf(id) !== index);
    }),
  ).toEqual([]);
});

for (const [width, height] of [
  [320, 568],
  [360, 740],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1440, 900],
] as const) {
  for (const text of [16, 32]) {
    test(`${width}px, ${text === 16 ? 'standard' : '200%'} text: no sideways scroll`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      if (text !== 16) await setTextSize(page, text);
      await openStory(page, '#epilogue');
      await toEpilogue(page);
      await page.locator('footer').scrollIntoViewIfNeeded();
      expect(await overflow(page)).toEqual({ page: 0, wide: [] });
    });
  }
}

/*
 * On desktop the 3D thread runs behind the memories, so their unframed captions and
 * credits must carry the text scrim (regression: Phase 6 integrated review). It is drawn
 * beneath the whole story layer (z-index -1 in <main>'s stacking context, no closer one
 * in between), so it hides the Stage without dimming any label, photograph or rule.
 */
for (const [width, height] of [
  [1024, 768],
  [1440, 900],
] as const) {
  test(`${width}px: memory captions are scrimmed against the Stage, beneath the story`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await openStory(page, '#epilogue');
    await toEpilogue(page);
    const layers = await page.locator('#epilogue figcaption').evaluateAll((captions) =>
      captions.map((caption) => {
        const scrim = getComputedStyle(caption, '::before');
        // The nearest ancestor that forms a stacking context must be <main> itself.
        let context = caption.parentElement;
        while (context) {
          const style = getComputedStyle(context);
          if (
            style.zIndex !== 'auto' ||
            style.isolation === 'isolate' ||
            style.opacity !== '1' ||
            style.transform !== 'none'
          )
            break;
          context = context.parentElement;
        }
        return {
          scrim: scrim.backgroundColor !== 'rgba(0, 0, 0, 0)' && scrim.boxShadow !== 'none',
          beneath: scrim.zIndex === '-1' && context?.tagName === 'MAIN',
        };
      }),
    );
    expect(layers).toEqual(Array(3).fill({ scrim: true, beneath: true }));
  });
}

test('Kuala Lumpur → epilogue: header and page background change in step', async ({ page }) => {
  await openStory(page, '#kuala-lumpur');
  await expect(page.locator('html')).toHaveAttribute('data-chapter', 'kuala-lumpur');
  const mismatches = await page.evaluate(async () => {
    const root = document.documentElement;
    const header = document.querySelector('header')!;
    // While the web fonts are still loading, the page keeps its #kuala-lumpur fragment
    // target in place and realigns it once they settle (useInitialHashScroll). A scroll
    // made by script is not a reader's input, so it would not cancel that realignment.
    // Scroll only once the fonts have settled, as a reader's own scroll would cancel it.
    await document.fonts.ready;
    document.getElementById('epilogue')!.scrollIntoView({ behavior: 'instant' });
    const found: string[] = [];
    const end = performance.now() + 1200; // > --dur-slow
    while (performance.now() < end) {
      const page = getComputedStyle(root).backgroundColor;
      const bar = getComputedStyle(header).backgroundColor;
      if (page !== bar) found.push(`${page} vs ${bar}`);
      await new Promise(requestAnimationFrame);
    }
    return found;
  });
  expect(mismatches, 'frames where the header and page backgrounds differ').toEqual([]);
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'epilogue');
  await expect(page.locator('html')).toHaveAttribute('data-palette-transition', 'blend');
  // Settles on ink (#14110F), the opening's palette.
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor))
    .toBe('rgb(20, 17, 15)');
});

test('Return to the Beginning: hash, focus, palette and history', async ({ page }) => {
  await openStory(page, '#epilogue');
  // Focusing the link scrolls it into view (smoothly): let that settle, as it would
  // between a reader's Tab and Enter, so it cannot overrun the navigation.
  const settled = async () => {
    const y = await page.evaluate(() => scrollY);
    await page.waitForTimeout(150);
    return (await page.evaluate(() => scrollY)) === y;
  };
  const back = page.getByRole('link', { name: 'Return to the Beginning' });
  await expect(back).toHaveAttribute('href', '#hero');
  await back.focus();
  await expect.poll(settled).toBe(true);
  expect(await back.evaluate((el) => getComputedStyle(el).outlineStyle), 'visible focus').not.toBe(
    'none',
  );
  // Every palette the page passes through on the way back (Phase 8B.1: none of the chapters').
  await page.evaluate(() => {
    const seen: string[] = [];
    (window as unknown as { __palettes: string[] }).__palettes = seen;
    new MutationObserver(() => {
      seen.push(
        document.documentElement.dataset.palette ?? document.documentElement.dataset.chapter ?? '',
      );
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-palette', 'data-chapter'],
    });
  });
  await page.keyboard.press('Enter');
  // Instant: at the top at once, with no smooth flight back through the chapters.
  await expect.poll(() => page.evaluate(() => scrollY), { timeout: 400 }).toBe(0);
  await expect(page).toHaveURL(/#hero$/);
  await expect(page.locator('#hero')).toBeFocused();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'opening');
  expect(
    await page.evaluate(() => (window as unknown as { __palettes: string[] }).__palettes),
  ).not.toContainEqual(expect.stringMatching(/penang|perak|kuala-lumpur/));
  // The opening does not replay, and the page's own smooth scrolling is back.
  await expect(page.locator('section.hero')).not.toHaveAttribute('data-opening');
  await expect
    .poll(() => page.evaluate(() => document.documentElement.style.scrollBehavior))
    .toBe('');
  // Back at the top: the wordmark below the header, on the first screen.
  await expect
    .poll(() =>
      page.evaluate(() => ({
        scrollY: Math.round(scrollY),
        top: Math.round(document.querySelector('.hero__title')!.getBoundingClientRect().top),
      })),
    )
    .toEqual({ scrollY: 0, top: expect.any(Number) });
  const top = await page.evaluate(
    () => document.querySelector('.hero__title')!.getBoundingClientRect().top,
  );
  expect(top).toBeGreaterThan(0);
  expect(top).toBeLessThan(450);

  await page.goBack();
  await expect(page).toHaveURL(/#epilogue$/);
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'epilogue');
});

/** The colophon heading's top, and the sticky header's bottom, in the viewport. */
const colophonOffset = (page: Page) =>
  page.evaluate(() => ({
    heading: Math.round(document.getElementById('colophon-title')!.getBoundingClientRect().top),
    header: Math.round(document.querySelector('header')!.getBoundingClientRect().bottom),
  }));

/** The colophon heading settles just below the sticky header: not under it, nor far below. */
const expectBelowHeader = (page: Page) =>
  expect(async () => {
    const { heading, header } = await colophonOffset(page);
    expect(heading).toBeGreaterThanOrEqual(header);
    expect(heading).toBeLessThan(header + 120);
  }).toPass();

test('Sources and image credits: footer link, focus, header offset, history and return', async ({
  page,
}) => {
  await openStory(page, '#epilogue');
  const colophon = page.getByRole('region', { name: 'Sources and Image Credits' });
  await expect(colophon).toHaveAttribute('id', 'colophon');
  // Eight photo credits, and every colophon link opens a new tab and says so.
  await expect(colophon.locator('li[id^="credit-"]')).toHaveCount(8);
  for (const link of await colophon.getByRole('link').all()) {
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAccessibleName(/\(opens in a new tab\)$/);
  }
  // No id appears twice on the page.
  const duplicates = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
    return ids.filter((id, index) => ids.indexOf(id) !== index);
  });
  expect(duplicates).toEqual([]);

  const link = page
    .getByRole('contentinfo')
    .getByRole('link', { name: 'Sources and image credits' });
  await expect(link).toHaveAttribute('href', '#colophon');
  // Focusing the link scrolls it into view (smoothly): let that settle, as in the
  // Return test above, so it cannot overrun the navigation.
  await link.focus();
  await expect
    .poll(async () => {
      const y = await page.evaluate(() => scrollY);
      await page.waitForTimeout(150);
      return (await page.evaluate(() => scrollY)) === y;
    })
    .toBe(true);
  expect(await link.evaluate((el) => getComputedStyle(el).outlineStyle), 'visible focus').not.toBe(
    'none',
  );
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#colophon$/);
  await expect(colophon).toBeFocused();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'epilogue');
  // The heading lands just below the sticky header, not under it.
  await expectBelowHeader(page);

  // History: back to the epilogue, forward to the colophon again.
  await page.goBack();
  await expect(page).toHaveURL(/#epilogue$/);
  await page.goForward();
  await expect(page).toHaveURL(/#colophon$/);

  // The way back to the beginning still works from here.
  await page.getByRole('link', { name: 'Return to the Beginning' }).click();
  await expect(page).toHaveURL(/#hero$/);
  await expect(page.locator('#hero')).toBeFocused();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'opening');
});

test('a #colophon deep link opens at the credits, below the header', async ({ page }) => {
  await openStory(page, '#colophon');
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'epilogue');
  await expectBelowHeader(page);
});

/** The closing convergence's state with the close drawing's top at `at` of the viewport. */
async function closingAt(page: Page, at: number) {
  return page.evaluate(async (at) => {
    const visible = (selector: string) =>
      [...document.querySelectorAll(selector)].find(
        (el) => getComputedStyle(el).display !== 'none',
      )!;
    const close = visible('.woven-memory--close');
    scrollTo({
      top: close.getBoundingClientRect().top + scrollY - innerHeight * at,
      behavior: 'instant',
    });
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const knot = getComputedStyle(document.querySelector('.epilogue__close')!, '::after');
    return {
      close: getComputedStyle(close).clipPath,
      arrive: getComputedStyle(visible('.woven-memory--arrive')).clipPath,
      knot: knot.opacity,
      tied: knot.boxShadow,
    };
  }, at);
}

test.describe('1440px: the closing convergence (Phase 8B.1)', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('the reader’s scroll draws the strands to the knot, ties it, and undoes it in reverse', async ({
    page,
  }) => {
    test.skip(
      !(await page.evaluate(() => CSS.supports('animation-timeline: view()'))),
      'needs scroll-driven animations; elsewhere the closing is static and complete',
    );
    await openStory(page, '#epilogue');
    const before = await closingAt(page, 0.95);
    expect(before.close).not.toBe('inset(-20%)');
    expect(before.knot).toBe('0');
    const tied = await closingAt(page, 0.3);
    expect(tied.close).toBe('inset(-20%)');
    expect(tied.arrive).toBe('inset(-20%)');
    expect(tied.knot).toBe('1');
    // Reversible and deterministic: scrolling back returns exactly the earlier state.
    expect(await closingAt(page, 0.95)).toEqual(before);
    expect(await closingAt(page, 0.3)).toEqual(tied);
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the closing is complete and static at every scroll position', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openStory(page, '#epilogue');
    for (const at of [0.95, 0.6, 0.3]) {
      const state = await closingAt(page, at);
      expect(state.close).toBe('none');
      expect(state.arrive).toBe('none');
      expect(state.knot).toBe('1');
    }
  });

  test('the epilogue is complete, and its palette swaps without a transition', async ({ page }) => {
    await openStory(page, '#kuala-lumpur');
    await toEpilogue(page);
    await expectMemories(page);
    expect(
      await page.evaluate(() => getComputedStyle(document.documentElement).transitionDuration),
    ).toMatch(/^0s|^0\.0+1s|^1e-/);
  });
});

test.describe('without WebGL (mobile)', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('the static fallback steps aside and the epilogue is complete', async ({ page }) => {
    await page.addInitScript(() => {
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
    await openStory(page);
    await expect(page.getByTestId('stage')).toHaveAttribute('data-state', 'fallback');
    await toEpilogue(page);
    await expectMemories(page);
    // The stacked layout: the thread sweeps into the rule and out of it onto the closing
    // knot; the row drawings are hidden.
    await expect(page.locator('svg.woven-memory--arrive.woven-memory--column')).toBeVisible();
    await expect(page.locator('svg.woven-memory--close.woven-memory--column')).toBeVisible();
    for (const row of await page.locator('svg.woven-memory--row').all()) {
      await expect(row).toBeHidden();
    }
    await expect
      .poll(() =>
        page.evaluate(() =>
          Number(getComputedStyle(document.querySelector('.stage__fallback')!).opacity),
        ),
      )
      .toBe(0);
    expect(await overflow(page)).toEqual({ page: 0, wide: [] });
  });
});
