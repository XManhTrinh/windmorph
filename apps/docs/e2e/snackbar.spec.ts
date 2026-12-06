import { expect, test, type Locator } from '@playwright/test';
import { layoutSafetySuite } from './layout-safety';
import { MODES, THEMES } from './shots';
import { openStory } from './story';

test.describe('Snackbar visual regression', () => {
  for (const theme of THEMES) {
    for (const mode of MODES) {
      test(`layouts · ${theme} · ${mode}`, async ({ page }) => {
        await openStory(page, 'components-snackbar--layouts', { theme, mode });
        await expect(page.getByTestId('layouts')).toHaveScreenshot(`layouts-${theme}-${mode}.png`);
      });
    }
  }

  test('layouts · rtl', async ({ page }) => {
    await openStory(page, 'components-snackbar--layouts', { dir: 'rtl' });
    await expect(page.getByTestId('layouts')).toHaveScreenshot('layouts-rtl.png');
  });
});

test.describe('SnackbarHost behaviour', () => {
  test('queues snackbars and resolves the action', async ({ page }) => {
    await openStory(page, 'components-snackbar--host');
    const host = page.getByTestId('host');
    await page.getByRole('button', { name: 'With action' }).click();
    await page.getByRole('button', { name: 'Dismissible' }).click();
    await expect(host.getByText('Message archived')).toBeVisible();
    await expect(host.getByText('Draft discarded')).toHaveCount(0);

    await host.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByTestId('result')).toHaveText('Result: action-performed');
    await expect(host.getByText('Draft discarded')).toBeVisible();
    await expect(host.getByText('Message archived')).toHaveCount(0);

    await host.getByRole('button', { name: 'Dismiss' }).click();
    await expect(host.getByText('Draft discarded')).toHaveCount(0);
  });

  test('F6 reaches an actionable snackbar, Escape dismisses it and focus returns', async ({
    page,
  }) => {
    await openStory(page, 'components-snackbar--host');
    const trigger = page.getByRole('button', { name: 'With action' });
    await trigger.focus();
    await page.keyboard.press('Enter');
    const host = page.getByTestId('host');
    await expect(host.getByText('Message archived')).toBeVisible();
    await page.keyboard.press('F6');
    await expect(host.getByRole('button', { name: 'Undo' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('result')).toHaveText('Result: dismissed');
    await expect(trigger).toBeFocused();
  });

  test('focus returns to a trigger scrolled out of view without scrolling the page', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 700 });
    await openStory(page, 'components-snackbar--host');
    const host = page.getByTestId('host');
    await page.evaluate(() => {
      document.body.style.paddingBottom = '2400px';
    });
    await host.evaluate((el) => {
      Object.assign(el.style, { position: 'fixed', inset: 'auto 0 0 0' });
    });
    const trigger = page.getByRole('button', { name: 'With action' });
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(host.getByText('Message archived')).toBeVisible();
    await page.keyboard.press('F6');
    await expect(host.getByRole('button', { name: 'Undo' })).toBeFocused();
    await page.evaluate(() => window.scrollTo(0, 1200));
    const before = await page.evaluate(() => window.scrollY);
    expect(before).toBeGreaterThan(1000);
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
  });

  test('a replacing snackbar takes over at once', async ({ page }) => {
    await openStory(page, 'components-snackbar--host');
    const host = page.getByTestId('host');
    await page.getByRole('button', { name: 'With action' }).click();
    await page.getByRole('button', { name: 'Replace' }).click();
    await expect(page.getByTestId('result')).toHaveText('Result: dismissed');
    await expect(host.getByText('Photos uploaded')).toBeVisible();
  });

  test('a snackbar expands upward from its bottom edge', async ({ page }) => {
    await openStory(page, 'components-snackbar--host');
    await page.getByRole('button', { name: 'Short' }).click();
    const item = page.getByTestId('host').locator('[data-snackbar-id]');
    const clip = await item.evaluate((el) => getComputedStyle(el).clipPath);
    const scale = await item.evaluate((el) => getComputedStyle(el).scale);
    expect(scale).toBe('none');
    expect(clip).toContain('inset(');
  });

  test('short snackbars leave by themselves', async ({ page }) => {
    await page.clock.install();
    await openStory(page, 'components-snackbar--host');
    await page.getByRole('button', { name: 'Short' }).click();
    const message = page.getByTestId('host').getByText('Photo saved');
    await expect(message).toBeVisible();
    await page.mouse.move(0, 0);
    await page.clock.runFor(4500);
    await expect(message).toHaveCount(0);
  });
  test('a snackbar shown at launch goes into the live region after the region is on the page', async ({
    page,
  }) => {
    // Record what the host's live region held when it was inserted, and when the snackbar came.
    await page.addInitScript(() => {
      const log: { regionChildren?: number; regionAt?: number; snackbarAt?: number } = {};
      (window as unknown as { liveLog: typeof log }).liveLog = log;
      new MutationObserver(() => {
        const host = document.querySelector('[data-testid="host"]');
        if (host && log.regionAt === undefined) {
          log.regionAt = performance.now();
          log.regionChildren = host.childElementCount;
        }
        if (host?.querySelector('[data-snackbar-id]') && log.snackbarAt === undefined) {
          log.snackbarAt = performance.now();
        }
      }).observe(document, { childList: true, subtree: true });
    });
    await openStory(page, 'components-snackbar--at-launch');
    const host = page.getByTestId('host');
    await expect(host).toHaveAttribute('aria-live', 'polite');
    await expect(host).toContainText('Welcome back, Priya');
    const log = await page.evaluate(
      () => (window as unknown as { liveLog: Record<string, number> }).liveLog,
    );
    expect(log.regionChildren).toBe(0);
    expect(log.snackbarAt! - log.regionAt!).toBeGreaterThanOrEqual(90);
  });

  test('a snackbar without a host announces its message politely', async ({ page }) => {
    await openStory(page, 'components-snackbar--playground');
    const region = page.locator('[data-windmorph-announcer]');
    await expect(region).toHaveAttribute('aria-live', 'polite');
    await expect(region).toHaveText('Message archived');
    // Visually hidden.
    expect((await region.boundingBox())!.width).toBeLessThanOrEqual(1);
  });
});

