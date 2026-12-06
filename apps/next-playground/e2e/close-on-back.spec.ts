import { expect, test, type Page } from '@playwright/test';

// Back closes the dialog on top (docs/plans/close-on-back.md), under both routers. Each test
// arrives from the home page, so Back has a page to go to.
for (const route of ['/back', '/pages-back']) {
  test.describe(`Back closes dialogs · ${route}`, () => {
    /** The page has hydrated and its effects have run, so it hears presses and `popstate`. */
    const hydrated = (page: Page) => expect(page.locator('main[data-hydrated]')).toBeAttached();
    const arrive = async (page: Page) => {
      await page.goto('/');
      await page.goto(route);
      await expect(page.getByRole('heading', { name: 'Back closes dialogs' })).toBeVisible();
      await hydrated(page);
    };
    const dialog = (page: Page, name: string) => page.getByRole('dialog', { name });
    /** The Navigation API's index of the entry the page is on. */
    const entryIndex = () =>
      (window as unknown as { navigation: { currentEntry: { index: number } } }).navigation
        .currentEntry.index;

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

    test('after a Back, a second Back with no press between leaves the page', async ({ page }) => {
      await arrive(page);
      await page.getByRole('checkbox', { name: 'Ask before discarding' }).check();
      await page.getByRole('button', { name: 'Write a note' }).click();
      await page.getByRole('textbox', { name: 'Note' }).fill('Buy bread');
      await page.goBack();
      await expect(page.getByRole('alertdialog', { name: 'Discard your note?' })).toBeVisible();
      // No entry without a fresh activation, so none Chromium could make the page's own skip.
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });

    test('after a Back, Escape on the question grants nothing: the next Back leaves the page', async ({
      page,
    }) => {
      await arrive(page);
      await page.getByRole('checkbox', { name: 'Ask before discarding' }).check();
      await page.getByRole('button', { name: 'Write a note' }).click();
      await page.getByRole('textbox', { name: 'Note' }).fill('Buy bread');
      const question = page.getByRole('alertdialog', { name: 'Discard your note?' });
      await page.goBack();
      await expect(question).toBeVisible();
      // Escape closes the question and the note stays, but a key that is Escape is no user
      // activation, so the note's entry waits, and the next Back leaves the page.
      await page.keyboard.press('Escape');
      await expect(question).toBeHidden();
      await expect(dialog(page, 'New note')).toBeVisible();
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });

    test('a question inside the dialog: Back closes it, and the next Back asks again', async ({
      page,
    }) => {
      await arrive(page);
      await page.getByRole('checkbox', { name: 'Ask before discarding' }).check();
      await page.getByRole('checkbox', { name: 'Ask inside the note' }).check();
      await page.getByRole('button', { name: 'Write a note' }).click();
      await page.getByRole('textbox', { name: 'Note' }).fill('Buy bread');
      const question = page.getByRole('alertdialog', { name: 'Discard your note?' });
      await page.goBack();
      await expect(question).toBeVisible();
      // After a Back, an entry waits for a fresh press (Chromium's rule against trapping Back):
      // the person presses in the question before going Back again.
      await question.getByRole('heading', { name: 'Discard your note?' }).click();
      await page.goBack();
      await expect(question).toBeHidden();
      await expect(dialog(page, 'New note')).toBeVisible();
      expect(new URL(page.url()).pathname).toBe(route);
      await page.getByRole('textbox', { name: 'Note' }).click();
      await page.goBack();
      await expect(question).toBeVisible();
      await page.getByRole('button', { name: 'Discard' }).click();
      await expect(dialog(page, 'New note')).toBeHidden();
      expect(new URL(page.url()).pathname).toBe(route);
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });

    test('a link to a fragment inside the dialog closes nothing', async ({ page }) => {
      await arrive(page);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await page.getByRole('textbox', { name: 'Note' }).fill('Buy bread');
      await page.getByRole('link', { name: 'Jump to the end' }).click();
      await expect(page).toHaveURL(/#note-end$/);
      await expect(dialog(page, 'New note')).toBeVisible();
      // Back takes the fragment away, and Forward brings it back, without a reload.
      await page.goBack();
      await expect(page).not.toHaveURL(/#note-end$/);
      await expect(dialog(page, 'New note')).toBeVisible();
      await page.goForward();
      await expect(page).toHaveURL(/#note-end$/);
      await expect(page.getByRole('textbox', { name: 'Note' })).toHaveValue('Buy bread');
      await page.goBack();
      await expect(dialog(page, 'New note')).toBeVisible();
      await page.goBack();
      await expect(dialog(page, 'New note')).toBeHidden();
      expect(new URL(page.url()).pathname).toBe(route);
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });

    test('setting location.hash inside the dialog closes nothing', async ({ page }) => {
      await arrive(page);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await expect(dialog(page, 'New note')).toBeVisible();
      await page.evaluate(() => {
        location.hash = 'note-end';
      });
      await expect(page).toHaveURL(/#note-end$/);
      // The fragment's entry (null state as it's added) took the dialog's mark: its `popstate`
      // was heard.
      await page.waitForFunction(
        () =>
          location.hash === '#note-end' &&
          ((history.state as { __windmorphOverlay?: { open: string[] } } | null)?.__windmorphOverlay
            ?.open.length ?? 0) > 0,
      );
      await expect(dialog(page, 'New note')).toBeVisible();
      await page.goBack();
      await page.goBack();
      await expect(dialog(page, 'New note')).toBeHidden();
      expect(new URL(page.url()).pathname).toBe(route);
    });

    test('Back closes the dialog, Forward does nothing, and the next Back leaves the page', async ({
      page,
    }) => {
      await arrive(page);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await expect(dialog(page, 'New note')).toBeVisible();
      await page.goBack();
      await expect(dialog(page, 'New note')).toBeHidden();
      const left = await page.evaluate(entryIndex);
      await page.goForward();
      // Forward landed on the dialog's spent entry (an index above the one left), and the
      // dialog stays closed.
      await page.waitForFunction(
        (from) =>
          (window as unknown as { navigation: { currentEntry: { index: number } } }).navigation
            .currentEntry.index > from,
        left,
      );
      await expect(dialog(page, 'New note')).toBeHidden();
      expect(new URL(page.url()).pathname).toBe(route);
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });

    test('Forward past the page of a "Save and go" lands on the page it went to', async ({
      page,
    }) => {
      await arrive(page);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await page.getByRole('button', { name: 'Save and go' }).click();
      await expect(page.getByRole('heading', { name: 'Saved' })).toBeVisible();
      await expect(page).toHaveURL(/\/(back\/done|pages-back-done)$/);
      await page.goBack();
      await expect(page.getByRole('heading', { name: 'Back closes dialogs' })).toBeVisible();
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
      await page.goForward();
      await expect(page.getByRole('heading', { name: 'Back closes dialogs' })).toBeVisible();
      await hydrated(page);
      await page.goForward();
      if (route === '/pages-back') {
        // The Pages Router rewrote the dead entry's state without its mark on the way back, so
        // Forward lands on it once (decision 10).
        await expect(page.getByRole('heading', { name: 'Back closes dialogs' })).toBeVisible();
        await page.goForward();
      }
      await expect(page.getByRole('heading', { name: 'Saved' })).toBeVisible();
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
      // The note is no longer hidden behind the closing dialog.
      await expect(page.getByRole('button', { name: 'Formatting help' })).toBeVisible();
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
      await expect(page.getByRole('button', { name: 'Cancel' })).toBeVisible();
      await page.getByRole('button', { name: 'Cancel' }).click();
      await expect(dialog(page, 'New note')).toBeHidden();
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });

    for (const close of ['Back', 'Cancel'] as const) {
      test(`the router rewriting the entry's state, then ${close}`, async ({ page }) => {
        await arrive(page);
        await page.getByRole('button', { name: 'Write a note' }).click();
        const marked = await page.evaluate(() => history.state as unknown);
        await page.getByRole('button', { name: 'Refresh data' }).click();
        // The router rewrote the entry's state.
        await page.waitForFunction(
          (before) => JSON.stringify(history.state) !== JSON.stringify(before),
          marked,
        );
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
