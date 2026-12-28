import { expect, test, type Locator, type Page } from '@playwright/test';
import { layoutSafetySuite, OVERRIDES } from './layout-safety';
import { expectKeyboardFocusRing, expectStateLayer, panelLayout } from './overlay-safety';
import { MODES, THEMES } from './shots';
import { openStory } from './story';

const settle = (page: Page) => page.waitForTimeout(600);

interface DialogTransition {
  /** The transitioned property. */
  property: string;
  /** Its start and end, for a `clip-path` transition. */
  clip: string[];
  /** Whether the dialog was leaving when it started. */
  exiting: boolean;
  /** The wrapper's computed `clip-path` when it started. */
  clipPath: string;
}

/**
 * Starts recording the transitions that start on a dialog's motion wrapper (the panel's
 * parent). Call it before the action that opens or closes the dialog: each transition is
 * recorded as it starts, so it can't finish unseen on a slow machine before the test looks.
 */
async function recordDialogMotion(page: Page) {
  await page.evaluate(() => {
    const records: DialogTransition[] = [];
    (window as unknown as { dialogMotion: DialogTransition[] }).dialogMotion = records;
    document.addEventListener(
      'transitionrun',
      (event) => {
        const wrapper = event.target;
        if (
          !(wrapper instanceof HTMLElement) ||
          !wrapper.querySelector(':scope > [role="dialog"], :scope > [role="alertdialog"]')
        ) {
          return;
        }
        const transition = wrapper
          .getAnimations()
          .find(
            (animation) => (animation as CSSTransition).transitionProperty === event.propertyName,
          );
        const frames = (transition?.effect as KeyframeEffect | null)?.getKeyframes() ?? [];
        records.push({
          property: event.propertyName,
          clip:
            event.propertyName === 'clip-path'
              ? frames.map((frame) => frame.clipPath as string)
              : [],
          exiting: wrapper.hasAttribute('data-exiting'),
          clipPath: getComputedStyle(wrapper).clipPath,
        });
      },
      true,
    );
  });
  const all = () =>
    page.evaluate(() => (window as unknown as { dialogMotion: DialogTransition[] }).dialogMotion);
  return {
    all,
    /** The last `clip-path` transition's start and end (empty before one starts). */
    clip: async () =>
      (await all()).filter((record) => record.property === 'clip-path').at(-1)?.clip ?? [],
  };
}

