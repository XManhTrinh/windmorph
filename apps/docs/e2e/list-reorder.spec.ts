import { expect, test, type Page } from '@playwright/test';
import { MODES } from './shots';
import { samplePaintedFrames } from './painted-frames';
import { openStory } from './story';

const STORY = 'components-list--reorder';

const rowNames = (page: Page) =>
  page
    .getByRole('grid', { name: 'Playlist' })
    .getByRole('row')
    .evaluateAll((rows) =>
      rows.map((row) => row.querySelector('[data-slot="headline"]')!.textContent),
    );

/** The centre of a row's handle, once it has loaded. */
async function handleAt(page: Page, name: string) {
  const handle = page.getByRole('button', { name: `Reorder ${name}` });
  await expect(handle).toBeVisible();
  const box = (await handle.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test.describe('List reorder', () => {
  for (const mode of MODES) {
    test(`screenshot · at rest · ${mode}`, async ({ page }) => {
      await openStory(page, STORY, { mode });
      await handleAt(page, 'Overture');
      await expect(page.getByTestId('reorder')).toHaveScreenshot(`reorder-rest-${mode}.png`);
    });
  }

  test('screenshot · a lifted item, level 4 with large corners, the others making room', async ({
    page,
  }) => {
    await openStory(page, STORY);
    const from = await handleAt(page, 'Harbour lights');
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x, from.y + 40, { steps: 4 });
    const lifted = page.getByRole('row', { name: /Harbour lights/ });
    await expect(lifted).toHaveAttribute('data-dragged', 'true');
    await page.waitForTimeout(600);
    expect(
      await lifted.evaluate((row) => {
        const style = getComputedStyle(row);
        return { radius: style.borderTopLeftRadius, shadow: style.boxShadow !== 'none' };
      }),
    ).toEqual({ radius: '16px', shadow: true });
    await expect(page.getByTestId('reorder')).toHaveScreenshot('reorder-lifted.png');
    await page.mouse.up();
  });

  test('a mouse drag: the item follows the pointer one to one, and lands where it is dropped', async ({
    page,
  }) => {
    await openStory(page, STORY);
    const from = await handleAt(page, 'Overture');
    const row = page.getByRole('row', { name: /Overture/ });
    const start = (await row.boundingBox())!.y;
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x, from.y + 100, { steps: 10 });
    // Its top 100px down, as the pointer.
    expect((await row.boundingBox())!.y - start).toBeCloseTo(100, 0);
    await page.mouse.up();
    await expect
      .poll(() => rowNames(page))
      .toEqual(['Harbour lights', 'Overture', 'Night market', 'River walk', 'Finale']);
    // A drag isn't a press: no menu.
    await expect(page.getByRole('menu')).toHaveCount(0);
  });

  test('the rows it passes slide out of its way, every frame, never jumping', async ({ page }) => {
    await openStory(page, STORY);
    const from = await handleAt(page, 'Overture');
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x, from.y + 10, { steps: 2 });
    const frames = await samplePaintedFrames<number>(
      page,
      `[...document.querySelectorAll('[role="row"]')].find((r) => r.textContent.includes('Harbour lights')).getBoundingClientRect().top`,
      () => page.mouse.move(from.x, from.y + 90, { steps: 1 }),
      700,
    );
    await page.mouse.up();
    const trace = frames.map((top) => Math.round(top)).join(' ');
    // It moved up by about a row…
    expect(frames[0]! - frames.at(-1)!, trace).toBeGreaterThan(40);
    // …only up, and over several frames, no step larger than half of it.
    for (let index = 1; index < frames.length; index += 1) {
      expect(frames[index]!, trace).toBeLessThanOrEqual(frames[index - 1]! + 0.5);
      expect(frames[index - 1]! - frames[index]!, trace).toBeLessThan(
        (frames[0]! - frames.at(-1)!) / 2,
      );
    }
  });

  test('Escape during a drag puts the item back', async ({ page }) => {
    await openStory(page, STORY);
    const from = await handleAt(page, 'Night market');
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x, from.y - 120, { steps: 8 });
    await page.keyboard.press('Escape');
    await page.mouse.up();
    expect(await rowNames(page)).toEqual([
      'Overture',
      'Harbour lights',
      'Night market',
      'River walk',
      'Finale',
    ]);
  });

  test('the disabled item is a wall: an item dragged past it stops above it', async ({ page }) => {
    await openStory(page, STORY);
    const from = await handleAt(page, 'Night market');
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x, from.y + 400, { steps: 12 });
    await page.mouse.up();
    await expect
      .poll(() => rowNames(page))
      .toEqual(['Overture', 'Harbour lights', 'River walk', 'Night market', 'Finale']);
    await expect(page.getByRole('button', { name: 'Reorder Finale' })).toBeDisabled();
  });

  test('the keyboard: → to the handle, Enter for its menu, focus back on the moved row', async ({
    page,
  }) => {
    await openStory(page, STORY);
    await handleAt(page, 'Overture');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('row', { name: /Overture/ })).toBeFocused();
    await page.keyboard.press('ArrowRight');
    const handle = page.getByRole('button', { name: 'Reorder Overture' });
    await expect(handle).toBeFocused();
    await page.keyboard.press('Enter');
    const menu = page.getByRole('menu', { name: 'Reorder Overture' });
    await expect(menu).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect
      .poll(() => rowNames(page))
      .toEqual(['Harbour lights', 'Overture', 'Night market', 'River walk', 'Finale']);
    // Focus comes back with the menu closing, to the moved row (the grid list's tab stop)…
    await expect(page.getByRole('row', { name: /Overture/ })).toBeFocused();
    // …and ↓ moves on to the next row, as in any grid list.
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('row', { name: /Night market/ })).toBeFocused();
  });

  test('a leading handle sits first, before the avatar', async ({ page }) => {
    await openStory(page, STORY, {}, { reorderHandle: 'leading' });
    const handle = await handleAt(page, 'Overture');
    const avatar = (await page
      .getByRole('row', { name: /Overture/ })
      .locator('[data-slot="leading"] > :last-child')
      .boundingBox())!;
    expect(handle.x).toBeLessThan(avatar.x);
  });

  test('a one-line item keeps its height with the handle', async ({ page }) => {
    await openStory(page, STORY);
    await handleAt(page, 'Overture');
    // Two lines (a supporting text), 72px, as without a handle.
    expect((await page.getByRole('row', { name: /Overture/ }).boundingBox())!.height).toBeCloseTo(
      72,
      0,
    );
  });
});
