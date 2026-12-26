import { expect, test, type Page } from '@playwright/test';
import { layoutSafetySuite } from './layout-safety';
import { MODES, THEMES } from './shots';
import { openStory } from './story';

/** Visible extents of the slides (their masks' clip boxes), relative to the carousel. */
async function visible(page: Page, count: number) {
  return page.getByTestId('carousel').evaluate((root, n) => {
    const origin = root.getBoundingClientRect();
    const out: { x: number; size: number }[] = [];
    for (let i = 0; i < n; i++) {
      const mask = root.querySelector(`[data-testid="slide-${i}"]`)!.parentElement!;
      const box = mask.getBoundingClientRect();
      const inset = /inset\(0px ([\d.]+)px/.exec(getComputedStyle(mask).clipPath);
      const cut = inset ? Number(inset[1]) : 0;
      out.push({ x: Math.round(box.x - origin.x + cut), size: Math.round(box.width - 2 * cut) });
    }
    return out;
  }, count);
}

const frame = (page: Page) =>
  page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

test.describe('Carousel visual regression', () => {
  for (const theme of THEMES) {
    for (const mode of MODES) {
      test(`multi-browse · ${theme} · ${mode}`, async ({ page }) => {
        await openStory(page, 'components-carousel--multi-browse', { theme, mode });
        await expect(page.getByTestId('frame')).toHaveScreenshot(
          `multi-browse-${theme}-${mode}.png`,
        );
      });
    }
  }

  for (const story of ['uncontained', 'hero', 'vertical', 'multi-aspect', 'full-screen'] as const) {
    test(story, async ({ page }) => {
      await openStory(page, `components-carousel--${story}`);
      await expect(page.getByTestId('frame')).toHaveScreenshot(`${story}.png`);
    });
  }

  test('multi-browse · rtl', async ({ page }) => {
    await openStory(page, 'components-carousel--multi-browse', { dir: 'rtl' });
    await expect(page.getByTestId('frame')).toHaveScreenshot('multi-browse-rtl.png');
  });
});

/** Turns the page round as an app's own script does: nothing renders for it. */
const turn = (page: Page, dir: 'ltr' | 'rtl') =>
  page.getByTestId('carousel').evaluate((root, to) => {
    root.closest<HTMLElement>('[dir]')!.dir = to;
  }, dir);

// The items kept the other direction's translations until a scroll, a hero's second one wholly
// out of sight (2026-12-26).
test.describe('Carousel in a page that turns round while it is open', () => {
  const STORIES = {
    'multi-browse': 8,
    hero: 6,
    uncontained: 8,
    'multi-aspect': 6,
    'full-screen': 4,
    vertical: 6,
  };
  for (const [story, items] of Object.entries(STORIES)) {
    test(`${story} lies as if opened that way`, async ({ page }) => {
      const opened = async (dir: 'ltr' | 'rtl') => {
        await openStory(page, `components-carousel--${story}`, { dir });
        const count = Math.min(items, await page.locator('[data-testid^="slide-"]').count());
        return { count, places: await visible(page, count) };
      };
      const rtl = await opened('rtl');
      const ltr = await opened('ltr');
      expect(rtl.count).toBeGreaterThan(1);
      await turn(page, 'rtl');
      await frame(page);
      expect(await visible(page, rtl.count)).toEqual(rtl.places);
      await turn(page, 'ltr');
      await frame(page);
      expect(await visible(page, ltr.count)).toEqual(ltr.places);
    });
  }
});

test.describe('Carousel container, full-screen and uncontained', () => {
  for (const mode of ['light', 'dark'] as const) {
    test(`items are filled with the surface colour · ${mode}`, async ({ page }) => {
      await openStory(page, 'components-carousel--multi-browse', { mode });
      const [fill, surface] = await page.getByTestId('slide-0').evaluate((slide) => {
        const probe = document.createElement('div');
        probe.style.backgroundColor = 'var(--md-sys-color-surface)';
        slide.parentElement!.append(probe);
        const colours = [
          getComputedStyle(slide.parentElement!).backgroundColor,
          getComputedStyle(probe).backgroundColor,
        ];
        probe.remove();
        return colours;
      });
      expect(fill).toBe(surface);
      expect(fill).not.toBe('rgba(0, 0, 0, 0)');
    });
  }

  test('full-screen items fill the frame edge to edge, with no corners even when pressed', async ({
    page,
  }) => {
    await openStory(page, 'components-carousel--full-screen');
    const mask = page.getByTestId('slide-0').locator('..');
    expect(await mask.evaluate((el) => getComputedStyle(el).clipPath)).toBe('inset(0px)');
    expect(await mask.evaluate((el) => getComputedStyle(el.parentElement!).borderRadius)).toBe(
      '0px',
    );
    expect(
      await page
        .getByTestId('carousel')
        .evaluate((el) => getComputedStyle(el).getPropertyValue('--m3-carousel-pressed-corner')),
    ).toBe('0px');
    const frameBox = (await page.getByTestId('frame').boundingBox())!;
    const maskBox = (await mask.boundingBox())!;
    expect(maskBox).toEqual(frameBox);
  });

  test('uncontained items keep one size while on screen and flow past the edge', async ({
    page,
  }) => {
    await openStory(page, 'components-carousel--uncontained');
    const scroller = page.getByTestId('carousel').locator('> div');
    for (const offset of [0, 344, 574]) {
      await scroller.evaluate((el, left) => el.scrollTo({ left, behavior: 'instant' }), offset);
      await frame(page);
      const items = await visible(page, 8);
      // Every item is its full 180px (itemSize), unclipped, 8px apart.
      for (const item of items) expect(item.size).toBe(180);
      for (let i = 1; i < items.length; i++) expect(items[i]!.x - items[i - 1]!.x).toBe(188);
      // Some item runs past the end edge, uncropped.
      expect(items.some((item) => item.x < 412 && item.x + item.size > 412)).toBe(true);
    }
    expect(
      await page
        .getByTestId('slide-0')
        .evaluate((el) => getComputedStyle(el.parentElement!).clipPath),
    ).toContain('round 28px');
  });
});

test.describe('Carousel items that are links (2026-11-15)', () => {
  test('a press follows the link; a drag across the carousel does not', async ({ page }) => {
    await openStory(page, 'components-carousel--links');
    const carousel = page.getByTestId('carousel');
    const first = carousel.getByRole('link', { name: 'Recipe 1', exact: true });
    await expect(first).toHaveAttribute('href', '#recipe-1');
    const box = (await first.boundingBox())!;
    const scroller = carousel.locator('[data-slot="item"]').first().locator('..');
    const scrolled = () => scroller.evaluate((element) => element.scrollLeft);
    expect(await scrolled()).toBe(0);
    // A mouse drag that scrolls the carousel ends on a link: it opens nothing.
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 - 60, box.y + box.height / 2, { steps: 6 });
    // The drag scrolled the carousel: one that starts on a link isn't the link's own drag and
    // drop, which would take the pointer away (2026-11-16). Read before the release, after
    // which the carousel snaps back.
    expect(await scrolled()).toBeGreaterThan(40);
    await page.mouse.up();
    expect(await page.evaluate(() => location.hash)).toBe('');
    // A press opens it.
    await carousel.getByRole('link', { name: 'Recipe 2' }).click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('#recipe-2');
  });

  test('each item says its size; the focal item is reported once scrolling settles', async ({
    page,
  }) => {
    await openStory(page, 'components-carousel--links');
    const items = page.getByTestId('carousel').getByRole('group');
    await expect(items.first()).toHaveAttribute('data-size', 'large');
    await expect(items.nth(9)).toHaveAttribute('data-size', 'small');
    const openness = (index: number) =>
      items
        .nth(index)
        .evaluate((el) =>
          Number(getComputedStyle(el).getPropertyValue('--m3-carousel-item-openness')),
        );
    expect(await openness(0)).toBe(1);
    expect(await openness(9)).toBe(0);
    await page
      .getByTestId('carousel')
      .locator('[data-slot="item"]')
      .first()
      .evaluate((item) => {
        item.parentElement!.scrollBy({ left: 600, behavior: 'instant' });
      });
    await expect(page.getByTestId('focal')).not.toHaveText('Recipe 1');
    const focal =
      Number((await page.getByTestId('focal').textContent())!.replace('Recipe ', '')) - 1;
    await expect(items.nth(focal)).toHaveAttribute('data-size', 'large');
  });
});