test.describe('Dialog visual regression', () => {
  for (const theme of THEMES) {
    for (const mode of MODES) {
      test(`with icon · ${theme} · ${mode}`, async ({ page }) => {
        await openStory(page, 'components-dialog--with-icon', { theme, mode });
        await settle(page);
        await expect(page).toHaveScreenshot(`with-icon-${theme}-${mode}.png`);
      });
    }
  }

  for (const mode of MODES) {
    test(`full screen · phone · ${mode}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 760 });
      await openStory(page, 'components-dialog--full-screen-compact', { mode });
      await page.getByRole('button', { name: 'Edit name' }).click();
      await settle(page);
      await expect(page).toHaveScreenshot(`full-screen-phone-${mode}.png`);
    });
  }

  test('dividers', async ({ page }) => {
    await openStory(page, 'components-dialog--dividers');
    await settle(page);
    await expect(page).toHaveScreenshot('dividers.png');
  });

  test('long content · rtl', async ({ page }) => {
    await page.setViewportSize({ width: 420, height: 700 });
    await openStory(page, 'components-dialog--long-content', { dir: 'rtl' });
    await settle(page);
    // The dialog is portalled out of the RTL story root but keeps its direction.
    expect(
      await page.getByRole('alertdialog').evaluate((el) => getComputedStyle(el).direction),
    ).toBe('rtl');
    await expect(page).toHaveScreenshot('long-content-rtl.png');
  });
});

test.describe('Dialog behaviour', () => {
  test('opens to rest unclipped and unmoved, named by its title, focusing its first action', async ({
    page,
  }) => {
    await openStory(page, 'components-dialog--basic');
    await page.getByRole('button', { name: 'Open dialog' }).click();
    const dialog = page.getByRole('alertdialog', { name: 'Discard draft?' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await settle(page);
    const motion = dialog.locator('xpath=..');
    expect(await motion.evaluate((el) => getComputedStyle(el).scale)).toBe('none');
    expect(await motion.evaluate((el) => getComputedStyle(el).clipPath)).toBe(
      'inset(-32px round 60px)',
    );
    expect(await motion.evaluate((el) => getComputedStyle(el).translate)).toBe('none');
    expect(await motion.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
    const box = (await dialog.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(280);
    expect(box.width).toBeLessThanOrEqual(560);
    expect(await dialog.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)).toBe('28px');
  });

  // Forced colours drop the fill and shadow, so the panel draws a 1px outline (2026-10-15).
  test('keeps an edge in forced colours', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openStory(page, 'components-dialog--basic');
    await page.getByRole('button', { name: 'Open dialog' }).click();
    const dialog = page.getByRole('alertdialog', { name: 'Discard draft?' });
    await expect(dialog).toBeVisible();
    const style = await dialog.evaluate((el) => {
      const s = getComputedStyle(el);
      return `${s.outlineStyle} ${s.outlineWidth}`;
    });
    expect(style).toBe('solid 1px');
  });

  test('opened by Space on a switch, its first field takes focus', async ({ page }) => {
    await openStory(page, 'components-dialog--opened-by-switch');
    await page.getByRole('switch', { name: 'App lock' }).focus();
    await page.keyboard.press('Space');
    const dialog = page.getByRole('alertdialog', { name: 'Set a code' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('textbox', { name: 'Code' })).toBeFocused();
    // Escape works from there: focus is in the dialog, not on the page.
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('traps focus, closes on Escape and returns focus to the trigger', async ({ page }) => {
    await openStory(page, 'components-dialog--basic');
    const trigger = page.getByRole('button', { name: 'Open dialog' });
    await trigger.click();
    const dialog = page.getByRole('alertdialog');
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Tab');
      expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test('a plain dialog closes when pressing the scrim; basic (alert) dialogs do not', async ({
    page,
  }) => {
    await openStory(page, 'components-dialog--plain');
    await page.getByRole('button', { name: 'Open dialog' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.mouse.click(10, 10);
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await openStory(page, 'components-dialog--alert');
    await page.getByRole('button', { name: 'Reset settings' }).click();
    await page.mouse.click(10, 10);
    await settle(page);
    await expect(page.getByRole('alertdialog', { name: 'Reset all settings?' })).toBeVisible();
  });

  test('a dialog inside its content opens by its own state, never with it', async ({ page }) => {
    await openStory(page, 'components-dialog--dialog-inside');
    await page.getByRole('button', { name: 'New post' }).click();
    const outer = page.getByRole('dialog', { name: 'New post' });
    await expect(outer).toBeVisible();
    // The one dialog its trigger opened. Taking the trigger's state, the dialog inside
    // opened with it, each made the other inert, and nothing in either could take focus.
    await expect(page.locator('[role="dialog"]')).toHaveCount(1);
    const post = outer.getByRole('textbox', { name: 'Post' });
    await expect(post).toBeFocused();
    await page.keyboard.type('Hello');
    await expect(post).toHaveValue('Hello');

    // The one inside opens when asked, takes focus, and closes alone.
    await outer.getByRole('button', { name: 'Add a link' }).click();
    const inner = page.getByRole('dialog', { name: 'Add a link' });
    await expect(inner).toBeVisible();
    await expect(inner.getByRole('textbox', { name: 'Address' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(inner).toBeHidden();
    await expect(outer).toBeVisible();
    await expect(outer.getByRole('button', { name: 'Add a link' })).toBeFocused();
    await expect(post).toHaveValue('Hello');
  });

  test('locks page scroll while open', async ({ page }) => {
    await openStory(page, 'components-dialog--basic');
    await page.getByRole('button', { name: 'Open dialog' }).click();
    await expect(page.getByRole('alertdialog')).toBeVisible();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe(
      'hidden',
    );
  });

  test('long content scrolls inside; stacked actions put the confirm action on top', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 420, height: 700 });
    await openStory(page, 'components-dialog--long-content');
    await settle(page);
    const dialog = page.getByRole('alertdialog');
    const content = page.getByTestId('content');
    expect((await dialog.boundingBox())!.height).toBeLessThanOrEqual(700 - 48);
    expect(await content.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
    const accept = (await page.getByRole('button', { name: /Accept/ }).boundingBox())!;
    const decline = (await page.getByRole('button', { name: /Decline/ }).boundingBox())!;
    expect(accept.y).toBeLessThan(decline.y);
    // Focus and reading order follow the stack, top to bottom: Accept, then Decline.
    const actions = dialog.locator('[data-slot="actions"]');
    await expect(actions).toHaveAttribute('data-stacked', 'true');
    expect(
      await actions.evaluate((el) => [...el.children].map((child) => child.textContent)),
    ).toEqual(['Accept all the terms above', 'Decline and close this window']);
    // Initial focus stays on the dismissive action, now the bottom one; Accept is before it.
    await expect(page.getByRole('button', { name: /Decline/ })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('button', { name: /Accept/ })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: /Decline/ })).toBeFocused();
    // Wide enough for one row, they're back in authoring order, Decline first, and focus stays.
    await page.setViewportSize({ width: 900, height: 700 });
    await expect(actions).not.toHaveAttribute('data-stacked');
    await expect(page.getByRole('button', { name: /Decline/ })).toBeFocused();
    const row = {
      accept: (await page.getByRole('button', { name: /Accept/ }).boundingBox())!,
      decline: (await page.getByRole('button', { name: /Decline/ }).boundingBox())!,
    };
    expect(row.decline.x).toBeLessThan(row.accept.x);
    expect(row.decline.y).toBe(row.accept.y);
  });

  test('full screen on a phone: fills the window, header carries close and the action', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 760 });
    await openStory(page, 'components-dialog--full-screen-compact');
    const trigger = page.getByRole('button', { name: 'Edit name' });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Edit name' });
    // Polled to the nearest pixel: while the enter settles, the panel can sit a fraction of a
    // pixel off (y = -0.0001 was seen under load). `+ 0` turns a rounded -0 into 0.
    await expect
      .poll(async () => {
        const box = (await dialog.boundingBox())!;
        const px = (value: number) => Math.round(value) + 0;
        return { x: px(box.x), y: px(box.y), width: px(box.width), height: px(box.height) };
      })
      .toEqual({ x: 0, y: 0, width: 390, height: 760 });
    await settle(page);
    expect(await dialog.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)).toBe('0px');
    const header = dialog.getByRole('heading', { name: 'Edit name' }).locator('xpath=..');
    expect((await header.boundingBox())!.height).toBe(56);
    // The spec: content 24px from the top, and an on-surface close icon like the headline.
    const content = page.getByTestId('content');
    expect(await content.evaluate((el) => getComputedStyle(el).paddingTop)).toBe('24px');
    const headline = dialog.getByRole('heading', { name: 'Edit name' });
    expect(
      await dialog
        .getByRole('button', { name: 'Close' })
        .evaluate((el) => getComputedStyle(el).color),
    ).toBe(await headline.evaluate((el) => getComputedStyle(el).color));
    // One Save (the header's); the DialogActions row is hidden.
    await expect(dialog.getByRole('button', { name: 'Save' })).toHaveCount(1);
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toHaveCount(0);
    const close = dialog.getByRole('button', { name: 'Close' });
    const target = (await close.locator('[data-touch-target]').boundingBox())!;
    expect(target.width).toBeGreaterThanOrEqual(48);
    expect(target.height).toBeGreaterThanOrEqual(48);
    await close.click();
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  for (const mode of ['light', 'dark'] as const) {
    test(`a theme's container colour paints the dialog at every width, while it opens too · ${mode}`, async ({
      page,
    }) => {
      const colour = 'rgb(1, 2, 3)';
      for (const width of [412, 1280]) {
        await page.setViewportSize({ width, height: 760 });
        await openStory(page, 'components-dialog--full-screen-compact', { mode });
        // On the theme scope, as an app sets it; the overlay carries the scope's attributes.
        await page.addStyleTag({
          content: `[data-theme] { --md-comp-dialog-container-color: ${colour}; }`,
        });
        // Every frame from the press until it rests.
        const frames = page.evaluate(
          () =>
            new Promise<string[]>((resolve) => {
              const seen: string[] = [];
              const start = performance.now();
              const frame = () => {
                const panel = document.querySelector(
                  '[role="dialog"][data-tokens~="md-comp-dialog"]',
                );
                if (panel) seen.push(getComputedStyle(panel).backgroundColor);
                if (performance.now() - start < 900) requestAnimationFrame(frame);
                else resolve(seen);
              };
              requestAnimationFrame(frame);
            }),
        );
        await page.getByRole('button', { name: 'Edit name' }).click();
        const seen = await frames;
        expect(seen.length, `${width}px`).toBeGreaterThan(5);
        expect(new Set(seen), `${width}px`).toEqual(new Set([colour]));
      }
    });
  }

  test('full screen "compact" stays a basic dialog on larger windows', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 760 });
    await openStory(page, 'components-dialog--full-screen-compact');
    await page.getByRole('button', { name: 'Edit name' }).click();
    const dialog = page.getByRole('dialog', { name: 'Edit name' });
    await settle(page);
    expect((await dialog.boundingBox())!.width).toBeLessThanOrEqual(560);
    expect(await dialog.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)).toBe('28px');
    await expect(dialog.getByRole('button', { name: 'Close' })).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeVisible();
    // Initial focus skips the header's hidden close button.
    await expect(dialog.getByRole('textbox', { name: 'Name' })).toBeFocused();
  });

  test('a placed dialog keeps 56px from the edge of a wide window', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 760 });
    await openStory(page, 'components-dialog--placement-top');
    await settle(page);
    expect((await page.getByRole('alertdialog').boundingBox())!.y).toBe(56);
  });

  test('classNames.positioner places it anywhere, keeping the window margin', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 760 });
    await openStory(page, 'components-dialog--custom-position');
    await page.getByRole('button', { name: 'Open dialog' }).click();
    await settle(page);
    const wide = (await page.getByRole('alertdialog').boundingBox())!;
    expect(wide.y).toBe(56);
    expect(wide.x + wide.width).toBe(1024 - 56);

    await page.setViewportSize({ width: 390, height: 760 });
    await settle(page);
    const compact = (await page.getByRole('alertdialog').boundingBox())!;
    expect(compact.y).toBe(24);
    expect(compact.x + compact.width).toBe(390 - 24);
  });

  test('full screen without a header action shows a 56px bottom action bar', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 760 });
    await openStory(page, 'components-dialog--full-screen-bottom-bar');
    await page.getByRole('button', { name: 'Filters' }).click();
    const dialog = page.getByRole('dialog', { name: 'Filters' });
    await settle(page);
    await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused();
    const apply = (await dialog.getByRole('button', { name: 'Apply' }).boundingBox())!;
    expect(apply.y + apply.height).toBeGreaterThan(760 - 56);
    await expect(page).toHaveScreenshot('full-screen-bottom-bar.png');
  });
});

