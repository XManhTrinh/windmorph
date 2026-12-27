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
