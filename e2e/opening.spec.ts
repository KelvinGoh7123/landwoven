/**
 * The opening, "The First Thread" (Phase 6): at the standard text size, the wordmark, the
 * tagline, the strand artwork and the call to explore are all on the first screen, clear
 * of the sticky header and the bottom chapter bar; the call to explore is a plain link to
 * Penang that keeps hash, focus and history behaviour.
 */
import type { Page } from '@playwright/test';
import { expect, openStory, test } from './fixtures.ts';

/** The first screen's visible band: below the header, above the bottom chapter bar. */
async function firstScreen(page: Page, extra: string[] = []) {
  return page.evaluate((extra) => {
    const box = (el: Element | null) => el?.getBoundingClientRect();
    const header = box(document.querySelector('header'))!;
    const rail = document.querySelector('.chapter-rail');
    // The rail is a bottom bar below lg; from lg it is not rendered (zero-size box).
    const railBox = box(rail);
    const bottom = railBox && railBox.width >= innerWidth - 1 ? railBox.top : innerHeight;
    const parts = [
      '.hero__title',
      '.hero__tagline',
      '.gateway',
      '.first-thread',
      '.hero__begin',
      ...extra,
    ].map((selector) => {
      const b = box(document.querySelector(selector))!;
      return { selector, inside: b.top >= header.bottom - 1 && b.bottom <= bottom + 1 };
    });
    return parts.filter(({ inside }) => !inside).map(({ selector }) => selector);
  }, extra);
}

/*
 * The gateway's geometry (Phase 8D.1B), as laid out: each window centred over its strand
 * (the strands leave from the middle of the artwork's equal thirds, firstThread.ts), and
 * clear gaps between the three. Returns each window's offset from its strand and the two
 * gaps, in CSS px.
 */
async function gatewayGeometry(page: Page) {
  return page.evaluate(() => {
    const art = document.querySelector('svg.first-thread')!.getBoundingClientRect();
    const windows = [...document.querySelectorAll('.portal__window')].map((el) =>
      el.getBoundingClientRect(),
    );
    return {
      offsets: windows.map(
        (w, i) => w.left + w.width / 2 - (art.left + ((2 * i + 1) / 6) * art.width),
      ),
      gaps: [windows[1]!.left - windows[0]!.right, windows[2]!.left - windows[1]!.right],
    };
  });
}

// On desktop and laptop screens the portals' credit is on the first screen too (8D.1B).
for (const { name, viewport, extra } of [
  { name: 'desktop 1440×900', viewport: { width: 1440, height: 900 }, extra: ['.hero__credit'] },
  { name: 'laptop 1366×768', viewport: { width: 1366, height: 768 }, extra: ['.hero__credit'] },
  { name: 'mobile 390×844', viewport: { width: 390, height: 844 }, extra: [] },
  { name: 'mobile 375×667', viewport: { width: 375, height: 667 }, extra: [] },
  { name: 'mobile 320×568', viewport: { width: 320, height: 568 }, extra: [] },
]) {
  test(`${name}: the opening and its call to explore fit the first screen`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openStory(page);
    await expect(page.locator('html')).toHaveAttribute('data-palette', 'opening');
    expect(await firstScreen(page, extra), 'parts of the opening off the first screen').toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    // Each window stands over its own strand, with a visible gap between destinations.
    const { offsets, gaps } = await gatewayGeometry(page);
    for (const offset of offsets) expect(Math.abs(offset)).toBeLessThanOrEqual(1.5);
    for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(5);
  });
}

/*
 * The gold full stop's landing (Phase 6I.2) never moves the layout: while the opening
 * plays, the wordmark keeps one line with its full stop, and nothing below it moves,
 * at every width (1024 is where the wordmark is a little wider than its column).
 */