test.describe('Dialog spec details', () => {
  test('a dialog with short text is still 280px wide, within the window margins', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openStory(page, 'components-dialog--acknowledgement');
    await settle(page);
    expect((await page.getByRole('alertdialog').boundingBox())!.width).toBe(280);
    await page.setViewportSize({ width: 320, height: 640 });
    await settle(page);
    expect((await page.getByRole('alertdialog').boundingBox())!.width).toBe(320 - 48);
  });

  test('reduced motion: the panel fades out instead of vanishing', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openStory(page, 'components-dialog--basic');
    await page.getByRole('button', { name: 'Open dialog' }).click();
    const dialog = page.getByRole('alertdialog');
    await settle(page);
    const motion = await recordDialogMotion(page);
    await page.keyboard.press('Escape');
    // The exit's fade, recorded as it starts: leaving, unclipped.
    await expect
      .poll(async () =>
        (await motion.all())
          .filter((record) => record.property === 'opacity')
          .map(({ exiting, clipPath }) => ({ exiting, clip: clipPath })),
      )
      .toContainEqual({ exiting: true, clip: 'inset(-32px round 60px)' });
    await expect(dialog).toHaveCount(0);
  });

  test('initial focus goes to the dismissive action, on one line and stacked', async ({ page }) => {
    // One line: the dismissive action is first.
    await page.setViewportSize({ width: 900, height: 700 });
    await openStory(page, 'components-dialog--long-content');
    await settle(page);
    const actions = page.getByRole('alertdialog').locator('[data-slot="actions"]');
    await expect(actions).not.toHaveAttribute('data-stacked');
    await expect(page.getByRole('button', { name: /Decline/ })).toBeFocused();
    // Stacked from the start: the dismissive action is the bottom one, after Accept.
    await page.setViewportSize({ width: 420, height: 700 });
    await openStory(page, 'components-dialog--long-content');
    await settle(page);
    await expect(actions).toHaveAttribute('data-stacked', 'true');
    await expect(page.getByRole('button', { name: /Decline/ })).toBeFocused();
    // Closed and opened again while stacked, it lands there again.
    await page.keyboard.press('Escape');
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await page.getByRole('button', { name: 'Open dialog' }).click();
    await settle(page);
    await expect(actions).toHaveAttribute('data-stacked', 'true');
    await expect(page.getByRole('button', { name: /Decline/ })).toBeFocused();
  });

  test('scrolling content is reachable and scrollable from the keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 420, height: 700 });
    await openStory(page, 'components-dialog--long-content');
    await settle(page);
    const content = page.getByTestId('content');
    // Initial focus is on the dismissive action; the scrolling content comes before the
    // stacked actions.
    await expect(page.getByRole('button', { name: /Decline/ })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(content).toBeFocused();
    expect(await content.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid');
    // The content reaches the panel's sides, so its ring is drawn inside, never across the
    // panel's rounded edge (2026-12-05).
    const ring = await content.evaluate((el) => {
      const style = getComputedStyle(el);
      const outside = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth);
      const box = el.getBoundingClientRect();
      const panel = el.closest('[role="alertdialog"]')!.getBoundingClientRect();
      return {
        outside,
        inside: [box.left - outside - panel.left, panel.right - (box.right + outside)],
      };
    });
    expect(ring.outside).toBeLessThanOrEqual(0);
    expect(Math.min(...ring.inside)).toBeGreaterThanOrEqual(0);
    await page.keyboard.press('PageDown');
    await expect.poll(() => content.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  });

  test('optional dividers frame the content across the panel', async ({ page }) => {
    await openStory(page, 'components-dialog--dividers');
    await settle(page);
    const dialog = page.getByRole('alertdialog');
    const content = page.getByTestId('content');
    const style = await content.evaluate((el) => {
      const s = getComputedStyle(el);
      return [s.borderTopWidth, s.borderBottomWidth, s.borderTopStyle];
    });
    expect(style).toEqual(['1px', '1px', 'solid']);
    expect((await content.boundingBox())!.width).toBe((await dialog.boundingBox())!.width);
    // The confirming action waits for a choice; the dismissive one never does.
    await expect(dialog.getByRole('button', { name: 'OK' })).toBeDisabled();
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeEnabled();
    await dialog.getByText('Luna').click();
    await expect(dialog.getByRole('button', { name: 'OK' })).toBeEnabled();
  });

  test('a FAB grows into the full-screen dialog and it shrinks back into it', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 760 });
    await openStory(page, 'components-dialog--container-transform');
    const fab = page.getByRole('button', { name: 'New event' });
    const box = (await fab.boundingBox())!;
    const enter = await recordDialogMotion(page);
    await fab.click();
    const dialog = page.getByRole('dialog', { name: 'New event' });
    await expect.poll(async () => (await enter.clip()).length).toBeGreaterThan(0);
    const [from, to] = await enter.clip();
    const inset = `inset(${box.y}px ${390 - box.x - box.width}px ${760 - box.y - box.height}px ${box.x}px round 16px)`;
    expect(from).toBe(inset);
    expect(to).toMatch(/^inset\(0px/);
    await settle(page);
    await page.waitForTimeout(400);
    expect((await dialog.boundingBox())!).toMatchObject({ x: 0, y: 0, width: 390, height: 760 });

    const exit = await recordDialogMotion(page);
    await page.keyboard.press('Escape');
    await expect.poll(async () => (await exit.clip())[1]).toBe(inset);
    await expect(dialog).toHaveCount(0);
    await expect(fab).toBeFocused();
  });

  // The exit never collapses past the FAB (2026-10-15): the fast spatial spring overshot it
  // to zero height and regrew while still visible.
  test('the container transform shrinks into the FAB without passing it', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 760 });
    await openStory(page, 'components-dialog--container-transform');
    const fab = page.getByRole('button', { name: 'New event' });
    const box = (await fab.boundingBox())!;
    await fab.click();
    const dialog = page.getByRole('dialog', { name: 'New event' });
    await expect(dialog).toBeVisible();
    await settle(page);
    await page.waitForTimeout(400);
    await dialog.evaluate((el) => {
      const motion = el.parentElement!;
      const tops: number[] = [];
      (window as unknown as { __tops: number[] }).__tops = tops;
      const tick = () => {
        if (!motion.isConnected) return;
        const match = /^inset\(([\d.]+)px/.exec(getComputedStyle(motion).clipPath);
        if (match && Number(getComputedStyle(motion).opacity) > 0) tops.push(Number(match[1]));
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    const tops = await page.evaluate(() => (window as unknown as { __tops: number[] }).__tops);
    expect(tops.length).toBeGreaterThan(3);
    expect(Math.max(...tops), tops.join(' ')).toBeLessThanOrEqual(box.y + 1);
  });

  test('reduced motion: the container transform falls back to the fade', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 760 });
    await openStory(page, 'components-dialog--container-transform');
    const motion = await recordDialogMotion(page);
    await page.getByRole('button', { name: 'New event' }).click();
    const dialog = page.getByRole('dialog', { name: 'New event' });
    await expect(dialog).toBeVisible();
    await settle(page);
    // It fades in, with no clip from the FAB.
    expect((await motion.all()).map((record) => record.property)).toContain('opacity');
    expect(await motion.clip()).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    // Not clipped back into the FAB: the clip keeps the window while it only fades.
    const exit = (await motion.all()).filter((record) => record.exiting);
    expect(exit.map((record) => record.property)).toContain('opacity');
    for (const record of exit) expect(record.clipPath).toBe('inset(0px)');
    expect(await motion.clip()).toEqual([]);
  });

  test('closing a full-screen dialog with changes asks to discard them; errors show inline', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 760 });
    await openStory(page, 'components-dialog--discard-confirmation');
    await page.getByRole('button', { name: 'New event' }).click();
    const editor = page.getByRole('dialog', { name: 'New event' });
    await editor.getByRole('button', { name: 'Save' }).click();
    await expect(editor.getByText('Enter a title')).toBeVisible();
    await editor.getByRole('textbox', { name: 'Title' }).fill('Lunch with Priya');
    await editor.getByRole('button', { name: 'Close' }).click();
    const confirm = page.getByRole('alertdialog', { name: 'Discard event?' });
    await expect(confirm).toBeVisible();
    await confirm.getByRole('button', { name: 'Keep editing' }).click();
    await expect(confirm).toHaveCount(0);
    await expect(editor).toBeVisible();
    await page.keyboard.press('Escape');
    await page
      .getByRole('alertdialog', { name: 'Discard event?' })
      .getByRole('button', { name: 'Discard' })
      .click();
    await expect(editor).toHaveCount(0);
  });
});

