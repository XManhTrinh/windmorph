import { expect, test, type Page } from '@playwright/test';
import { gotoReady } from './navigate';

/*
 * An example's dialog, sheet or viewer keeps what it shows while it closes: state that says both
 * whether it's open and what it holds turned it into another one as it left.
 */

/** What the open dialog says in every frame from now until it has gone. */
async function wordsWhileClosing(page: Page, close: () => Promise<void>): Promise<string[]> {
  await page.evaluate(() => {
    const log = window as unknown as { words: string[]; gone: boolean };
    log.words = [];
    log.gone = false;
    const look = () => {
      const dialog = document.querySelector('[role="dialog"]:not([data-variant="standard"])');
      if (!dialog) {
        log.gone = true;
        return;
      }
      const pictures = [...dialog.querySelectorAll('img')].map((image) => image.alt);
      const words = [dialog.getAttribute('aria-label'), dialog.textContent, ...pictures].join('|');
      if (log.words.at(-1) !== words) log.words.push(words);
      requestAnimationFrame(look);
    };
    look();
  });
  await close();
  await page.waitForFunction(() => (window as unknown as { gone: boolean }).gone);
  return page.evaluate(() => (window as unknown as { words: string[] }).words);
}

const example = (page: Page, name: string) => page.locator(`[data-example="${name}"]`);
/** The open modal dialog, beside the standard sheets a page keeps open. */
const dialog = (page: Page) => page.locator('[role="dialog"]:not([data-variant="standard"])');

test('the typed date range stays a range', async ({ page }) => {
  await gotoReady(page, '/components/date-picker');
  await example(page, 'date-picker/date-input')
    .getByRole('button', { name: 'Enter a date range' })
    .click();
  await expect(dialog(page)).toBeVisible();
  const words = await wordsWhileClosing(page, () =>
    dialog(page).getByRole('button', { name: 'Cancel' }).click(),
  );
  expect(words).toHaveLength(1);
});

test('the filters sheet stays on its level', async ({ page }) => {
  await gotoReady(page, '/components/sheets');
  const open = example(page, 'sheets/sheet-side-levels').getByRole('button', { name: 'Filters' });
  await open.click();
  await dialog(page).getByText('Price').click();
  await expect(dialog(page)).toContainText('Options for price');
  await page.waitForTimeout(600);
  const words = await wordsWhileClosing(page, () => page.keyboard.press('Escape'));
  expect(words).toHaveLength(1);
  // And it opens on the first level again.
  await open.click();
  await expect(dialog(page)).toContainText('Opening hours');
});

for (const [name, url, tile] of [
  ['media-grid/media-grid-viewer', '/components/media-grid', 2],
  ['media-upload-grid/media-upload-grid-video', '/components/media-upload-grid', 1],
] as const) {
  test(`the viewer of ${name} stays on its photo`, async ({ page }) => {
    await gotoReady(page, url);
    const tiles = example(page, name).locator('img');
    await tiles.nth(tile).click();
    await expect(dialog(page)).toBeVisible();
    await page.waitForTimeout(800);
    const words = await wordsWhileClosing(page, () => page.keyboard.press('Escape'));
    expect(words).toHaveLength(1);
  });
}
