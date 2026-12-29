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

    test('closed by its button, then two links on the page: three Backs leave it', async ({
      page,
    }) => {
      await arrive(page);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await page.getByRole('button', { name: 'Cancel' }).click();
      await expect(dialog(page, 'New note')).toBeHidden();
      const start = page.url();
      const next = page.getByRole('button', { name: 'Next item, adding an entry' });
      await next.click();
      await expect(page).not.toHaveURL(start);
      const first = page.url();
      await next.click();
      await expect(page).not.toHaveURL(first);
      await page.goBack();
      await expect(page).toHaveURL(first);
      await page.goBack();
      await expect(page).toHaveURL(start);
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

    test('the address replaced while open, then "Save and go": the navigation lands', async ({
      page,
    }) => {
      await arrive(page);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await page.getByRole('button', { name: 'Keep the draft in the address' }).click();
      await expect(page).toHaveURL(/\?draft=1$/);
      await expect(dialog(page, 'New note')).toBeVisible();
      await page.getByRole('button', { name: 'Save and go' }).click();
      await expect(page.getByRole('heading', { name: 'Saved' })).toBeVisible();
      await expect(page).toHaveURL(/\/(back\/done|pages-back-done)$/);
      await page.goBack();
      await expect(page.getByRole('heading', { name: 'Back closes dialogs' })).toBeVisible();
      await expect(dialog(page, 'New note')).toBeHidden();
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });

    test('closed, then opened again over a push: the address replaced while open keeps it open', async ({
      page,
    }) => {
      await arrive(page);
      const start = await page.evaluate(entryIndex);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await page.getByRole('button', { name: 'Cancel' }).click();
      await expect(dialog(page, 'New note')).toBeHidden();
      await page.getByRole('button', { name: 'Next item, adding an entry' }).click();
      await expect(page).toHaveURL(/\?item=2$/);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await page.getByRole('button', { name: 'Keep the draft in the address' }).click();
      await expect(page).toHaveURL(/\?draft=1$/);
      await page.getByRole('textbox', { name: 'Note' }).fill('Buy bread');
      await expect(dialog(page, 'New note')).toBeVisible();
      // The page's entry, the push, and the dialog's own: nothing stepped back off it.
      expect(await page.evaluate(entryIndex)).toBe(start + 3);
      await page.goBack();
      await expect(dialog(page, 'New note')).toBeHidden();
      expect(new URL(page.url()).pathname).toBe(route);
    });

    test('the address replaced while open, then a dialog over it: Back closes the top one only', async ({
      page,
    }) => {
      await arrive(page);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await page.getByRole('button', { name: 'Keep the draft in the address' }).click();
      await expect(page).toHaveURL(/\?draft=1$/);
      await page.getByRole('textbox', { name: 'Note' }).fill('Buy bread');
      await page.getByRole('button', { name: 'Formatting help' }).click();
      await expect(dialog(page, 'Formatting help')).toBeVisible();
      await page.goBack();
      await expect(dialog(page, 'Formatting help')).toBeHidden();
      await expect(page.getByRole('textbox', { name: 'Note' })).toHaveValue('Buy bread');
      await page.goBack();
      await expect(dialog(page, 'New note')).toBeHidden();
      expect(new URL(page.url()).pathname).toBe(route);
    });

    test('a push while open, then a dialog over it: Back closes the top one only', async ({
      page,
    }) => {
      await arrive(page);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await page.getByRole('button', { name: 'Add the draft to the history' }).click();
      await expect(page).toHaveURL(/\?draft=1$/);
      await page.getByRole('textbox', { name: 'Note' }).fill('Buy bread');
      await page.getByRole('button', { name: 'Formatting help' }).click();
      await expect(dialog(page, 'Formatting help')).toBeVisible();
      await page.goBack();
      await expect(dialog(page, 'Formatting help')).toBeHidden();
      await expect(page.getByRole('textbox', { name: 'Note' })).toHaveValue('Buy bread');
      // Back off the page's own entry: the note stays open on its own.
      await page.goBack();
      await expect(page).not.toHaveURL(/\?draft=1$/);
      await expect(page.getByRole('textbox', { name: 'Note' })).toHaveValue('Buy bread');
      await page.goBack();
      await expect(dialog(page, 'New note')).toBeHidden();
      expect(new URL(page.url()).pathname).toBe(route);
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });

    test('a push while open, the dialog closed by its button, then a sheet: Back closes the sheet alone', async ({
      page,
    }) => {
      await arrive(page);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await page.getByRole('button', { name: 'Add the draft to the history' }).click();
      await expect(page).toHaveURL(/\?draft=1$/);
      await page.getByRole('button', { name: 'Formatting help' }).click();
      await expect(dialog(page, 'Formatting help')).toBeVisible();
      await page.goBack();
      await expect(dialog(page, 'Formatting help')).toBeHidden();
      // The note closed by its button on the page's own entry, which was never the note's.
      await page.getByRole('button', { name: 'Cancel' }).click();
      await expect(dialog(page, 'New note')).toBeHidden();
      await expect(page).toHaveURL(/\?draft=1$/);
      await page.getByRole('button', { name: 'Show comments' }).click();
      await expect(page.getByRole('dialog', { name: 'Comments' })).toBeVisible();
      await page.goBack();
      await expect(page.getByRole('dialog', { name: 'Comments' })).toBeHidden();
      await expect(page).toHaveURL(/\?draft=1$/);
      await page.goBack();
      await expect(page).not.toHaveURL(/\?draft=1$/);
    });

    test('the address replaced while open, then Cancel: one Back leaves the page', async ({
      page,
    }) => {
      await arrive(page);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await page.getByRole('button', { name: 'Keep the draft in the address' }).click();
      await expect(page).toHaveURL(/\?draft=1$/);
      await page.getByRole('button', { name: 'Cancel' }).click();
      await expect(dialog(page, 'New note')).toBeHidden();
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

    test('the router rewriting the entry\'s state, then "Save and go": the navigation lands', async ({
      page,
    }) => {
      await arrive(page);
      await page.getByRole('button', { name: 'Write a note' }).click();
      const marked = await page.evaluate(() => history.state as unknown);
      await page.getByRole('button', { name: 'Refresh data' }).click();
      await page.waitForFunction(
        (before) => JSON.stringify(history.state) !== JSON.stringify(before),
        marked,
      );
      // The same address: the entry stays spent, and no step cancels the router's navigation.
      await page.getByRole('button', { name: 'Save and go' }).click();
      await expect(page.getByRole('heading', { name: 'Saved' })).toBeVisible();
      await expect(page).toHaveURL(/\/(back\/done|pages-back-done)$/);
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

    // Closed by its own button, Escape or a press outside, a surface takes its entry away, so
    // what the page then does to its entry lands on the page's own, and one Back leaves the page
    // as before the open (2026-12-06).
    const surfaces = [
      { name: 'dialog', open: 'Write a note', role: 'dialog', label: 'New note', done: 'Cancel' },
      { name: 'sheet', open: 'Show comments', role: 'dialog', label: 'Comments', done: 'Done' },
    ] as const;
    for (const surface of surfaces) {
      for (const close of ['its button', 'Escape', 'a press outside'] as const) {
        for (const write of ['nothing', 'a replace', 'a push'] as const) {
          test(`a ${surface.name} closed by ${close}, then ${write}: one Back leaves the page`, async ({
            page,
          }) => {
            await arrive(page);
            const start = await page.evaluate(entryIndex);
            await page.getByRole('button', { name: surface.open }).click();
            const shown = page.getByRole(surface.role, { name: surface.label });
            await expect(shown).toBeVisible();
            await page.waitForFunction((from) => {
              const index = (
                window as unknown as { navigation: { currentEntry: { index: number } } }
              ).navigation.currentEntry.index;
              return index === from + 1;
            }, start);
            if (close === 'its button')
              await shown.getByRole('button', { name: surface.done }).click();
            else if (close === 'Escape') await page.keyboard.press('Escape');
            else await page.mouse.click(4, 4);
            await expect(shown).toBeHidden();
            // Closed by its own controls, the entry stays, spent, while nothing has replaced it:
            // a step back now would cancel a router's navigation still loading.
            if (write === 'a replace') {
              await page.getByRole('button', { name: 'Next item, replacing the entry' }).click();
              await expect(page).toHaveURL(/\?item=2$/);
              // The replace landed on the closed surface's entry: it's taken away, and the
              // address and state go onto the page's own.
              await page.waitForFunction(
                (from) =>
                  (window as unknown as { navigation: { currentEntry: { index: number } } })
                    .navigation.currentEntry.index === from && location.search === '?item=2',
                start,
              );
            } else if (write === 'a push') {
              await page.getByRole('button', { name: 'Next item, adding an entry' }).click();
              await expect(page).toHaveURL(/\?item=2$/);
              await page.goBack();
              await expect(page).not.toHaveURL(/\?item=2$/);
              expect(new URL(page.url()).pathname).toBe(route);
              await expect(shown).toBeHidden();
            }
            await page.goBack();
            await expect(page).toHaveURL(/\/$/);
          });
        }
      }
    }

    test('the page writing its entry just after a close lands on its own entry', async ({
      page,
    }) => {
      await arrive(page);
      const start = await page.evaluate(entryIndex);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await expect(dialog(page, 'New note')).toBeVisible();
      await page.getByRole('button', { name: 'Close and move on' }).click();
      await expect(dialog(page, 'New note')).toBeHidden();
      await expect(page).toHaveURL(/\?item=2$/);
      await page.waitForFunction(
        (from) =>
          (window as unknown as { navigation: { currentEntry: { index: number } } }).navigation
            .currentEntry.index === from && location.search === '?item=2',
        start,
      );
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });

    test("the router's replace from a dialog's action reaches the page's own entry", async ({
      page,
    }) => {
      await arrive(page);
      const start = await page.evaluate(entryIndex);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await expect(dialog(page, 'New note')).toBeVisible();
      await page.getByRole('button', { name: 'Delete and leave' }).click();
      await expect(page.getByRole('heading', { name: 'Saved' })).toBeVisible();
      await expect(page).toHaveURL(/\/(back\/done|pages-back-done)$/);
      // The replace took the page's own entry: the dialog's is gone from under it.
      await page.waitForFunction(
        (from) =>
          (window as unknown as { navigation: { currentEntry: { index: number } } }).navigation
            .currentEntry.index === from,
        start,
      );
      await expect(page).toHaveURL(/\/(back\/done|pages-back-done)$/);
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });

    test("a replace that loads a new document while the dialog is open takes the page's own entry", async ({
      page,
      browserName,
    }) => {
      // Firefox's Navigation API names the entry below as the current one in the `navigate`
      // event of a `location.replace` from a pushed entry, so the module can't tell the dialog's
      // entry there and leaves the load alone (the entry stays, as before; closeOnBack's docs).
      test.skip(browserName === 'firefox', 'Firefox reports the wrong current entry');
      await arrive(page);
      const start = await page.evaluate(entryIndex);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await expect(dialog(page, 'New note')).toBeVisible();
      expect(await page.evaluate(entryIndex)).toBe(start + 1);
      await page.getByRole('button', { name: 'Leave by a full load' }).click();
      await expect(page.getByRole('heading', { name: 'Saved' })).toBeVisible();
      await expect(page).toHaveURL(/\/(back\/done|pages-back-done)$/);
      // The new document is on the page's own entry: nothing of the dialog's is left under it.
      expect(await page.evaluate(entryIndex)).toBe(start);
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });

    test('a full load the person refuses leaves the dialog its entry for Back', async ({
      page,
      browserName,
    }) => {
      test.skip(browserName === 'firefox', 'Firefox reports the wrong current entry');
      await arrive(page);
      const start = await page.evaluate(entryIndex);
      await page.getByRole('button', { name: 'Write a note' }).click();
      const note = dialog(page, 'New note');
      await expect(note).toBeVisible();
      // The browser asks about unsaved changes, and the person stays.
      await page.evaluate(() =>
        window.addEventListener('beforeunload', (event) => event.preventDefault()),
      );
      const asked = page.waitForEvent('dialog').then(async (question) => {
        expect(question.type()).toBe('beforeunload');
        await question.dismiss();
      });
      await page.getByRole('button', { name: 'Leave by a full load' }).click();
      await asked;
      await expect(note).toBeVisible();
      // The step down took the dialog's entry; the next press gives it one again.
      await note.getByText('New note').click();
      await page.waitForFunction(
        (from) =>
          (window as unknown as { navigation: { currentEntry: { index: number } } }).navigation
            .currentEntry.index ===
          from + 1,
        start,
      );
      await page.goBack();
      await expect(note).toBeHidden();
      expect(new URL(page.url()).pathname).toBe(route);
    });

    test('a replace the app answers itself leaves the dialog its entry for Back', async ({
      page,
      browserName,
    }) => {
      test.skip(browserName === 'firefox', 'Firefox reports the wrong current entry');
      await arrive(page);
      const start = await page.evaluate(entryIndex);
      await page.getByRole('button', { name: 'Write a note' }).click();
      const note = dialog(page, 'New note');
      await expect(note).toBeVisible();
      const replace = (step: number) =>
        page.evaluate(async (to) => {
          interface AppNavigation extends EventTarget {
            navigate: (
              url: string,
              options: { history: 'replace' },
            ) => { committed: Promise<unknown>; finished: Promise<unknown> };
          }
          const { navigation } = window as unknown as { navigation: AppNavigation };
          navigation.addEventListener('navigate', (event) => {
            const { destination } = event as Event & { destination: { url: string } };
            if (destination.url.endsWith(to))
              (event as Event & { intercept: () => void }).intercept();
          });
          const { committed, finished } = navigation.navigate(to, { history: 'replace' });
          committed.catch(() => {});
          return finished.then(
            () => 'finished',
            () => 'rejected',
          );
        }, `?step=${step}`);
      await replace(2);
      await expect(page).toHaveURL(/\?step=2$/);
      await expect(note).toBeVisible();
      await note.getByText('New note').click();
      await page.waitForFunction(
        (index) =>
          (window as unknown as { navigation: { currentEntry: { index: number } } }).navigation
            .currentEntry.index === index,
        start + 1,
      );
      // From then on the app's replaces are its own: the entry stays, and its promise is kept.
      expect(await replace(3)).toBe('finished');
      expect(await page.evaluate(entryIndex)).toBe(start + 1);
      await page.goBack();
      await expect(note).toBeHidden();
      expect(new URL(page.url()).pathname).toBe(route);
    });

    test('a replace that is only a fragment from the page below loads once', async ({
      page,
      browserName,
    }) => {
      test.skip(browserName === 'firefox', 'Firefox reports the wrong current entry');
      await arrive(page);
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      const start = await page.evaluate(entryIndex);
      await page.getByRole('button', { name: 'Write a note' }).click();
      const note = dialog(page, 'New note');
      await expect(note).toBeVisible();
      // The dialog keeps a draft in the address; then a link back to the page's own, and a part.
      await page.evaluate((to) => {
        history.replaceState(history.state, '', '?draft=1');
        location.replace(`${to}#part`);
      }, route);
      await expect(page).toHaveURL(new RegExp(`${route}#part$`));
      await expect(note).toBeVisible();
      expect(errors).toEqual([]);
      await note.getByText('New note').click();
      await page.waitForFunction(
        (index) =>
          (window as unknown as { navigation: { currentEntry: { index: number } } }).navigation
            .currentEntry.index === index,
        start + 1,
      );
      await page.goBack();
      await expect(note).toBeHidden();
      expect(new URL(page.url()).pathname).toBe(route);
    });

    test('one closed after its address was replaced, as another opens: each Back closes one', async ({
      page,
    }) => {
      await arrive(page);
      await page.getByRole('button', { name: 'Write a note' }).click();
      await expect(dialog(page, 'New note')).toBeVisible();
      await page.getByRole('button', { name: 'Keep the draft in the address' }).click();
      await expect(page).toHaveURL(/\?draft=1$/);
      await page.evaluate(() => {
        const buttons = [...document.querySelectorAll('button')];
        for (const name of ['Cancel', 'Show comments'])
          buttons.find((one) => one.textContent === name)!.click();
      });
      await expect(dialog(page, 'New note')).toBeHidden();
      const comments = dialog(page, 'Comments');
      await expect(comments).toBeVisible();
      await page.goBack();
      await expect(comments).toBeHidden();
      expect(new URL(page.url()).pathname).toBe(route);
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    });

    test.describe('an app that puts every navigation off before it commits', () => {
      /** The page's history length, which grows as a push lands. */
      const grown = async (page: Page, before: number, by: number) => {
        await page.waitForFunction((length) => history.length === length, before + by);
      };
      const deferring = async (page: Page) => {
        await page.addInitScript(() => {
          const { navigation } = window as unknown as { navigation?: EventTarget };
          navigation?.addEventListener('navigate', (event) => {
            const to = event as Event & {
              canIntercept: boolean;
              destination: { sameDocument: boolean };
              intercept: (options: { precommitHandler: () => Promise<void> }) => void;
            };
            if (!to.canIntercept || !to.cancelable || !to.destination.sameDocument) return;
            to.intercept({
              precommitHandler: () =>
                new Promise((resolve) => {
                  const land = () => {
                    if ((window as unknown as { held?: boolean }).held) setTimeout(land, 10);
                    else resolve();
                  };
                  setTimeout(land, 100);
                }),
            });
          });
        });
        await arrive(page);
        // The router's own write of the page's entry lands first.
        await page.waitForFunction(
          () =>
            (window as unknown as { navigation: { transition: unknown } }).navigation.transition ===
            null,
        );
        return page.evaluate(() => history.length);
      };
      /** Keeps navigations from landing until they're let go, however slow the machine is. */
      const hold = (page: Page, held: boolean) =>
        page.evaluate((value) => {
          (window as unknown as { held?: boolean }).held = value;
        }, held);
      /** Presses buttons of the page in one task, those under a dialog too. */
      const press = (page: Page, ...names: string[]) =>
        page.evaluate((wanted) => {
          const buttons = [...document.querySelectorAll('button')];
          for (const name of wanted) buttons.find((one) => one.textContent === name)!.click();
        }, names);

      test('Back closes the dialog', async ({ page }) => {
        const entries = await deferring(page);
        await page.getByRole('button', { name: 'Write a note' }).click();
        const note = dialog(page, 'New note');
        await expect(note).toBeVisible();
        await grown(page, entries, 1);
        await page.goBack();
        await expect(note).toBeHidden();
        expect(new URL(page.url()).pathname).toBe(route);
        await page.goBack();
        await expect(page).toHaveURL(/\/$/);
      });

      test('closed before its entry lands, the dialog opened next closes on one Back', async ({
        page,
      }) => {
        const entries = await deferring(page);
        await hold(page, true);
        await page.getByRole('button', { name: 'Write a note' }).click();
        const note = dialog(page, 'New note');
        await expect(note).toBeAttached();
        await page.keyboard.press('Escape');
        await expect(note).toBeHidden();
        expect(await page.evaluate(() => history.length)).toBe(entries);
        await page.getByRole('button', { name: 'Write a note' }).click();
        await expect(note).toBeVisible();
        await hold(page, false);
        await grown(page, entries, 1);
        await page.goBack();
        await expect(note).toBeHidden();
        expect(new URL(page.url()).pathname).toBe(route);
        await page.goBack();
        await expect(page).toHaveURL(/\/$/);
      });

      test('two opened at once close one Back at a time', async ({ page }) => {
        const entries = await deferring(page);
        // A press first, so the page has had its user activation.
        await page.getByRole('heading', { name: 'Back closes dialogs' }).click();
        await press(page, 'Write a note', 'Show comments');
        await expect(page.getByRole('dialog', { includeHidden: true })).toHaveCount(2);
        await grown(page, entries, 2);
        await page.goBack();
        await expect(page.getByRole('dialog', { includeHidden: true })).toHaveCount(1);
        await page.goBack();
        await expect(page.getByRole('dialog', { includeHidden: true })).toHaveCount(0);
        expect(new URL(page.url()).pathname).toBe(route);
        await page.goBack();
        await expect(page).toHaveURL(/\/$/);
      });

      test('two opened at once after another closed close one Back at a time', async ({ page }) => {
        const entries = await deferring(page);
        await page.getByRole('button', { name: 'Write a note' }).click();
        await grown(page, entries, 1);
        await page.keyboard.press('Escape');
        await expect(dialog(page, 'New note')).toBeHidden();
        // Its entry is marked spent, for the next to take over.
        await page.waitForFunction(() => JSON.stringify(history.state).includes('"spent":true'));
        await page.getByRole('heading', { name: 'Back closes dialogs' }).click();
        await press(page, 'Write a note', 'Show comments');
        await expect(page.getByRole('dialog', { includeHidden: true })).toHaveCount(2);
        await grown(page, entries, 2);
        await page.goBack();
        await expect(page.getByRole('dialog', { includeHidden: true })).toHaveCount(1);
        await page.goBack();
        await expect(page.getByRole('dialog', { includeHidden: true })).toHaveCount(0);
        expect(new URL(page.url()).pathname).toBe(route);
        await page.goBack();
        await expect(page).toHaveURL(/\/$/);
      });

      test('"Save and go" closes the dialog and the navigation lands', async ({ page }) => {
        const entries = await deferring(page);
        await page.getByRole('button', { name: 'Write a note' }).click();
        await grown(page, entries, 1);
        await page.getByRole('button', { name: 'Save and go' }).click();
        await expect(page.getByRole('heading', { name: 'Saved' })).toBeVisible();
        await expect(page).toHaveURL(/\/(back\/done|pages-back-done)$/);
        await page.goBack();
        await expect(page.getByRole('heading', { name: 'Back closes dialogs' })).toBeVisible();
        await expect(dialog(page, 'New note')).toBeHidden();
        await page.goBack();
        await expect(page).toHaveURL(/\/$/);
      });

      test("the page's own push as the dialog closes lands", async ({ page }) => {
        const entries = await deferring(page);
        await page.getByRole('button', { name: 'Write a note' }).click();
        await grown(page, entries, 1);
        await press(page, 'Next item, adding an entry', 'Cancel');
        await expect(dialog(page, 'New note')).toBeHidden();
        await expect(page).toHaveURL(/\?item=2$/);
      });

      test('"Delete and leave" closes the dialog and lands on the page it goes to', async ({
        page,
      }) => {
        const entries = await deferring(page);
        await page.getByRole('button', { name: 'Write a note' }).click();
        await grown(page, entries, 1);
        await page.getByRole('button', { name: 'Delete and leave' }).click();
        // The module has stepped to the page's own entry, where the replace is put off again.
        await page.waitForFunction(
          () =>
            (window as unknown as { navigation: { currentEntry: { index: number } } }).navigation
              .currentEntry.index === 1,
        );
        await expect(page).toHaveURL(/\/(back\/done|pages-back-done)$/);
        await expect(page.getByRole('heading', { name: 'Saved' })).toBeVisible();
        await page.goBack();
        await expect(page).toHaveURL(/\/$/);
      });

      test('one closed, its address replaced, as another opens: each Back closes one', async ({
        page,
      }) => {
        const entries = await deferring(page);
        await page.getByRole('button', { name: 'Write a note' }).click();
        await grown(page, entries, 1);
        await page.getByRole('button', { name: 'Keep the draft in the address' }).click();
        await expect(page).toHaveURL(/\?draft=1$/);
        await press(page, 'Cancel', 'Show comments');
        await expect(dialog(page, 'New note')).toBeHidden();
        const comments = dialog(page, 'Comments');
        await expect(comments).toBeVisible();
        await grown(page, entries, 2);
        await page.goBack();
        await expect(comments).toBeHidden();
        expect(new URL(page.url()).pathname).toBe(route);
        await page.goBack();
        await expect(page).toHaveURL(/\/$/);
      });

      test('Back before the entry of the one on top lands closes that one', async ({ page }) => {
        const entries = await deferring(page);
        await page.getByRole('button', { name: 'Write a note' }).click();
        const note = dialog(page, 'New note');
        await grown(page, entries, 1);
        await press(page, 'Show comments');
        await expect(page.getByRole('dialog', { includeHidden: true })).toHaveCount(2);
        await page.evaluate(() => history.back());
        await expect(page.getByRole('dialog', { includeHidden: true })).toHaveCount(1);
        await expect(note).toBeVisible();
        // The note adds its entry again at the next press.
        await page.getByRole('textbox', { name: 'Note' }).click();
        await page.waitForFunction(() => JSON.stringify(history.state).includes('"open":["'));
        await page.goBack();
        await expect(note).toBeHidden();
        expect(new URL(page.url()).pathname).toBe(route);
        await page.goBack();
        await expect(page).toHaveURL(/\/$/);
      });
    });

    test.describe('an app whose guard refuses a navigation', () => {
      test('the dialog has its entry at the next press, and Back closes it', async ({ page }) => {
        await page.addInitScript(() => {
          const { navigation } = window as unknown as { navigation?: EventTarget };
          navigation?.addEventListener('navigate', (event) => {
            const { navigationType } = event as Event & { navigationType: string };
            if (navigationType === 'push' && 'refusing' in window) event.preventDefault();
          });
        });
        await arrive(page);
        const entries = await page.evaluate(() => {
          Object.assign(window, { refusing: true });
          return history.length;
        });
        await page.getByRole('button', { name: 'Write a note' }).click();
        const note = dialog(page, 'New note');
        await expect(note).toBeVisible();
        await page.evaluate(() => Reflect.deleteProperty(window, 'refusing'));
        await page.getByRole('textbox', { name: 'Note' }).click();
        expect(await page.evaluate(() => history.length)).toBe(entries + 1);
        // One opened over it, its push let through, closes alone.
        await page.getByRole('button', { name: 'Formatting help' }).click();
        const help = dialog(page, 'Formatting help');
        await expect(help).toBeVisible();
        await page.goBack();
        await expect(help).toBeHidden();
        await expect(note).toBeVisible();
        await page.goBack();
        await expect(note).toBeHidden();
        expect(new URL(page.url()).pathname).toBe(route);
        await page.goBack();
        await expect(page).toHaveURL(/\/$/);
      });
    });

    test('a panel that follows the address, closed by its button, never opens again on Back', async ({
      page,
    }) => {
      await arrive(page);
      await page.getByRole('button', { name: 'Open the notes panel' }).click();
      await expect(page).toHaveURL(/\?panel=notes$/);
      const panel = dialog(page, 'Notes panel');
      await expect(panel).toBeVisible();
      await page.getByRole('button', { name: 'Close the panel' }).click();
      await expect(panel).toBeHidden();
      await expect(page).not.toHaveURL(/panel=/);
      await page.waitForFunction(
        () =>
          ((history.state as { __windmorphOverlay?: { open: string[] } } | null)?.__windmorphOverlay
            ?.open.length ?? 0) === 0 && !location.search.includes('panel'),
      );
      // Back goes to the entry the app's own push left under the panel's address: the page
      // without the panel (the app's replace took that entry too), never the panel again.
      await page.goBack();
      await expect(panel).toBeHidden();
      await expect(page).not.toHaveURL(/panel=/);
    });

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