/** The consumer layout classes of the §10 override matrix (`apps/docs/stories/layout-overrides.ts`). */
const POSITIONER_OVERRIDES = [
  'none',
  'fixed',
  'absolute',
  'sticky',
  'static',
  'overflowHidden',
  'overflowVisible',
  'fullWidth',
  'transform',
];

/**
 * The positioner story's panel width, set by its text: Chromium on Linux lays the same
 * text out 15px narrower than on macOS.
 */
const TEXT_WIDTH = process.platform === 'linux' ? 485 : 500;

/*
 * Touch targets at the content's edges (2026-12-05): from medium windows up the basic dialog's
 * content scrolled, and its 24px sat outside it, so a 48px target reaching past the content
 * (a 40px icon button's, 4px each side) made the dialog scroll sideways, and its outer 4px
 * took no press at the start edge. The content's inline padding is now the scroller's own.
 */
test.describe('Dialog content edge targets', () => {
  const FORMS = ['basic', 'full screen', 'compact', 'fixed width'] as const;
  for (const width of [390, 600, 840, 1280]) {
    for (const dir of ['ltr', 'rtl'] as const) {
      // A 320px content and the panel's 48px of padding don't fit a 390px window.
      for (const form of FORMS.filter((f) => f !== 'fixed width' || width >= 600)) {
        test(`${form} · ${width}px · ${dir}: never scrolls sideways; the targets take a press at their edges`, async ({
          page,
        }) => {
          await page.setViewportSize({ width, height: 800 });
          await openStory(page, 'components-dialog--edge-targets', { dir });
          await page.getByRole('button', { name: form, exact: true }).click();
          await settle(page);
          const dialog = page.getByRole('dialog', { name: 'Guests' });
          const content = page.getByTestId('content');
          const measured = await content.evaluate((el) => {
            const before = { scrollWidth: el.scrollWidth, clientWidth: el.clientWidth };
            el.scrollLeft = 40;
            return { ...before, scrollLeft: el.scrollLeft };
          });
          expect(measured.scrollWidth).toBe(measured.clientWidth);
          expect(measured.scrollLeft).toBe(0);
          await expect(content).not.toHaveAttribute('data-scrollable');

          // The text column is where it was: 24px in from the panel's sides, or the content's
          // own width.
          const panel = (await dialog.boundingBox())!;
          const row = (await page.getByTestId('edge-row').first().boundingBox())!;
          if (form === 'fixed width') {
            expect(row.width).toBe(320);
          } else {
            expect(row.x - panel.x).toBe(24);
            expect(panel.x + panel.width - (row.x + row.width)).toBe(24);
          }

          // The 1px just inside each target's outer edges belongs to its button.
          for (const name of ['Edit Alex Morgan', 'Remove Alex Morgan']) {
            const button = dialog.getByRole('button', { name });
            const hits = await button.evaluate((el) => {
              const box = el.getBoundingClientRect();
              const y = box.top + box.height / 2;
              const reach = (48 - box.width) / 2;
              return [box.left - reach + 1, box.right + reach - 1].map(
                (x) => document.elementFromPoint(x, y)?.closest('button') === el,
              );
            });
            expect(hits, name).toEqual([true, true]);
          }
        });
      }
    }
  }
});

