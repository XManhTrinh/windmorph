import { expect, test, type Page } from '@playwright/test';

// Back closes the dialog on top (docs/plans/close-on-back.md), under both routers. Each test
// arrives from the home page, so Back has a page to go to.
for (const route of ['/back', '/pages-back']) {
  test.describe(`Back closes dialogs · ${route}`, () => {
    const arrive = async (page: Page) => {
      await page.goto('/');
      await page.goto(route);
      await expect(page.getByRole('heading', { name: 'Back closes dialogs' })).toBeVisible();
    };
    const dialog = (page: Page, name: string) => page.getByRole('dialog', { name });

    test('Back closes the dialog and stays on the page', async ({ page }) => {
      await arrive(page);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await page.getByRole('textbox', { name: 'Note' }).fill('Buy bread');
      await page.goBack();
      await expect(dialog(page, 'New note')).toBeHidden();
      expect(new URL(page.url()).pathname).toBe(route);
      await expect(page.getByTestId('closed-count')).toHaveText('Closed 1');
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });

    test('closed by its own button, the next Back still leaves the page', async ({ page }) => {
      await arrive(page);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await page.getByRole('button', { name: 'Cancel' }).click();
      await expect(dialog(page, 'New note')).toBeHidden();
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });

    test('closed by Escape, the next Back still leaves the page', async ({ page }) => {
      await arrive(page);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await expect(dialog(page, 'New note')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog(page, 'New note')).toBeHidden();
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });

    test('opened and closed twice, one Back still leaves the page', async ({ page }) => {
      await arrive(page);
      for (let i = 0; i < 2; i += 1) {
        await page.getByRole('button', { name: 'Write a note' }).click();
        await page.getByRole('button', { name: 'Cancel' }).click();
        await expect(dialog(page, 'New note')).toBeHidden();
      }
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });

    test('"Save and go" closes the dialog and the navigation lands', async ({ page }) => {
      await arrive(page);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await page.getByRole('button', { name: 'Save and go' }).click();
      await expect(page.getByRole('heading', { name: 'Saved' })).toBeVisible();
      await page.waitForTimeout(500);
      await expect(page).toHaveURL(/\/(back\/done|pages-back-done)$/);
      await page.goBack();
      await expect(page.getByRole('heading', { name: 'Back closes dialogs' })).toBeVisible();
      await expect(dialog(page, 'New note')).toBeHidden();
      expect(new URL(page.url()).pathname).toBe(route);
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });

    test('a dialog that asks first asks on Back, and asks again on the next Back', async ({
      page,
    }) => {
      await arrive(page);
      await page.getByRole('checkbox', { name: 'Ask before discarding' }).check();
      await page.getByRole('button', { name: 'Write a note' }).click();
      await page.getByRole('textbox', { name: 'Note' }).fill('Buy bread');
      await page.goBack();
      await expect(page.getByRole('alertdialog', { name: 'Discard your note?' })).toBeVisible();
      await expect(dialog(page, 'New note')).toBeVisible();
      expect(new URL(page.url()).pathname).toBe(route);
      await page.getByRole('button', { name: 'Keep editing' }).click();
      await page.goBack();
      await expect(page.getByRole('alertdialog', { name: 'Discard your note?' })).toBeVisible();
      await page.getByRole('button', { name: 'Discard' }).click();
      await expect(dialog(page, 'New note')).toBeHidden();
      expect(new URL(page.url()).pathname).toBe(route);
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });

    test('Back closes the dialog on top first', async ({ page }) => {
      await arrive(page);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await page.getByRole('button', { name: 'Formatting help' }).click();
      await expect(dialog(page, 'Formatting help')).toBeVisible();
      await page.goBack();
      await expect(dialog(page, 'Formatting help')).toBeHidden();
      await expect(dialog(page, 'New note')).toBeVisible();
      await page.goBack();
      await expect(dialog(page, 'New note')).toBeHidden();
      expect(new URL(page.url()).pathname).toBe(route);
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });
    test('after a Back, a dialog opened again over the first closes alone', async ({ page }) => {
      await arrive(page);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await page.getByRole('button', { name: 'Formatting help' }).click();
      await page.goBack();
      await expect(dialog(page, 'Formatting help')).toBeHidden();
      await page.waitForTimeout(300);
      await page.getByRole('button', { name: 'Formatting help' }).click();
      await expect(dialog(page, 'Formatting help')).toBeVisible();
      await page.goBack();
      await expect(dialog(page, 'Formatting help')).toBeHidden();
      await expect(dialog(page, 'New note')).toBeVisible();
      await page.goBack();
      await expect(dialog(page, 'New note')).toBeHidden();
      expect(new URL(page.url()).pathname).toBe(route);
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });

    test('after a Back, the dialog below closed by its button leaves one Back to the page', async ({
      page,
    }) => {
      await arrive(page);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await page.getByRole('button', { name: 'Formatting help' }).click();
      await page.goBack();
      await expect(dialog(page, 'Formatting help')).toBeHidden();
      await page.waitForTimeout(300);
      await page.getByRole('button', { name: 'Cancel' }).click();
      await expect(dialog(page, 'New note')).toBeHidden();
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });

    for (const close of ['Back', 'Cancel'] as const) {
      test(`the router rewriting the entry's state, then ${close}`, async ({ page }) => {
        await arrive(page);
        await page.getByRole('button', { name: 'Write a note' }).click();
        await page.getByRole('button', { name: 'Refresh data' }).click();
        await page.waitForTimeout(500);
        await expect(dialog(page, 'New note')).toBeVisible();
        if (close === 'Back') await page.goBack();
        else await page.getByRole('button', { name: 'Cancel' }).click();
        await expect(dialog(page, 'New note')).toBeHidden();
        expect(new URL(page.url()).pathname).toBe(route);
        await page.goBack();
        await expect(page).toHaveURL(/\/$/);
      });
    }

    test('reloaded on the dialog entry, the dialog opened again closes on Back', async ({
      page,
    }) => {
      await arrive(page);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await expect(dialog(page, 'New note')).toBeVisible();
      await page.reload();
      await expect(page.getByRole('heading', { name: 'Back closes dialogs' })).toBeVisible();
      await page.getByRole('button', { name: 'Write a note' }).click();
      await expect(dialog(page, 'New note')).toBeVisible();
      await page.goBack();
      await expect(dialog(page, 'New note')).toBeHidden();
      expect(new URL(page.url()).pathname).toBe(route);
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });
  });
}