for (const viewport of [
  { width: 1024, height: 768 },
  { width: 1000, height: 768 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
  { width: 320, height: 568 },
]) {
  test(`${viewport.width}px: the full stop lands without moving the opening`, async ({ page }) => {
    await page.setViewportSize(viewport);
    // Layout boxes only (offsets ignore the opening's transforms: its rises and the scale).
    const layout = () =>
      page.evaluate(async () => {
        await document.fonts.ready;
        const el = (selector: string) => document.querySelector(selector) as HTMLElement;
        const top = (selector: string) => {
          let y = 0;
          for (
            let node: HTMLElement | null = el(selector);
            node;
            node = node.offsetParent as HTMLElement | null
          )
            y += node.offsetTop;
          return y;
        };
        const title = el('.hero__title');
        return {
          title: [title.offsetWidth, title.offsetHeight],
          // On the wordmark's one line: the full stop's middle within the title's box
          // (an inline span and an inline-block measure their boxes differently).
          stopOnLine: (() => {
            const stop = el('.hero__title .text-thread-gold');
            const middle =
              top('.hero__title .text-thread-gold') - top('.hero__title') + stop.offsetHeight / 2;
            return middle > 0 && middle < title.offsetHeight;
          })(),
          tagline: top('.hero__tagline'),
          volume: top('.hero__volume'),
          artwork: el('.hero__weave').getBoundingClientRect().height,
          cta: top('.hero__begin'),
        };
      });
    await openStory(page);
    const hero = page.locator('section.hero');
    await expect(hero).toHaveAttribute('data-opening', 'play');
    const playing = await layout();
    await expect(hero).toHaveAttribute('data-opening', 'play');
    await expect(hero).not.toHaveAttribute('data-opening', /./, { timeout: 8000 });
    const settled = await layout();
    // One line throughout: the wordmark's box and everything below it stay put.
    expect(playing).toEqual(settled);
  });
}

/*
 * A phone on its side (Phase 8D.1B): the words and the call to begin sit beside the
 * gateway, so the call is on the first screen, above the bottom chapter control (the
 * compact chapter index there since Phase 8C.5B).
 */
test('landscape 844×390: the call to begin is on the first screen', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await openStory(page);
  const inside = await page.evaluate(() => {
    const cta = document.querySelector('.hero__begin')!.getBoundingClientRect();
    const header = document.querySelector('header')!.getBoundingClientRect();
    const bar = [...document.querySelectorAll('.chapter-rail, .chapter-index')]
      .find((el) => getComputedStyle(el).display !== 'none')!
      .getBoundingClientRect();
    return cta.top >= header.bottom && cta.bottom <= bar.top;
  });
  expect(inside).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test('the call to begin is a plain link: hash, focus, palette and history', async ({ page }) => {
  await openStory(page);
  const art = page.locator('svg.first-thread');
  await expect(art).toHaveAttribute('aria-hidden', 'true');
  await expect(art.locator('a, [tabindex]')).toHaveCount(0);

  const cta = page.getByRole('link', { name: 'Begin the Journey' });
  await expect(cta).toHaveAttribute('href', '#penang');
  await cta.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#penang$/);
  await expect(page.locator('#penang')).toBeFocused();
  await expect(page.locator('html')).toHaveAttribute('data-chapter', 'penang');
  await expect(page.locator('html')).not.toHaveAttribute('data-palette', /./);

  await page.goBack();
  await expect(page).not.toHaveURL(/#penang$/);
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'opening');
});

test.describe('mobile (390px)', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('the Stage stays out of the opening and returns in Penang', async ({ page }) => {
    await openStory(page);
    // The canvas is lazy: wait until the Stage has mounted it (or its fallback).
    await expect(page.getByTestId('stage')).toHaveAttribute('data-state', /^(ready|fallback)$/);
    const stageOpacity = () =>
      page.evaluate(() =>
        Number(
          getComputedStyle(document.querySelector('.stage__canvas, .stage__fallback')!).opacity,
        ),
      );
    // Only the hero's own strand artwork is visible in the opening.
    expect(await stageOpacity()).toBe(0);
    await expect(page.locator('svg.first-thread')).toBeVisible();
    // No join on phones (Phase 6I.2): the woven thread keeps its own fade.
    await expect(page.locator('svg.first-thread')).not.toHaveAttribute('data-joined');

    await page.getByRole('link', { name: 'Begin the Journey' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-chapter', 'penang');
    await expect.poll(stageOpacity, { timeout: 5000 }).toBe(1);
  });
});

/*
 * Wide screens (Phase 6, thread continuity): on the first screen the 3D thread continues
 * the hero's woven thread from its joining point (Phase 6I.2), runs through the chapters,
 * and yields to the epilogue's Woven Memory motif as it rises into view (so it never runs
 * beside the closing knot or the footer), returning on the way back, and is there again
 * at the top. The epilogue handover follows the scroll position (CSS scroll-driven
 * animations).
 */
test('1440px: the 3D thread continues the opening and yields to the epilogue', async ({ page }) => {
  await openStory(page);
  await expect(page.getByTestId('stage')).toHaveAttribute('data-state', 'ready');
  const canvasOpacity = () =>
    page.evaluate(() =>
      Number(getComputedStyle(document.querySelector('.stage__canvas')!).opacity),
    );
  const scrollToEl = (selector: string, block: ScrollLogicalPosition) =>
    page.evaluate(
      ([selector, block]) =>
        document.querySelector(selector)!.scrollIntoView({ behavior: 'instant', block }),
      [selector, block] as const,
    );
  // On the hero: the 3D thread is shown, joined to the woven thread (Phase 6I.2).
  await expect.poll(canvasOpacity).toBe(1);
  const art = page.locator('svg.first-thread');
  await expect(art).toHaveAttribute('data-joined');

  await scrollToEl('#penang', 'start');
  // Let go once the hero has scrolled away: the woven thread's own fade again.
  await expect(art).not.toHaveAttribute('data-joined');
  await expect(page.locator('html')).toHaveAttribute('data-chapter', 'penang');
  await expect.poll(canvasOpacity).toBe(1);

  // The epilogue's title is current, the motif still below: the 3D thread is still there.
  await scrollToEl('#epilogue-title', 'center');
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'epilogue');
  await expect.poll(canvasOpacity).toBe(1);

  await scrollToEl('.epilogue__memories', 'start');
  await expect.poll(canvasOpacity).toBe(0);
  await page.locator('footer').scrollIntoViewIfNeeded();
  await expect.poll(canvasOpacity).toBe(0);

  await scrollToEl('#kuala-lumpur', 'start');
  await expect(page.locator('html')).toHaveAttribute('data-chapter', 'kuala-lumpur');
  await expect.poll(canvasOpacity).toBe(1);

  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'opening');
  await expect.poll(canvasOpacity).toBe(1);
  await expect(art).toHaveAttribute('data-joined');
});

/*
 * The signature opening on the Stage (Phase 6I.2) is finite and never in the way: the
 * call to explore works while it plays, and once it has played the Stage draws nothing
 * until the page moves.
 */
test('1440px: the opening is usable while it plays, then the Stage goes idle', async ({ page }) => {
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

  await openStory(page);
  await expect(page.getByTestId('stage')).toHaveAttribute('data-state', 'ready');
  // The opening plays (about 4.3s on the Stage); after it, nothing is drawn while still.
  await page.waitForTimeout(5000);
  await expect(page.locator('section.hero')).not.toHaveAttribute('data-opening');
  const settled = await draws();
  expect(settled).toBeGreaterThan(0);
  await page.waitForTimeout(1500);
  expect(await draws()).toBe(settled);

  // A fresh visit: the call to explore works at once, while the opening is still playing.
  await openStory(page);
  await expect(page.locator('section.hero')).toHaveAttribute('data-opening', 'play');
  // Visible from the first frame (8D.1): never an invisible focusable control.
  const cta = page.getByRole('link', { name: 'Begin the Journey' });
  expect(Number(await cta.evaluate((el) => getComputedStyle(el).opacity))).toBe(1);
  await cta.click();
  await expect(page).toHaveURL(/#penang$/);
  await expect(page.locator('html')).toHaveAttribute('data-chapter', 'penang');
});

test('opening → Penang: header and page background change in step at every frame', async ({
  page,
}) => {
  await openStory(page);
  const mismatches = await page.evaluate(async () => {
    const root = document.documentElement;
    const header = document.querySelector('header')!;
    (document.querySelector('.hero__begin') as HTMLElement).click();
    const found: string[] = [];
    const end = performance.now() + 1200; // > --dur-slow
    while (performance.now() < end) {
      const page = getComputedStyle(root).backgroundColor;
      const bar = getComputedStyle(header).backgroundColor;
      if (root.dataset.chapter === 'penang' && page !== bar) found.push(`${page} vs ${bar}`);
      await new Promise(requestAnimationFrame);
    }
    return found;
  });
  expect(mismatches, 'frames where the header and page backgrounds differ').toEqual([]);
  await expect(page.locator('html')).toHaveAttribute('data-chapter', 'penang');
});

test('three worlds emerge one after another, then their strands converge on the knot', async ({
  page,
}) => {
  await openStory(page);
  await expect(page.locator('section.hero')).toHaveAttribute('data-opening', 'play');
  const timing = await page.evaluate(() => {
    const first = (el: Element, pseudo?: string) => {
      const animation = document
        .getAnimations()
        .find(
          (a) =>
            (a.effect as KeyframeEffect).target === el &&
            ((a.effect as KeyframeEffect).pseudoElement ?? undefined) === pseudo,
        );
      const t = animation?.effect?.getTiming();
      return {
        delay: Math.round(Number(t?.delay ?? NaN)),
        duration: Math.round(Number(t?.duration ?? NaN)),
      };
    };
    const hero = document.querySelector('section.hero')!;
    return {
      portals: [...hero.querySelectorAll('.portal')].map((el) => ({
        name: el.querySelector('.portal__place')!.textContent,
        ...first(el.querySelector('.portal__window')!),
        label: first(el.querySelector('.portal__place')!).delay,
      })),
      strands: [...hero.querySelectorAll('.first-thread__strands path')].map((el) => first(el)),
      knot: first(hero.querySelector('.first-thread__knot')!),
      halo: first(hero.querySelector('.first-thread__halo')!),
      glint: first(hero.querySelector('.first-thread__glint')!),
      lead: first(hero.querySelector('.hero__begin')!, '::before'),
    };
  });
  // Penang, Perak, then Kuala Lumpur, 120ms apart; each label after its window opens, and
  // each strand leaves its portal once its window has opened most of the way.
  expect(timing.portals.map(({ name }) => name)).toEqual(['Penang', 'Perak', 'Kuala Lumpur']);
  expect(timing.portals.map(({ delay }) => delay)).toEqual([140, 260, 380]);
  timing.portals.forEach((portal, index) => {
    expect(portal.label).toBeGreaterThan(portal.delay);
    expect(timing.strands[index]!.delay).toBeGreaterThan(portal.delay + 0.5 * portal.duration);
  });
  expect(timing.strands.map(({ delay }) => delay)).toEqual([620, 730, 840]);
  // Three strands become one (8D.1B "Living Atlas"): they leave in turn but all reach the
  // knot together, as it ties them; the light blooms there.
  const arrivals = timing.strands.map(({ delay, duration }) => delay + duration);
  expect(arrivals).toEqual([1200, 1200, 1200]);
  expect(timing.knot.delay).toBe(1200);
  expect(timing.halo.delay).toBe(timing.knot.delay);
  // A ~2.5s sequence ending on the glint; the lead line draws within it.
  expect(timing.glint.delay).toBeGreaterThan(timing.knot.delay);
  expect(timing.glint.delay + timing.glint.duration).toBe(2450);
  expect(timing.lead.delay + timing.lead.duration).toBeLessThanOrEqual(2450);
});

/*
 * "The Woven Gateway" (Phase 8D.1B): each whole portal is a link to its chapter, usable
 * while the opening plays; focusing one lifts its veil, draws its scene nearer and lights
 * its strand while the others quieten, and everything settles back when focus leaves.
 */
test('the portals lead to their chapters and come forward in focus', async ({ page }) => {
  await openStory(page);
  await expect(page.locator('section.hero')).toHaveAttribute('data-opening', 'play');
  // The gateway's three documentary photographs load, decorative inside their links.
  const photos = page.locator('.gateway img');
  await expect(photos).toHaveCount(3);
  await expect
    .poll(() =>
      photos.evaluateAll((images) =>
        images.every(
          (image) =>
            (image as HTMLImageElement).naturalWidth > 0 && (image as HTMLImageElement).alt === '',
        ),
      ),
    )
    .toBe(true);
  const look = () =>
    page.evaluate(() => {
      const style = (selector: string, pseudo?: string) =>
        getComputedStyle(document.querySelector(selector)!, pseudo);
      return {
        perakVeil: Number(style('.portal--perak .portal__window', '::before').opacity),
        perakScale: style('.portal--perak img').scale,
        penangFilter: style('.portal--penang img').filter,
        strand: style('.first-thread__strands path:nth-child(2)').strokeWidth,
        penangStrand: Number(style('.first-thread__strands path:nth-child(1)').opacity),
        // The sill draws in from both corners to meet the strand (8D.1B signature motion).
        perakSill: style('.portal--perak .portal__window', '::after').backgroundSize,
        knot: style('.first-thread__knot').fill,
        halo: Number(style('.first-thread__halo').opacity),
      };
    });
  const unfocusedKnot = (await look()).knot;
  const perak = page.getByRole('link', { name: '02 Perak The Echoes of Time' });
  await expect(perak).toHaveAttribute('href', '#perak');
  await perak.focus();
  // Its veil lifts, its scene comes nearer, its sill and strand light; the others quieten;
  // then the knot answers (gold, with a soft light).
  await expect.poll(async () => (await look()).perakVeil).toBe(0);
  await expect.poll(async () => (await look()).perakScale).toBe('1.045');
  await expect.poll(async () => (await look()).penangFilter).toContain('brightness');
  await expect.poll(async () => (await look()).strand).toBe('2px');
  await expect.poll(async () => (await look()).penangStrand).toBe(0.4);
  await expect.poll(async () => (await look()).perakSill).toBe('50% 100%, 50% 100%');
  await expect.poll(async () => (await look()).knot).not.toBe(unfocusedKnot);
  await expect.poll(async () => (await look()).halo).toBe(0.3);

  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#perak$/);
  await expect(page.locator('#perak')).toBeFocused();
  await expect(page.locator('html')).toHaveAttribute('data-chapter', 'perak');
  await expect.poll(async () => (await look()).perakVeil).toBe(1);
});

/*
 * The departure (Phase 8D.1B signature motion): scrolling from the opening into Penang,
 * the masthead, the windows and the call to begin recede with the scroll, while the knot
 * and the braid stay at full strength and the 3D thread stays joined to the braid; it
 * reverses exactly on the way back. Native scrolling throughout: the page's length is
 * unchanged and nothing holds the scroll. Under reduced motion the opening simply scrolls.
 */
const departure = (page: Page) =>
  page.evaluate(() => {
    const opacity = (selector: string) =>
      Number(getComputedStyle(document.querySelector(selector)!).opacity);
    return {
      masthead: opacity('.hero__masthead'),
      gateway: opacity('.gateway'),
      strands: opacity('.first-thread__strands'),
      invite: opacity('.hero__invite'),
      weave: opacity('.first-thread__weave'),
      knot: opacity('.first-thread__knot'),
      length: document.documentElement.scrollHeight,
    };
  });

test('1440px: the opening recedes into Penang as the reader scrolls, and returns', async ({
  page,
}) => {
  await openStory(page);
  await expect(page.locator('section.hero')).not.toHaveAttribute('data-opening', {
    timeout: 10_000,
  });
  const rest = await departure(page);
  expect(rest).toMatchObject({ masthead: 1, gateway: 1, strands: 1, invite: 1, weave: 1, knot: 1 });

  const at = async (share: number) => {
    await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), Math.round(900 * share));
    await page.evaluate(() => new Promise(requestAnimationFrame));
    return departure(page);
  };
  // Four tenths of a screen: the masthead has gone, the windows are going, the braid stays.
  const third = await at(0.4);
  expect(third.masthead).toBeLessThan(0.05);
  expect(third.gateway).toBeGreaterThan(0.2);
  expect(third.gateway).toBeLessThan(0.8);
  expect(third.invite).toBe(1);
  expect(third).toMatchObject({ weave: 1, knot: 1 });
  // Further: the windows have gone and the call to begin is going; the braid still stays.
  const further = await at(0.65);
  expect(further.gateway).toBe(0);
  expect(further.strands).toBeCloseTo(0.3, 1);
  expect(further.invite).toBeLessThan(1);
  expect(further).toMatchObject({ weave: 1, knot: 1 });
  // On into Penang, then back: every part returns as the scroll does, and the page's
  // length never changes (no pinned sequence).
  await page.evaluate(() =>
    document.querySelector('#penang')!.scrollIntoView({ behavior: 'instant', block: 'start' }),
  );
  await expect(page.locator('html')).toHaveAttribute('data-chapter', 'penang');
  const back = await at(0.4);
  expect(back.masthead).toBeCloseTo(third.masthead, 2);
  expect(back.gateway).toBeCloseTo(third.gateway, 2);
  expect(await at(0)).toEqual(rest);
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'opening');
  await expect(page.locator('svg.first-thread')).toHaveAttribute('data-joined');
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the opening is complete at once and simply scrolls away', async ({ page }) => {
    await openStory(page);
    await expect(page.locator('section.hero')).not.toHaveAttribute('data-opening');
    await page.evaluate(() => scrollTo({ top: 450, behavior: 'instant' }));
    await page.evaluate(() => new Promise(requestAnimationFrame));
    expect(await departure(page)).toMatchObject({
      masthead: 1,
      gateway: 1,
      strands: 1,
      invite: 1,
      weave: 1,
      knot: 1,
    });
  });
});
