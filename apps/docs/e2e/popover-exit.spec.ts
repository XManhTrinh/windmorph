import { expect, test, type Page } from '@playwright/test';
import { samplePaintedFrames } from './painted-frames';
import { openStory, type StoryGlobals } from './story';

/*
 * A popover closing never makes the page scroll (2026-12-06). React Aria stops placing a
 * popover once its state closes, so a menu whose items changed as it closed (an item that
 * switches who the person acts as) kept the place worked out for its old size, ran past the
 * window and gave the page scroll bars until it had gone. Every painted frame of the exit is
 * read: the page's overflow on both axes, the popover's box and its words.
 */

/** A narrow window, as the report's, with room below the trigger for the old menu only. */
const WINDOW = { width: 480, height: 360 };

interface Frame {
  overX: number;
  overY: number;
  box: { left: number; right: number; top: number; bottom: number } | null;
  words: string | null;
}

const READ = `(() => {
  const page = document.documentElement;
  const surface = document.querySelector('[role=menu], [role=listbox]');
  const placed = surface?.closest('[data-overlay-placement]') ?? null;
  const rect = placed?.getBoundingClientRect();
  return {
    overX: page.scrollWidth - page.clientWidth,
    overY: page.scrollHeight - page.clientHeight,
    box: rect ? { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom } : null,
    words: surface?.textContent ?? null,
  };
})()`;

const read = (page: Page) => page.evaluate(READ) as Promise<Frame>;

/** Waits for the page's motion to end. */
async function settle(page: Page) {
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  await page.waitForFunction(
    () => document.getAnimations().every((animation) => animation.playState !== 'running'),
    undefined,
    { polling: 'raf' },
  );
}

async function openAccountMenu(page: Page, swap: 'items' | 'labels', globals: StoryGlobals = {}) {
  await page.setViewportSize(WINDOW);
  await openStory(page, 'components-menu--switch-account', globals, { swap });
  const before = await read(page);
  await page.getByRole('button', { name: 'Alex' }).click();
  await expect(page.getByRole('menu')).toBeVisible();
  await settle(page);
  return { before, open: await read(page) };
}

/** Every frame of a closing popover: no overflow beyond the page's own, on either axis. */
function expectNoPageScroll(frames: Frame[], before: Frame) {
  const worst = frames.reduce(
    (most, frame) => ({
      overX: Math.max(most.overX, frame.overX),
      overY: Math.max(most.overY, frame.overY),
    }),
    { overX: 0, overY: 0 },
  );
  expect(worst).toEqual({ overX: before.overX, overY: before.overY });
}

test.describe('A closing popover never makes the page scroll', () => {
  for (const dir of ['ltr', 'rtl'] as const) {
    for (const swap of ['items', 'labels'] as const) {
      test(`menu whose ${swap} change as it closes · ${dir}`, async ({ page }) => {
        const { before, open } = await openAccountMenu(page, swap, { dir });
        const frames = await samplePaintedFrames<Frame>(
          page,
          READ,
          () => page.getByRole('menuitem', { name: /Switch to/ }).click(),
          900,
        );
        const exiting = frames.filter((frame) => frame.box !== null);
        expect(exiting.length).toBeGreaterThan(0);
        expectNoPageScroll(frames, before);
        for (const frame of exiting) {
          // Inside the window, on every side, while it fades.
          expect(frame.box!.left).toBeGreaterThanOrEqual(0);
          expect(frame.box!.right).toBeLessThanOrEqual(WINDOW.width);
          expect(frame.box!.bottom).toBeLessThanOrEqual(WINDOW.height);
          // Items from the menu's props are held: it shows what it showed when it closed.
          if (swap === 'items') expect(frame.words).toBe(open.words);
        }
        await expect(page.getByRole('menu')).toHaveCount(0);
        await expect(page.getByRole('button', { name: 'Priya Raman' })).toBeVisible();
      });
    }
  }

  test('menu in a transformed page scrolled down: it fades where it was', async ({ page }) => {
    // A transformed `body` holds a fixed box: placed in the window's coordinates, it would
    // land as far up as the page is scrolled.
    await page.setViewportSize(WINDOW);
    await openStory(page, 'components-menu--switch-account', {}, { swap: 'labels' });
    await page.addStyleTag({
      content: 'body { transform: translateZ(0) } #storybook-root { padding-block: 400px }',
    });
    await page.evaluate(() => window.scrollTo(0, 300));
    await page.getByRole('button', { name: 'Alex' }).click();
    await expect(page.getByRole('menu')).toBeVisible();
    await settle(page);
    const open = await read(page);
    const frames = await samplePaintedFrames<Frame>(
      page,
      READ,
      () => page.getByRole('menuitem', { name: /Switch to/ }).click(),
      900,
    );
    const exiting = frames.filter((frame) => frame.box !== null);
    expect(exiting.length).toBeGreaterThan(0);
    for (const frame of exiting) {
      expect(Math.round(frame.box!.top)).toBe(Math.round(open.box!.top));
      expect(frame.box!.right).toBeLessThanOrEqual(WINDOW.width);
    }
    await expect(page.getByRole('menu')).toHaveCount(0);
  });

  test('menu under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const { before, open } = await openAccountMenu(page, 'items');
    const frames = await samplePaintedFrames<Frame>(
      page,
      READ,
      () => page.getByRole('menuitem', { name: /Switch to/ }).click(),
      900,
    );
    expectNoPageScroll(frames, before);
    for (const frame of frames.filter((each) => each.box !== null)) {
      expect(frame.words).toBe(open.words);
    }
  });

  test('menu opened again as it closes: new items, placed in the window again', async ({
    page,
  }) => {
    await openAccountMenu(page, 'items');
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    // Focus is back on the trigger at once; open it again mid-exit.
    await expect(page.getByRole('button', { name: 'Priya Raman' })).toBeFocused();
    await page.keyboard.press('Enter');
    await settle(page);
    const menu = page.getByRole('menu');
    await expect(menu.getByRole('menuitem', { name: 'Switch to Alex' })).toBeVisible();
    const frame = await read(page);
    expect(frame.words).toContain('Workshop settings and members');
    expect(frame.box!.left).toBeGreaterThanOrEqual(0);
    expect(frame.box!.right).toBeLessThanOrEqual(WINDOW.width);
    const position = await menu.evaluate(
      (element) => getComputedStyle(element.closest('[data-overlay-placement]')!).position,
    );
    expect(position).toBe('absolute');
  });

  test('autocomplete whose options filter as it closes', async ({ page }) => {
    await page.setViewportSize(WINDOW);
    await openStory(page, 'components-autocomplete--interactive');
    const before = await read(page);
    await page.getByRole('combobox', { name: 'City' }).fill('on');
    await expect(page.getByRole('listbox')).toBeVisible();
    await settle(page);
    const frames = await samplePaintedFrames<Frame>(
      page,
      READ,
      () => page.getByRole('option').first().click(),
      900,
    );
    expectNoPageScroll(frames, before);
    await expect(page.getByRole('listbox')).toHaveCount(0);
  });

  test('select closing on a choice', async ({ page }) => {
    await page.setViewportSize(WINDOW);
    await openStory(page, 'components-select--interactive');
    const before = await read(page);
    await page.getByRole('button', { name: /Sort by/ }).click();
    await expect(page.getByRole('listbox')).toBeVisible();
    await settle(page);
    const frames = await samplePaintedFrames<Frame>(
      page,
      READ,
      () => page.getByRole('option').last().click(),
      900,
    );
    expectNoPageScroll(frames, before);
    await expect(page.getByRole('listbox')).toHaveCount(0);
  });
});