/*
 * An app's padding on the content's or the panel's sides keeps the meaning it had before the
 * content took the panel's 24px as its own (2026-12-05): the content's padding adds to the
 * panel's, and the panel's replaces it; nothing reaches past the panel. The insets are those
 * measured on the dialog before that change.
 */
test.describe("Dialog content: an app's side padding", () => {
  const INSETS = {
    'content p-0': 24,
    'content px-4': 40,
    'content w-full px-4': 40,
    'panel px-4': 16,
  } as const;
  for (const width of [390, 840]) {
    for (const dir of ['ltr', 'rtl'] as const) {
      for (const [form, inset] of Object.entries(INSETS)) {
        test(`${form} · ${width}px · ${dir}: the text ${inset}px in, inside the panel`, async ({
          page,
        }) => {
          await page.setViewportSize({ width, height: 800 });
          await openStory(page, 'components-dialog--edge-targets', { dir });
          await page.getByRole('button', { name: form, exact: true }).click();
          await settle(page);
          const panel = (await page.getByRole('dialog', { name: 'Guests' }).boundingBox())!;
          const content = (await page.getByTestId('content').boundingBox())!;
          const row = (await page.getByTestId('edge-row').first().boundingBox())!;
          expect(row.x - panel.x).toBe(inset);
          expect(panel.x + panel.width - (row.x + row.width)).toBe(inset);
          expect(content.x).toBeGreaterThanOrEqual(panel.x);
          expect(content.x + content.width).toBeLessThanOrEqual(panel.x + panel.width);
        });
      }
    }
  }
});