test.describe('Carousel keylines', () => {
  test('a 360px multi-browse carousel starts 16px in, shrinking 186 · 118 · 40 to fit', async ({
    page,
  }) => {
    await openStory(page, 'components-carousel--multi-browse');
    const [a, b, c] = await visible(page, 3);
    // The 16px leading padding comes out of the large and medium items (Compose shares it
    // with the small one too, leaving it 34.67px); small items keep the spec's 40px minimum.
    expect(a!.x).toBe(16);
    expect(a!.size).toBe(178);
    expect(b!.size).toBe(110);
    expect(c!.size).toBe(40);
    expect(c!.x + c!.size).toBe(360);
    const corner = await page
      .getByTestId('slide-0')
      .evaluate((el) => getComputedStyle(el.parentElement!).clipPath);
    expect(corner).toContain('round 28px');
  });

  test('scrolling to the end mirrors the arrangement against the end edge', async ({ page }) => {
    await openStory(page, 'components-carousel--multi-browse');
    const scroller = page.getByTestId('carousel').locator('> div');
    await scroller.evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: 'instant' }));
    await frame(page);
    const all = await visible(page, 10);
    // The arrangement ends 16px before the end edge (the trailing padding).
    expect(all[9]!.x + all[9]!.size).toBe(344);
    expect(all[9]!.size).toBe(178);
    expect(all[8]!.size).toBe(110);
    expect(all[7]!.size).toBe(40);
  });

  for (const story of ['multi-browse', 'hero'] as const) {
    test(`small items stay 40–56px at the start and the end · ${story}`, async ({ page }) => {
      await openStory(page, `components-carousel--${story}`);
      const carousel = page.getByTestId('carousel').first();
      const scroller = carousel.locator('> div');
      const width = await carousel.evaluate((el) => el.getBoundingClientRect().width);
      for (const end of [false, true]) {
        if (end)
          await scroller.evaluate((el) =>
            el.scrollTo({ left: el.scrollWidth, behavior: 'instant' }),
          );
        await frame(page);
        const count = await carousel.locator('[role="group"]').count();
        const items = (await visible(page, count)).filter(
          (item) => item.x + item.size > 0 && item.x < width && item.size > 0,
        );
        // Whatever is on screen, cut by neither edge, is at least the small minimum.
        for (const item of items.filter((i) => i.x >= 0 && i.x + i.size <= width))
          expect(item.size).toBeGreaterThanOrEqual(40);
      }
    });
  }

  test('items take focus (not the container); arrows move it and scroll to the item', async ({
    page,
  }) => {
    await openStory(page, 'components-carousel--multi-browse');
    const scroller = page.getByTestId('carousel').locator('> div');
    expect(await scroller.getAttribute('tabindex')).toBeNull();
    await page.keyboard.press('Tab');
    const slide = (n: number) => page.getByRole('group', { name: `${n} of 10` });
    await expect(slide(1)).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(slide(2)).toBeFocused();
    await expect.poll(() => scroller.evaluate((el) => Math.round(el.scrollLeft))).toBe(194);
    await frame(page);
    const items = await visible(page, 3);
    expect(items[1]).toEqual({ x: 0, size: 186 });
  });

  test('multi-browse flings across several items before snapping', async ({ page }) => {
    await openStory(page, 'components-carousel--multi-browse');
    const stop = await page
      .getByTestId('slide-0')
      .evaluate((el) => getComputedStyle(el.parentElement!.parentElement!).scrollSnapStop);
    expect(stop).toBe('normal');
  });

  test('a mouse let go outside scrolls nothing as it comes back (2026-12-24)', async ({ page }) => {
    await openStory(page, 'components-carousel--multi-browse');
    const box = (await page.getByTestId('carousel').boundingBox())!;
    const scroller = page.getByRole('group').first().locator('..');
    // Out over the top edge in one move, so the carousel hears neither a move nor the release.
    await page.mouse.move(box.x + 200, box.y + 40);
    await page.mouse.down();
    await page.mouse.move(box.x + 200, box.y - 8);
    await page.mouse.up();
    await page.mouse.move(box.x + 100, box.y + 40, { steps: 4 });
    expect(await scroller.evaluate((element) => element.scrollLeft)).toBe(0);
    await expect(scroller).not.toHaveAttribute('data-dragging');
  });

  test('pressing an item activates it, with a state layer and tighter corners', async ({
    page,
  }) => {
    await openStory(page, 'components-carousel--actionable');
    const slide = page.getByRole('group', { name: '1 of 10' });
    const mask = page.getByTestId('slide-0').locator('..');
    await slide.hover();
    await expect(mask.locator('> span')).toHaveAttribute('data-hovered', 'true');
    await page.mouse.down();
    await expect
      .poll(() => mask.evaluate((el) => getComputedStyle(el).clipPath))
      .toContain('round 20px');
    await page.mouse.up();
    await expect(page.getByTestId('last-action')).toHaveText('Opened album 1');
    await slide.focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('button', { name: 'Show all' })).toBeFocused();
  });

  test('reduced motion keeps every item large and unmasked', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openStory(page, 'components-carousel--multi-browse');
    const sizes = await page.getByTestId('carousel').evaluate((root) =>
      Array.from(root.querySelectorAll('[role="group"]'), (group) => {
        const mask = group.firstElementChild as HTMLElement;
        return [Math.round(group.getBoundingClientRect().width), mask.style.clipPath];
      }),
    );
    expect(sizes.slice(0, 3)).toEqual([
      [186, ''],
      [186, ''],
      [186, ''],
    ]);
    await expect(page.getByTestId('frame')).toHaveScreenshot('multi-browse-reduced-motion.png');
  });

  test('multi-aspect items keep their widths between 9:16 and 16:9', async ({ page }) => {
    await openStory(page, 'components-carousel--multi-aspect');
    const widths = await page
      .getByTestId('carousel')
      .evaluate((root) =>
        Array.from(root.querySelectorAll('[role="group"]'), (group) =>
          Math.round(group.getBoundingClientRect().width),
        ),
      );
    // 205px tall (221 less 8px padding each side): 16:9, 9:16, 1:1, 3:1 capped at 16:9, 4:5.
    expect(widths.slice(0, 5)).toEqual([364, 115, 205, 364, 164]);
  });

  test('full-screen items fill the carousel one at a time', async ({ page }) => {
    await openStory(page, 'components-carousel--full-screen');
    const box = await page.getByTestId('slide-0').boundingBox();
    expect(box).toMatchObject({ width: 270, height: 480 });
    const stop = await page
      .getByTestId('slide-0')
      .evaluate((el) => getComputedStyle(el.parentElement!.parentElement!).scrollSnapStop);
    expect(stop).toBe('always');
  });

  test('RTL starts at the right edge', async ({ page }) => {
    await openStory(page, 'components-carousel--multi-browse', { dir: 'rtl' });
    const [a, b] = await visible(page, 2);
    expect(a!.x + a!.size).toBe(344);
    expect(b!.size).toBe(110);
  });

  test('vertical carousels scroll on y with the same keylines', async ({ page }) => {
    await openStory(page, 'components-carousel--vertical');
    const box = await page.getByTestId('slide-0').evaluate((el) => {
      const mask = el.parentElement!;
      return { height: Math.round(mask.getBoundingClientRect().height) };
    });
    expect(box.height).toBe(240);
    // The second item is masked top and bottom, not at the sides.
    const clip = await page
      .getByTestId('slide-1')
      .evaluate((el) => getComputedStyle(el.parentElement!).clipPath);
    expect(clip).toMatch(/^inset\([1-9][\d.]*px 0px/);
  });
});

