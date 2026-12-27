import { expect, test, type Locator, type Page } from '@playwright/test';
import { openStory } from './story';

/*
 * What is open over the page (docs/plans/open-surfaces.md): the hooks against what the browser
 * draws, a native dialog among it.
 */

const open = async (page: Page) => {
  await page.setViewportSize({ width: 900, height: 700 });
  await openStory(page, 'foundations-open-surfaces--open-surfaces');
};
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const modal = (page: Page) => page.getByTestId('modal');
const boxes = (page: Page) => page.getByTestId('box');
/** The dashed line lies round what it is told of, to the pixel. */
const roundOf = async (box: Locator, popup: Locator) => {
  await expect
    .poll(async () => {
      const [a, b] = [await box.boundingBox(), await popup.boundingBox()];
      return a && b
        ? Math.max(
            Math.abs(a.x - b.x),
            Math.abs(a.y - b.y),
            Math.abs(a.width - b.width),
            Math.abs(a.height - b.height),
          )
        : Infinity;
    })
    .toBeLessThan(1);
};

test('a dialog, a sheet and a native dialog are modals until they have gone', async ({ page }) => {
  await open(page);
  await expect(modal(page)).toHaveText('No modal is open');
  for (const name of ['Dialog', 'Sheet']) {
    await button(page, name).click();
    await expect(modal(page)).toHaveText('A modal is open');
    await page.keyboard.press('Escape');
    // Its exit plays under it.
    expect(await page.locator('[data-exiting]').count()).toBeGreaterThan(0);
    await expect(modal(page)).toHaveText('A modal is open');
    await expect(page.locator('[data-exiting]')).toHaveCount(0);
    await expect(modal(page)).toHaveText('No modal is open');
  }
  await button(page, 'Native dialog').click();
  await expect(modal(page)).toHaveText('A modal is open');
  await page.keyboard.press('Escape');
  await expect(modal(page)).toHaveText('No modal is open');
  await button(page, 'Native dialog').click();
  await expect(modal(page)).toHaveText('A modal is open');
  await page.getByRole('button', { name: 'Agree' }).click();
  await expect(modal(page)).toHaveText('No modal is open');
});

test('the dialog around an element is not over it, a native one over that is', async ({ page }) => {
  await open(page);
  await button(page, 'Dialog').click();
  const inside = page.getByTestId('inside');
  await expect(inside).toHaveText('Under none');
  await button(page, 'Native over it').click();
  await expect(inside).toHaveText('Under another modal');
  await page.keyboard.press('Escape');
  await expect(inside).toHaveText('Under none');
});

test('the boxes are where the popups are drawn, a submenu’s too', async ({ page }) => {
  await open(page);
  await expect(boxes(page)).toHaveCount(0);
  await button(page, 'Menu').click();
  const popups = page.locator('[data-overlay-placement]');
  await expect(boxes(page)).toHaveCount(1);
  await roundOf(boxes(page), popups.first());
  await page.getByRole('menuitem', { name: 'Move to' }).click();
  await expect(boxes(page)).toHaveCount(2);
  await roundOf(boxes(page).nth(1), popups.nth(1));
  await expect(modal(page)).toHaveText('No modal is open');
  // Each press outside closes the one on top.
  for (const left of [1, 0]) {
    await page.mouse.click(880, 690);
    await expect(popups).toHaveCount(left);
    await expect(boxes(page)).toHaveCount(left);
  }
});

test('a list of options keeps its box as the window changes', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /Town/ }).click();
  await expect(boxes(page)).toHaveCount(1);
  const list = page
    .locator('div', { has: page.getByRole('listbox') })
    .locator('xpath=.')
    .last();
  await expect(list).toBeVisible();
  const before = (await boxes(page).boundingBox())!;
  await page.setViewportSize({ width: 700, height: 480 });
  await expect.poll(async () => (await boxes(page).boundingBox())!.y).not.toBe(before.y);
  const options = (await page.getByRole('listbox').boundingBox())!;
  const box = (await boxes(page).boundingBox())!;
  expect(options.x).toBeGreaterThanOrEqual(box.x - 1);
  expect(options.y).toBeGreaterThanOrEqual(box.y - 1);
  expect(options.x + options.width).toBeLessThanOrEqual(box.x + box.width + 1);
  expect(options.y + options.height).toBeLessThanOrEqual(box.y + box.height + 1);
});

test('the box of an overlay moves with the page as it scrolls', async ({ page }) => {
  await open(page);
  await button(page, 'Note').click();
  const note = page.getByTestId('note');
  await roundOf(boxes(page), note);
  const before = (await note.boundingBox())!;
  await page.mouse.move(450, 600);
  await page.mouse.wheel(0, 240);
  await expect.poll(async () => (await note.boundingBox())!.y).toBeCloseTo(before.y - 240, 0);
  await roundOf(boxes(page), note);
});

test('the box follows an overlay that script moves, or content above it', async ({ page }) => {
  await open(page);
  await button(page, 'Note').click();
  const note = page.getByTestId('note');
  await roundOf(boxes(page), note);
  // The button's own transitions end with an event, and none is to come from here on.
  await page.mouse.move(890, 5);
  await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
  const top = async () => (await note.boundingBox())!.y;
  const before = await top();
  await note.evaluate((element) => {
    element.parentElement!.style.translate = '0 40px';
  });
  expect(await top()).toBeCloseTo(before + 40, 0);
  await roundOf(boxes(page), note);
  await page.getByTestId('modal').evaluate((element) => {
    element.style.paddingTop = '60px';
  });
  expect(await top()).toBeCloseTo(before + 100, 0);
  await roundOf(boxes(page), note);
});

test('the box stays round an overlay in every frame of its animation', async ({ page }) => {
  await open(page);
  await button(page, 'Note').click();
  const note = page.getByTestId('note');
  await roundOf(boxes(page), note);
  const animations: Record<string, (element: HTMLElement) => void> = {
    'by script': (element) => {
      element.animate([{}, { transform: 'translateX(200px)' }], {
        duration: 300,
        fill: 'forwards',
      });
    },
    'of the stylesheet': (element) => {
      const sheet = document.createElement('style');
      sheet.textContent = '@keyframes away { to { translate: 0 120px; } }';
      document.head.append(sheet);
      element.style.animation = 'away 300ms both';
    },
  };
  for (const [name, animate] of Object.entries(animations)) {
    await note.evaluate(animate);
    const { apart, moved } = await page.evaluate(async () => {
      const rect = (id: string) =>
        document.querySelector(`[data-testid="${id}"]`)!.getBoundingClientRect();
      const [start, end] = [rect('note'), performance.now() + 400];
      let [apart, moved] = [0, 0];
      while (performance.now() < end) {
        await new Promise(requestAnimationFrame);
        // Once the frame has done its own work.
        await new Promise((resolve) => setTimeout(resolve));
        const [box, note] = [rect('box'), rect('note')];
        apart = Math.max(apart, Math.abs(box.x - note.x), Math.abs(box.y - note.y));
        moved = Math.max(moved, Math.abs(note.x - start.x), Math.abs(note.y - start.y));
      }
      return { apart, moved };
    });
    expect(moved, name).toBeGreaterThan(50);
    expect(apart, name).toBeLessThan(1);
  }
});