test.describe('Dialog classNames.positioner layout safety', () => {
  for (const override of POSITIONER_OVERRIDES) {
    for (const transformedAncestor of [false, true]) {
      const name = `${override}${transformedAncestor ? ' · transformed ancestor' : ''}`;
      test(name, async ({ page }) => {
        await page.setViewportSize({ width: 1024, height: 760 });
        await openStory(
          page,
          'components-dialog--positioner-override',
          {},
          { override, transformedAncestor },
        );
        const motion = await recordDialogMotion(page);
        await page.getByRole('button', { name: 'Open dialog' }).click();
        const dialog = page.getByRole('dialog', { name: 'Sync across devices?' });
        // Enter motion: the container grows downward on its library-owned wrapper.
        await expect
          .poll(async () => (await motion.clip())[0])
          .toBe('inset(0px 0px 100% round 28px)');
        await settle(page);

        const panel = await dialog.evaluate((el) => {
          const motion = getComputedStyle(el.parentElement!);
          const box = el.getBoundingClientRect();
          return {
            width: (el as HTMLElement).offsetWidth,
            radius: getComputedStyle(el).borderTopLeftRadius,
            clip: motion.clipPath,
            opacity: motion.opacity,
            inWindow:
              box.top >= 0 &&
              box.left >= 0 &&
              box.bottom <= window.innerHeight &&
              box.right <= window.innerWidth,
          };
        });
        // The consumer's class reached the positioner.
        const positioner = await dialog.evaluate((el) => {
          const style = getComputedStyle(el.parentElement!.parentElement!);
          return { position: style.position, transformed: style.rotate !== 'none' };
        });
        expect(positioner).toEqual({
          position: ['absolute', 'sticky', 'static'].includes(override) ? override : 'fixed',
          transformed: override === 'transform',
        });
        // The text sets the panel's width (between 280px and 560px) in every case.
        expect(panel).toEqual({
          width: TEXT_WIDTH,
          radius: '28px',
          clip: 'inset(-32px round 60px)',
          opacity: '1',
          inWindow: true,
        });

        // The scrim still covers the whole window.
        const scrim = await page.evaluate(() => {
          const el = document.querySelector<HTMLElement>('[aria-hidden="true"].bg-scrim\\/32')!;
          const box = el.getBoundingClientRect();
          return [box.x, box.y, box.width, box.height];
        });
        expect(scrim).toEqual([0, 0, 1024, 760]);

        // Focus starts on the first action, and the keyboard focus ring is an outline.
        await expect(dialog.getByRole('button', { name: 'Not now' })).toBeFocused();
        await page.keyboard.press('Tab');
        const sync = dialog.getByRole('button', { name: 'Sync' });
        await expect(sync).toBeFocused();
        await expect(sync).toHaveAttribute('data-focus-visible', 'true');
        expect(await sync.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid');

        // Pressing inside keeps it open; pressing outside dismisses it with the exit motion.
        await dialog.getByText('Your theme and layout').click();
        await expect(dialog).toBeVisible();
        const exit = await recordDialogMotion(page);
        await page.mouse.click(8, 8);
        await expect
          .poll(async () => (await exit.all()).some((record) => record.exiting))
          .toBe(true);
        await expect(dialog).toHaveCount(0);
      });
    }
  }
});

test.describe('Dialog layout safety', () => {
  /** Opens the story's dialog from its trigger and checks the open panel. */
  async function openAndCheck(page: Page, override: string) {
    await page.getByTestId('target').click();
    const dialog = page.getByRole('dialog', { name: 'Sync across devices?' });
    // Focus starts on the first action.
    await expect(dialog.getByRole('button', { name: 'Not now' })).toBeFocused();
    await settle(page);
    const panel = await panelLayout(dialog);
    expect(panel).toMatchObject({ radius: '28px', inWindow: true, onTop: true });
    if (override !== 'fullWidth') expect(panel.width).toBe(TEXT_WIDTH);
    return dialog;
  }

  // The trigger keeps its size, corners, state layer and focus ring, and still opens the
  // dialog, which returns focus to it on Escape.
  layoutSafetySuite('components-dialog--layout-override', {
    height: 40,
    radius: '20px',
    interactive: false,
    directions: ['ltr'],
    async check(page, target) {
      await expectStateLayer(target);
      await expectKeyboardFocusRing(page, target);
      const dialog = await openAndCheck(page, 'none');
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      await expect(target).toBeFocused();
    },
  });

  // A layout class on the dialog (`className`, on its outermost element) leaves the panel
  // visible, sized and focusable.
  for (const override of OVERRIDES) {
    test(`panel · ${override}`, async ({ page }) => {
      await page.setViewportSize({ width: 1024, height: 760 });
      await openStory(page, 'components-dialog--layout-override', {}, { override, part: 'panel' });
      const dialog = await openAndCheck(page, override);
      await page.keyboard.press('Tab');
      const sync = dialog.getByRole('button', { name: 'Sync' });
      await expect(sync).toBeFocused();
      await expect(sync).toHaveAttribute('data-focus-visible', 'true');
      expect(await sync.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid');
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      await expect(page.getByTestId('target')).toBeFocused();
    });
  }
});

test.describe('Elevation in a ThemeScope', () => {
  // A scope's shadow colour reaches the elevation shadows, in place (a card) and in an
  // overlay portalled from the scope (the dialog); outside it they keep the default colour.
  test('a custom shadow colour changes the shadows inside the scope', async ({ page }) => {
    await openStory(page, 'tokens-md-sys-elevation--scoped-shadow');
    const dialog = page.getByRole('dialog', { name: 'Scoped dialog' });
    await expect(dialog).toBeVisible();
    await settle(page);
    const shadow = (locator: Locator) => locator.evaluate((el) => getComputedStyle(el).boxShadow);
    // How the browser writes the key shadow's colour: red at 30%.
    const red = await page.evaluate(() => {
      const probe = document.createElement('div');
      probe.style.color = 'color-mix(in srgb, rgb(255, 0, 0) 30%, transparent)';
      document.body.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    });
    const plain = await shadow(page.getByTestId('default-card'));
    const card = await shadow(page.getByTestId('scoped-card'));
    expect(plain).not.toContain(red);
    expect(card).toContain(red);
    expect(card).not.toBe(plain);
    expect(await shadow(dialog)).toContain(red);
  });
});

test.describe('Dialog first field', () => {
  for (const name of [
    'outlined text',
    'filled text',
    'outlined date',
    'outlined time',
    'outlined select',
    'outlined autocomplete',
    'date field',
  ]) {
    test(`${name}: the floated label shows whole above the scroll edge`, async ({ page }) => {
      await openStory(page, 'components-dialog--first-field');
      await page.getByRole('button', { name, exact: true }).click();
      const content = page.getByTestId('content');
      await expect(content).toBeVisible();
      await settle(page);
      const { contentTop, labelTop } = await content.evaluate((element) => {
        const label = element.querySelector('label');
        return {
          contentTop: element.getBoundingClientRect().top,
          labelTop: label?.getBoundingClientRect().top ?? -1,
        };
      });
      expect(labelTop).toBeGreaterThanOrEqual(contentTop);
    });
  }
});

test.describe('Dialog focus after a control leaves', () => {
  test("a step's Next leaving hands focus to the header's close, without its tooltip, so one Escape closes it", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await openStory(page, 'components-dialog--steps');
    await page.getByRole('button', { name: 'Set up backup' }).focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByTestId('dialog');
    await settle(page);
    const next = dialog.getByRole('button', { name: 'Next' });
    await next.focus();
    await page.keyboard.press('Enter');
    await expect(dialog.getByRole('button', { name: 'Done' })).toBeVisible();
    // Focus moves to the dialog's first control as Next leaves, never to the page, and the
    // dialog moved it, not the person: no tooltip, so the first Escape closes the dialog.
    const close = dialog.getByRole('button', { name: 'Close' });
    await expect(close).toBeFocused();
    await expect(close).toHaveAttribute('data-focus-visible', 'true');
    // Give a tooltip that wrongly opened time to load and show.
    await page.waitForTimeout(500);
    await expect(page.getByRole('tooltip')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test("a row's menu that removes its own trigger hands focus to the first control once it closes", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await openStory(page, 'components-dialog--row-menus');
    await page.getByRole('button', { name: 'Shared with' }).focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByTestId('dialog');
    await settle(page);
    await dialog.getByRole('button', { name: 'Options for Sam' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Remove' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(dialog.getByRole('button', { name: 'Options for Sam' })).toHaveCount(0);
    await expect(page.getByRole('menu')).toHaveCount(0);
    // The menu returns focus to its trigger, which left with the row: without the dialog,
    // focus falls to the page.
    const first = dialog.getByRole('button', { name: 'Options for Alex' });
    await expect(first).toBeFocused();
    await page.waitForTimeout(500);
    await expect(page.getByRole('tooltip')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
});

// The outer dialog's effects ran after the inner one's as the page came back, so both were inert
// and Escape closed neither (2026-12-26).
test('two dialogs in a page hidden and shown again keep their order, text and focus', async ({
  page,
}) => {
  await openStory(page, 'components-dialog--kept-page');
  await page.getByRole('button', { name: 'Edit trip' }).click();
  await settle(page);
  await page.getByRole('button', { name: 'Add a stop' }).click();
  await settle(page);
  const stop = page.getByTestId('stop');
  const trip = page.getByTestId('trip');
  await stop.getByRole('textbox').fill('Lake');
  await stop.getByRole('button', { name: 'See the map' }).click();
  const back = page.getByRole('button', { name: 'Back to the trip' });
  await expect(back).toBeVisible();
  await expect(stop).toBeHidden();
  await settle(page);
  // What each frame shows from the press on: never the inner dialog under the outer one, nor a
  // dialog leaving.
  await page.evaluate(() => {
    const frames: string[] = [];
    (window as unknown as { frames: string[] }).frames = frames;
    const note = () => {
      const panel = document.querySelector('[data-testid="stop"]');
      if (panel?.checkVisibility()) {
        frames.push(
          [
            panel.closest('[inert]') ? 'inert' : 'live',
            document.querySelector('[data-exiting]') ? 'leaving' : 'open',
            document.documentElement.style.overflow,
          ].join(' '),
        );
      }
      requestAnimationFrame(note);
    };
    requestAnimationFrame(note);
  });
  const motion = await recordDialogMotion(page);
  await back.click();
  await expect(stop).toBeVisible();
  await settle(page);
  const frames = await page.evaluate(() => (window as unknown as { frames: string[] }).frames);
  expect([...new Set(frames)]).toEqual(['live open hidden']);
  await expect(stop.getByRole('textbox')).toHaveValue('Lake');
  const map = stop.getByRole('button', { name: 'See the map' });
  await expect(map).toBeFocused();
  // Tab stays inside the inner one.
  for (let press = 0; press < 4; press++) {
    await page.keyboard.press('Tab');
    expect(await stop.evaluate((panel) => panel.contains(document.activeElement))).toBe(true);
  }
  // The entrance the browser plays for what was hidden, once each.
  expect((await motion.all()).map(({ property }) => property).sort()).toEqual([
    'clip-path',
    'clip-path',
    'opacity',
    'opacity',
    'translate',
    'translate',
  ]);
  // One Back each, though the page came back through one.
  await page.goBack();
  await expect(stop).toBeHidden();
  await expect(trip).toBeVisible();
  await expect(trip.getByRole('button', { name: 'Add a stop' })).toBeFocused();
  await settle(page);
  await page.goBack();
  await expect(trip).toBeHidden();
  await expect(page.getByRole('button', { name: 'Edit trip' })).toBeVisible();
});

// The entries the page came back to waited for a press, so the second Back stepped over them and
// left the page (2026-12-26).
test('a kept page come back to with Back closes one dialog a Back, with no press between', async ({
  page,
}) => {
  await openStory(page, 'components-dialog--kept-page');
  const home = await page.evaluate(() => history.length);
  await page.getByRole('button', { name: 'Edit trip' }).click();
  await settle(page);
  await page.getByRole('button', { name: 'Add a stop' }).click();
  await settle(page);
  const stop = page.getByTestId('stop');
  const trip = page.getByTestId('trip');
  await stop.getByRole('button', { name: 'See the map' }).click();
  await expect(page.getByRole('button', { name: 'Back to the trip' })).toBeVisible();
  // As the browser's own button: no user activation comes with it.
  await page.goBack();
  await expect(stop).toBeVisible();
  await settle(page);
  await page.goBack();
  await expect(stop).toBeHidden();
  await expect(trip).toBeVisible();
  await settle(page);
  await page.goBack();
  await expect(trip).toBeHidden();
  await expect(page.getByRole('button', { name: 'Edit trip' })).toBeVisible();
  // No entry was added on the way: the two dialogs' and the map's.
  expect(await page.evaluate(() => history.length)).toBe(home + 3);
});