test.describe('Snackbar layout safety', () => {
  layoutSafetySuite('components-snackbar--layout-override', {
    height: 48,
    width: 360,
    radius: '4px',
    interactive: false,
    async check(page, target) {
      await target.getByRole('button', { name: 'Undo' }).click();
      await expect(page.getByTestId('count')).toHaveText('Pressed 1');
    },
  });
});

test.describe('Snackbar in forced colours', () => {
  // Forced colours drop the fill and shadow, so the snackbar draws a 1px outline (2026-10-15).
  test('the snackbar keeps an edge', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openStory(page, 'components-snackbar--layouts');
    const snackbar = page.locator('[data-tokens~="md-comp-snackbar"]').first();
    const style = await snackbar.evaluate((el) => {
      const s = getComputedStyle(el);
      return `${s.outlineStyle} ${s.outlineWidth}`;
    });
    expect(style).toBe('solid 1px');
  });
});

test.describe('SnackbarHost over an open overlay', () => {
  /** Whether an open overlay hid the element (`inert` or `aria-hidden` on it or an ancestor). */
  const hidden = (locator: Locator) =>
    locator.evaluate((el) => el.closest('[inert], [aria-hidden="true"]') !== null);
  /** Whether a press at the element's centre lands on it, not on a layer above it. */
  const onTop = (locator: Locator) =>
    locator.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      return hit !== null && el.contains(hit);
    });

  test('a menu: announced, pressable, and the menu stays open', async ({ page }) => {
    await openStory(page, 'components-snackbar--over-overlays');
    const host = page.getByTestId('host');
    await page.getByRole('button', { name: 'View' }).click();
    const menu = page.getByRole('menu', { name: 'View' });
    await expect(menu).toBeVisible();
    // The page behind the menu is hidden, so the check below isn't empty.
    expect(await hidden(page.getByTestId('retries'))).toBe(true);
    await menu.getByRole('menuitemcheckbox', { name: 'Show sizes' }).click();
    await expect(host.getByText('Couldn’t save the view')).toBeVisible();
    expect(await hidden(host)).toBe(false);
    const retry = host.getByRole('button', { name: 'Retry' });
    // Once it has expanded in, the action is the top layer at its centre.
    await expect.poll(() => onTop(retry)).toBe(true);
    await retry.click();
    await expect(page.getByTestId('retries')).toHaveText('Retries: 1');
    await expect(menu).toBeVisible();

    // From the keyboard: F6 reaches the action, and Escape there dismisses only the snackbar,
    // focus going back into the menu.
    await menu.getByRole('menuitemcheckbox', { name: 'Show dates' }).click();
    // The snackbar acted on has faded out.
    await expect(retry).toHaveCount(1);
    await page.keyboard.press('F6');
    await expect(retry).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(host.getByText('Couldn’t save the view')).toHaveCount(0);
    await expect(menu).toBeVisible();
    expect(await menu.evaluate((el) => el.contains(document.activeElement))).toBe(true);

    // Only the snackbar takes presses: one beside it, on the host's row, is outside the menu.
    await menu.getByRole('menuitemcheckbox', { name: 'Show sizes' }).click();
    await expect(retry).toHaveCount(1);
    await expect.poll(() => onTop(retry)).toBe(true);
    const row = (await host.boundingBox())!;
    await page.mouse.click(row.x + 8, row.y + row.height / 2);
    await expect(menu).toHaveCount(0);
  });

  test('a modal dialog: announced and pressable above the scrim; F6 reaches it, Tab stays in the dialog', async ({
    page,
  }) => {
    await openStory(page, 'components-snackbar--over-overlays');
    const host = page.getByTestId('host');
    await page.getByRole('button', { name: 'Rename' }).click();
    const dialog = page.getByRole('alertdialog', { name: 'Rename file' });
    await expect(dialog).toBeVisible();
    const save = dialog.getByRole('button', { name: 'Save' });
    await save.focus();
    await page.keyboard.press('Enter');
    await expect(host.getByText('Couldn’t rename the file')).toBeVisible();
    expect(await hidden(host)).toBe(false);
    const retry = host.getByRole('button', { name: 'Retry' });
    // Once it has expanded in, the action is above the scrim at its centre.
    await expect.poll(() => onTop(retry)).toBe(true);

    // Tab never walks out of the dialog into the snackbar.
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }
    // F6 is the snackbar's own way in; Tab from there goes back into the dialog, never the page.
    await page.keyboard.press('F6');
    await expect(retry).toBeFocused();
    await page.keyboard.press('Tab');
    expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    // Escape in the snackbar dismisses only it, and focus goes back into the dialog.
    await page.keyboard.press('F6');
    await expect(retry).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(host.getByText('Couldn’t rename the file')).toHaveCount(0);
    await expect(dialog).toBeVisible();
    expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);

    // A press on its action reaches it above the scrim and leaves the dialog open.
    await save.click();
    await retry.click();
    await expect(page.getByTestId('retries')).toHaveText('Retries: 1');
    await expect(dialog).toBeVisible();
  });

  test('a snackbar still up when the dialog closes: the page is back, and F6 reaches it', async ({
    page,
  }) => {
    await openStory(page, 'components-snackbar--over-overlays');
    const host = page.getByTestId('host');
    const rename = page.getByRole('button', { name: 'Rename' });
    await rename.click();
    const dialog = page.getByRole('alertdialog', { name: 'Rename file' });
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(host.getByText('Couldn’t rename the file')).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(rename).toBeFocused();
    expect(await hidden(page.getByTestId('retries'))).toBe(false);
    // An actionable snackbar stays until acted on, so it outlives the dialog.
    const retry = host.getByRole('button', { name: 'Retry' });
    await page.keyboard.press('F6');
    await expect(retry).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(rename).toBeFocused();
  });

  test('the dialog closes while focus is in the snackbar: Escape returns focus to its trigger', async ({
    page,
  }) => {
    await openStory(page, 'components-snackbar--over-overlays');
    const host = page.getByTestId('host');
    const rename = page.getByRole('button', { name: 'Rename' });
    await rename.click();
    const dialog = page.getByRole('alertdialog', { name: 'Rename file' });
    await dialog.getByRole('button', { name: 'Save' }).click();
    const retry = host.getByRole('button', { name: 'Retry' });
    await expect(retry).toBeVisible();
    await page.keyboard.press('F6');
    await expect(retry).toBeFocused();
    // Closed without moving focus (as Back, or a screen reader's activation, does): the
    // dialog's focus scope restores nothing, since focus isn't inside it.
    await dialog
      .getByRole('button', { name: 'Cancel' })
      .evaluate((el) => (el as HTMLElement).click());
    await expect(dialog).toHaveCount(0);
    await expect(retry).toBeFocused();
    // Everything recorded as focus entered the snackbar went with the dialog; focus goes to
    // the button that opened it, never to the page.
    await page.keyboard.press('Escape');
    await expect(host.getByText('Couldn’t rename the file')).toHaveCount(0);
    await expect(rename).toBeFocused();
  });
});