test.describe('Carousel layout safety', () => {
  layoutSafetySuite('components-carousel--layout-override', {
    height: 200,
    width: 360,
    radius: '0px',
    interactive: false,
  });
});

test.describe('Carousel touch scrolling', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  // Overscroll is contained on the carousel's own axis only (2026-10-15): a vertical swipe
  // that starts on a horizontal carousel still scrolls the page.
  test('a vertical swipe on a horizontal carousel scrolls the page', async ({ page }) => {
    await openStory(page, 'components-carousel--multi-browse');
    const carousel = page.getByTestId('carousel');
    await carousel.evaluate((el) => {
      document.body.style.minHeight = '4000px';
      window.scrollTo(0, 0);
      el.scrollIntoView({ block: 'center' });
    });
    const box = (await carousel.boundingBox())!;
    const before = await page.evaluate(() => window.scrollY);
    // A one-finger drag through the browser's own gesture handling: raw touch events, which
    // scroll the page the same way in Chromium on macOS and Linux (a synthesized scroll
    // gesture didn't on Linux).
    const cdp = await page.context().newCDPSession(page);
    const x = Math.round(box.x + box.width / 2);
    const y = Math.round(box.y + box.height / 2);
    const point = (t: number) => ({ x, y: y - 250 * t });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(0)] });
    for (let step = 1; step <= 12; step++) {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [point(step / 12)],
      });
      await page.waitForTimeout(16);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();
    await page.waitForTimeout(300);
    expect((await page.evaluate(() => window.scrollY)) - before).toBeGreaterThan(150);
  });
});
