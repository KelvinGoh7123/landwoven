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

/**
 * The archive's first line (its "Colophon · Volume 01" label, Phase 8D.1D: above the
 * display title and the explicit heading), the heading's bottom, and the sticky header's
 * bottom and the window's height, in the viewport.
 */
const colophonOffset = (page: Page) =>
  page.evaluate(() => ({
    first: Math.round(
      document.querySelector('#colophon .archive__kicker')!.getBoundingClientRect().top,
    ),
    heading: Math.round(document.getElementById('colophon-title')!.getBoundingClientRect().bottom),
    header: Math.round(document.querySelector('header')!.getBoundingClientRect().bottom),
    height: innerHeight,
  }));

/**
 * The archive begins just below the sticky header (its first line not under it, nor far
 * below), and its explicit heading is in full view.
 */
const expectBelowHeader = (page: Page) =>
  expect(async () => {
    const { first, heading, header, height } = await colophonOffset(page);
    expect(first).toBeGreaterThanOrEqual(header);
    expect(first).toBeLessThan(header + 120);
    expect(heading).toBeLessThanOrEqual(height);
  }).toPass();

test('Sources and image credits: footer link, focus, header offset, history and return', async ({
  page,
}) => {
  await openStory(page, '#epilogue');
  const colophon = page.getByRole('region', { name: 'Sources and Image Credits' });
  await expect(colophon).toHaveAttribute('id', 'colophon');
  // Eight photo credits. Every link out (sources, photographs, licences) opens a new tab
  // and says so; the archive's own (its index, and where each photograph is shown, Phase
  // 8D.1D) stay in the page, in the same tab, each to an element that exists.
  await expect(colophon.locator('li[id^="credit-"]')).toHaveCount(8);
  let external = 0;
  const internal: string[] = [];
  for (const link of await colophon.getByRole('link').all()) {
    const href = (await link.getAttribute('href'))!;
    if (href.startsWith('#')) {
      await expect(link).not.toHaveAttribute('target');
      await expect(link).not.toHaveAccessibleName(/new tab/);
      await expect(page.locator(href)).toHaveCount(1);
      internal.push(href);
    } else {
      external += 1;
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAccessibleName(/\(opens in a new tab\)$/);
    }
  }
  // 15 sources; each photograph's source and licence, and 3 ShareAlike notices.
  expect(external).toBe(15 + 8 * 2 + 3);
  // The index's three parts; then 13 places shown (3 in the opening, 8 chapters, 3 memories).
  expect(internal.slice(0, 3)).toEqual([
    '#colophon-sources',
    '#colophon-photography',
    '#colophon-creation',
  ]);
  expect(internal.slice(3).sort()).toEqual(
    [
      ...['#hero', '#hero', '#hero'],
      ...['#penang', '#penang', '#penang', '#perak', '#perak'],
      ...['#kuala-lumpur', '#kuala-lumpur'],
      ...['#epilogue', '#epilogue', '#epilogue'],
    ].sort(),
  );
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

test('the archive index and footer: in-page links that move focus, and history', async ({
  page,
}) => {
  await openStory(page, '#colophon');
  const index = page.getByRole('navigation', { name: 'The archive' });
  await index.getByRole('link', { name: /^02 Documentary Photography/ }).click();
  await expect(page).toHaveURL(/#colophon-photography$/);
  const part = page.getByRole('region', { name: 'Documentary Photography' });
  await expect(part).toBeFocused();
  // Tab moves on from the part to its first photograph's links.
  await page.keyboard.press('Tab');
  await expect(page.locator('#credit-photo-penang-shophouses a').first()).toBeFocused();
  // Where a photograph is shown: back to its chapter, at once, and focused.
  await page
    .locator('#credit-photo-perak-gua-kajang')
    .getByRole('link', { name: 'Perak chapter' })
    .click();
  await expect(page).toHaveURL(/#perak$/);
  await expect(page.locator('#perak')).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL(/#colophon-photography$/);

  // The footer: its chapters, and the way back named apart from the epilogue's.
  const footer = page.getByRole('contentinfo').getByRole('navigation', { name: 'Volume 01' });
  await expect(footer.getByRole('link')).toHaveCount(5);
  await footer.getByRole('link', { name: /^03 Kuala Lumpur\s?: Between Two Worlds$/ }).click();
  await expect(page).toHaveURL(/#kuala-lumpur$/);
  await expect(page.locator('#kuala-lumpur')).toBeFocused();
  await footer.getByRole('link', { name: 'Back to the opening' }).click();
  await expect(page).toHaveURL(/#hero$/);
  await expect(page.locator('#hero')).toBeFocused();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'opening');
  await expect(page.getByRole('link', { name: 'Return to the Beginning' })).toHaveCount(1);
});

test('a #colophon deep link opens at the credits, below the header', async ({ page }) => {
  await openStory(page, '#colophon');
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'epilogue');
  await expectBelowHeader(page);
});

/**
 * The braid's state with its foot (the diamond's lower point) at `at` of the viewport
 * ("The Eternal Thread", 8D.1C.2). Each strand is drawn in pieces, each along its own
 * length, over its own share of the braid's height (--from, --to): `strands` is how far
 * down the braid each strand is drawn (0 to its share at the diamond).
 */
async function braidAt(page: Page, at: number) {
  return page.evaluate(async (at) => {
    const visible = (selector: string) =>
      [...document.querySelectorAll(selector)].find(
        (el) => getComputedStyle(el).display !== 'none',
      )!;
    const braid = visible('svg.braid');
    scrollTo({
      top: braid.getBoundingClientRect().bottom + scrollY - innerHeight * at,
      behavior: 'instant',
    });
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const offset = (path: Element) =>
      Number(getComputedStyle(path).strokeDashoffset.replace('px', ''));
    const strands = [0, 1, 2].map((strand) =>
      [...braid.querySelectorAll(`.braid__piece.braid__strand--${strand}`)].reduce((sum, piece) => {
        const style = getComputedStyle(piece);
        const span =
          Number(style.getPropertyValue('--to')) - Number(style.getPropertyValue('--from'));
        const drawn = Math.min(1, Math.max(0, 1 - offset(piece.querySelector('.braid__line')!)));
        return sum + span * drawn;
      }, 0),
    );
    // Each casing is drawn with its own strand, so a crossing never parts a strand early.
    const casings = [...braid.querySelectorAll('.braid__casing')].map((casing) => ({
      casing: offset(casing),
      line: offset(casing.parentElement!.querySelector('.braid__line')!),
    }));
    const glints = [...braid.querySelectorAll('.braid__glint')].map((glint) =>
      Number(getComputedStyle(glint).getPropertyValue('--glint-at')),
    );
    return {
      strands: strands.map((s) => Math.round(s * 1e4) / 1e4),
      arrive: [...visible('.woven-memory--arrive').querySelectorAll('.woven-memory__ply')].map(
        offset,
      ),
      casingsInStep: casings.every(({ casing, line }) => Math.abs(casing - line) < 1e-6),
      glinting: glints.filter((g) => g > 0 && g < 1).length,
      knot: Number(getComputedStyle(braid.querySelector('.braid__knot')!).opacity),
      heart: getComputedStyle(braid.querySelector('.braid__heart')!).scale,
      light: Number(getComputedStyle(braid.querySelector('.braid__halo')!).opacity),
    };
  }, at);
}

/** How far down the braid the strands reach when it is complete: the diamond's upper point. */
const knotFrom = (page: Page) =>
  page.evaluate(() =>
    Number(
      getComputedStyle(document.querySelector('svg.braid--row')!).getPropertyValue('--knot-from'),
    ),
  );

test.describe('1440px: the eternal thread (Phase 8B.1; The Eternal Thread, 8D.1C.2)', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('the reader’s scroll plaits the three strands, lights the weave, ties the diamond, and undoes it in reverse', async ({
    page,
  }) => {
    test.skip(
      !(await page.evaluate(() => CSS.supports('animation-timeline: view()'))),
      'needs scroll-driven animations; elsewhere the braid is static and complete',
    );
    await openStory(page, '#epilogue');
    const complete = await knotFrom(page);
    // Below the pen: nothing drawn, no diamond, no light.
    const before = await braidAt(page, 1.4);
    expect(before.strands).toEqual([0, 0, 0]);
    expect(before.knot).toBe(0);
    expect(before.light).toBe(0);
    expect(before.glinting).toBe(0);
    // Crossing the pen: the three are drawn together, as one front.
    const midway = await braidAt(page, 0.95);
    expect(midway.strands[0]).toBeGreaterThan(0.05);
    expect(midway.strands[0]).toBeLessThan(complete - 0.05);
    expect(midway.strands[1]).toBeCloseTo(midway.strands[0]!, 2);
    expect(midway.strands[2]).toBeCloseTo(midway.strands[0]!, 2);
    expect(midway.casingsInStep).toBe(true);
    expect(midway.glinting).toBe(0);
    // Woven: every strand reaches the diamond, which has formed; then the highlight runs
    // through the finished braid, before the diamond's heart is tied.
    const glint = await braidAt(page, 0.54);
    for (const strand of glint.strands) expect(strand).toBeCloseTo(complete, 3);
    expect(glint.arrive).toEqual([0, 0, 0]);
    expect(glint.knot).toBe(1);
    expect(glint.glinting).toBeGreaterThan(0);
    expect(glint.heart).toBe('0');
    // Tied: the heart is filled and the light has risen once ...
    const tied = await braidAt(page, 0.44);
    expect(tied.glinting).toBe(0);
    expect(tied.heart).not.toBe('0');
    expect(tied.light).toBeGreaterThan(0.35);
    // ... and settles, further on, to its resting strength (as without motion).
    const settled = await braidAt(page, 0.2);
    expect(settled.light).toBeCloseTo(0.35, 2);
    expect(settled.knot).toBe(1);
    // Reversible and deterministic: scrolling back returns exactly the earlier states.
    expect(await braidAt(page, 1.4)).toEqual(before);
    expect(await braidAt(page, 0.95)).toEqual(midway);
    expect(await braidAt(page, 0.54)).toEqual(glint);
    expect(await braidAt(page, 0.2)).toEqual(settled);
  });

  test('a direct jump past the epilogue shows the completed weave at once', async ({ page }) => {
    await openStory(page, '#colophon');
    const state = await braidAt(page, 0.2);
    const complete = await knotFrom(page);
    for (const strand of state.strands) expect(strand).toBeCloseTo(complete, 3);
    expect(state.knot).toBe(1);
    expect(state.glinting).toBe(0);
  });

  test('the closing title follows the braid, and the way back is whole once focused', async ({
    page,
  }) => {
    test.skip(
      !(await page.evaluate(() => CSS.supports('animation-timeline: view()'))),
      'needs scroll-driven animations; elsewhere the title is static and complete',
    );
    await openStory(page, '#epilogue');
    const opacity = (selector: string) =>
      page.evaluate((s) => Number(getComputedStyle(document.querySelector(s)!).opacity), selector);
    // Still weaving: the title waits on the braid (8D.1C.3), whatever its own position.
    await braidAt(page, 0.95);
    expect(await opacity('.epilogue__word')).toBe(0);
    expect(await opacity('.epilogue__return')).toBe(0);
    // Keyboard focus never meets a hidden control: focused, the way back is whole at once.
    const back = page.getByRole('link', { name: 'Return to the Beginning' });
    await back.focus();
    await expect(back).toBeFocused();
    await expect.poll(() => opacity('.epilogue__return')).toBe(1);
    await expect(back).not.toHaveCSS('outline-style', 'none');
    await back.blur();
    // Settled: every word, the signature and the way back are whole.
    await braidAt(page, 0.2);
    for (const selector of ['.epilogue__word', '.epilogue__wordmark', '.epilogue__volume']) {
      for (const el of await page.locator(selector).all()) {
        expect(await el.evaluate((e) => Number(getComputedStyle(e).opacity))).toBe(1);
      }
    }
    expect(await opacity('.epilogue__return')).toBe(1);
  });

  test('the way back cannot be pressed while it is invisible (Phase 8C.5B)', async ({ page }) => {
    test.skip(
      !(await page.evaluate(() => CSS.supports('animation-timeline: view()'))),
      'needs scroll-driven animations; elsewhere the way back is always shown',
    );
    await openStory(page, '#epilogue');
    const back = page.getByRole('link', { name: 'Return to the Beginning' });
    /** A real pointer press at the way back's centre: what it hits, then the URL after. */
    const press = async () => {
      const box = (await back.boundingBox())!;
      const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      const state = await page.evaluate(({ x, y }) => {
        const way = document.querySelector('.epilogue__return')!;
        return {
          opacity: Number(getComputedStyle(way).opacity),
          pointerEvents: getComputedStyle(way).pointerEvents,
          hit: way.contains(document.elementFromPoint(x, y)),
        };
      }, point);
      await page.mouse.click(point.x, point.y);
      return { ...state, hash: await page.evaluate(() => location.hash) };
    };
    // Hidden, before the braid is woven: a press passes through it.
    await braidAt(page, 0.95);
    expect(await press()).toEqual({
      opacity: 0,
      pointerEvents: 'none',
      hit: false,
      hash: '#epilogue',
    });
    // Whole: it works.
    await braidAt(page, 0.2);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    const shown = await press();
    expect(shown).toMatchObject({ opacity: 1, pointerEvents: 'auto', hit: true, hash: '#hero' });
    // Back down to the hidden state: pointer safety is restored.
    await openStory(page, '#epilogue');
    await braidAt(page, 0.2);
    await braidAt(page, 0.95);
    expect(await press()).toMatchObject({ opacity: 0, pointerEvents: 'none', hit: false });
    expect(await page.evaluate(() => location.hash)).toBe('#epilogue');
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the braid is complete and static at every scroll position', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openStory(page, '#epilogue');
    const complete = await knotFrom(page);
    for (const at of [1.4, 0.95, 0.54, 0.2]) {
      const state = await braidAt(page, at);
      for (const strand of state.strands) expect(strand).toBeCloseTo(complete, 3);
      expect(state.arrive).toEqual([0, 0, 0]);
      expect(state.glinting).toBe(0);
      expect(state.knot).toBe(1);
      expect(state.heart).not.toBe('0');
      expect(state.light).toBeCloseTo(0.35, 2);
    }
    // The tagline and the signature are whole, with no clip.
    for (const selector of ['.epilogue__word', '.epilogue__wordmark', '.epilogue__volume']) {
      for (const el of await page.locator(selector).all()) {
        expect(await el.evaluate((e) => getComputedStyle(e).clipPath)).toBe('none');
      }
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
    // The stacked journey: the thread down the centre axis from memory to memory, then the
    // narrow braid; the band's drawings are hidden.
    await expect(page.locator('svg.woven-memory--arrive.woven-memory--column')).toBeVisible();
    await expect(page.locator('.memory svg.woven-link')).toHaveCount(2);
    for (const link of await page.locator('.memory svg.woven-link').all()) {
      await expect(link).toBeVisible();
    }
    await expect(page.locator('svg.braid--column')).toBeVisible();
    for (const row of await page.locator('svg.woven-memory--row, svg.braid--row').all()) {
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
