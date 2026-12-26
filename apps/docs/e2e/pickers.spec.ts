import { expect, test, type Locator, type Page } from '@playwright/test';
import { layoutSafetySuite, OVERRIDES } from './layout-safety';
import { expectKeyboardFocusRing, expectStateLayer, panelLayout } from './overlay-safety';
import { recordTransitions } from './motion';
import { MODES, THEMES } from './shots';
import { openStoryOutOfSight } from './out-of-sight';
import { openStory } from './story';

const rect = (locator: Locator) =>
  locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return {
      x: Math.round(r.x),
      y: Math.round(r.y),
      width: Math.round(r.width),
      height: Math.round(r.height),
    };
  });

/** A colour role resolved where `locator` is (inside its theme scope), as `rgb()`. */
const roleColor = (locator: Locator, role: string) =>
  locator.evaluate((el, name) => {
    const probe = document.createElement('span');
    probe.style.color = `var(--md-sys-color-${name})`;
    el.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, role);

const settle = (page: Page) =>
  page.evaluate(() =>
    Promise.allSettled(document.getAnimations().map((a) => a.finished)).then(() => undefined),
  );

test.describe('Pickers visual regression', () => {
  for (const theme of THEMES) {
    for (const mode of MODES) {
      test(`date · ${theme} · ${mode}`, async ({ page }) => {
        await openStory(page, 'components-pickers--date', { theme, mode });
        await expect(page.getByTestId('picker')).toHaveScreenshot(`date-${theme}-${mode}.png`);
      });
    }
  }

  for (const story of [
    'date-input',
    'date-range',
    'time-12',
    'time-24',
    'time-horizontal',
    'time-input',
  ] as const) {
    test(story, async ({ page }) => {
      await openStory(page, `components-pickers--${story}`);
      await expect(page.getByTestId('picker')).toHaveScreenshot(`${story}.png`);
    });
  }

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`date range · ${dir}`, async ({ page }) => {
      await openStory(page, 'components-pickers--date-range', { dir });
      await expect(page.getByTestId('picker')).toHaveScreenshot(`date-range-${dir}.png`);
    });
  }

  test('a range calendar laid out of sight opens on the range once it shows', async ({ page }) => {
    const months = () =>
      page
        .getByTestId('picker')
        .getByRole('grid')
        .evaluateAll((grids) =>
          grids
            .filter((grid) => {
              const box = grid.getBoundingClientRect();
              let scroller = grid.parentElement;
              while (scroller && !/auto|scroll/.test(getComputedStyle(scroller).overflowY)) {
                scroller = scroller.parentElement;
              }
              if (!scroller) return false;
              const list = scroller.getBoundingClientRect();
              return box.bottom > list.top && box.top < list.bottom;
            })
            .map((grid) => grid.getAttribute('aria-label')),
        );
    await openStory(page, 'components-pickers--date-range');
    const shown = await months();
    await openStoryOutOfSight(page, 'components-pickers--date-range', '[data-testid="picker"] > *');
    await expect.poll(months).toEqual(shown);
  });

  test('docked', async ({ page }) => {
    await openStory(page, 'components-pickers--docked');
    await page.getByRole('button', { name: 'Open calendar' }).click();
    const calendar = page.getByRole('dialog', { name: 'Choose a date' });
    await expect(calendar).toBeVisible();
    await settle(page);
    await page.mouse.move(0, 0);
    await expect(page).toHaveScreenshot('docked.png', {
      clip: { x: 0, y: 0, width: 420, height: 560 },
    });
  });

  test('date range full screen', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 800 });
    await openStory(page, 'components-pickers--date-range-full-screen');
    await expect(page.getByRole('dialog')).toBeVisible();
    await settle(page);
    await expect(page).toHaveScreenshot('date-range-full-screen.png');
  });

  test('time dialog', async ({ page }) => {
    await openStory(page, 'components-pickers--time-dialog');
    await expect(page.getByRole('dialog')).toBeVisible();
    await settle(page);
    await expect(page.getByRole('dialog')).toHaveScreenshot('time-dialog.png');
  });
});

test.describe('Date picker', () => {
  test('follows Compose geometry with 48px day targets', async ({ page }) => {
    await openStory(page, 'components-pickers--date');
    const picker = page.getByTestId('picker');
    expect(await rect(picker)).toMatchObject({ width: 360, height: 512 });
    const day = page.getByRole('button', { name: /March 14, 2030/ });
    const box = await rect(day);
    expect(box).toMatchObject({ width: 40, height: 40 });
    const next = page.getByRole('button', { name: /March 15, 2030/ });
    expect((await rect(next)).x - box.x).toBe(48);
    // The 4px around the circle still hit the day: the target fills the 48px cell.
    const hit = await page.evaluate(
      ([x, y]) => document.elementFromPoint(x!, y!)?.textContent,
      [box.x - 3, box.y - 3],
    );
    expect(hit).toBe('14');
  });

  test('keyboard moves through the days and selects', async ({ page }) => {
    await openStory(page, 'components-pickers--date');
    await page.getByRole('button', { name: /March 14, 2030/ }).focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('value')).toHaveText('Value 2030-03-22');
  });

  test('the dialog confirms the picked date, and Enter closes and saves', async ({ page }) => {
    await openStory(page, 'components-pickers--date-dialog');
    await page.getByRole('button', { name: 'Pick a date' }).click();
    const dialog = page.getByRole('dialog', { name: 'Select date' });
    await dialog.getByRole('button', { name: /March 20, 2030/ }).click();
    await dialog.getByRole('button', { name: 'OK' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('value')).toHaveText('Value 2030-03-20');
    await page.getByRole('button', { name: 'Pick a date' }).click();
    await dialog.getByRole('button', { name: /March 20, 2030/ }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(dialog.getByRole('button', { name: /March 21, 2030/ })).toBeFocused();
    // The key stays down, as a person's does, until the dialog has closed and saved: the
    // day used to be picked on key up, after the save, so the 20th was saved again. (A
    // key pressed and let go within 2ms, as `press` does, hid it.)
    await page.keyboard.down('Enter');
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('value')).toHaveText('Value 2030-03-21');
    await page.keyboard.up('Enter');
    // Letting go, with focus back on the button that opens the dialog, opens nothing.
    await expect(page.getByRole('button', { name: 'Pick a date' })).toBeFocused();
    await expect(dialog).toBeHidden();
  });

  // The press on OK is what leaves the field: the app hears of the refusal before its click.
  test('the app’s own OK waits for a typed date the picker refuses', async ({ page }) => {
    await openStory(page, 'components-pickers--date-dialog');
    await page.getByRole('button', { name: 'Pick a date' }).click();
    const dialog = page.getByRole('dialog', { name: 'Select date' });
    await dialog.getByRole('button', { name: 'Switch to text input mode' }).click();
    const field = dialog.getByRole('textbox', { name: 'Date' });
    await field.fill('02/30/2031');
    await dialog.getByRole('button', { name: 'OK' }).click();
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    // Longer than the dialog takes to close.
    await page.waitForTimeout(600);
    await expect(field).toHaveValue('02/30/2031');
    // Cancelled with its dialog, it never holds the next one.
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toHaveCount(0);
    await page.getByRole('button', { name: 'Pick a date' }).click();
    await dialog.getByRole('button', { name: 'OK' }).click();
    await expect(dialog).toHaveCount(0);
  });

  test('the dialog fills a compact window', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 780 });
    await openStory(page, 'components-pickers--date-dialog');
    await page.getByRole('button', { name: 'Pick a date' }).click();
    const dialog = page.getByRole('dialog', { name: 'Select date' });
    await settle(page);
    expect(await rect(dialog)).toMatchObject({ x: 0, y: 0, width: 390, height: 780 });
    // M3: the date picker's `surface-container-high` container and the full-screen dialog's
    // 56px top row, with an `on-surface` close icon.
    expect(await dialog.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
      await roleColor(dialog, 'surface-container-high'),
    );
    const close = dialog.getByRole('button', { name: 'Close' });
    expect((await rect(close.locator('xpath=..'))).height).toBe(56);
    expect(await close.evaluate((el) => getComputedStyle(el).color)).toBe(
      await roleColor(dialog, 'on-surface'),
    );
    await dialog.getByRole('button', { name: /March 20, 2030/ }).click();
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('value')).toHaveText('Value 2030-03-20');
  });

  test('the typed date reformats on Enter', async ({ page }) => {
    await openStory(page, 'components-pickers--date-input');
    const field = page.getByRole('textbox', { name: 'Date' });
    await field.fill('4.2.2030');
    await field.press('Enter');
    await expect(field).toHaveValue('04/02/2030');
    await expect(page.getByTestId('value')).toHaveText('Value 2030-04-02');
  });

  // The range band follows a nested theme scope (it used `--color-*`, which resolves once at
  // the root, so a dark scope kept the root's light band).
  test('the range band follows a dark theme scope', async ({ page }) => {
    await openStory(page, 'components-pickers--date-range');
    const picker = page.getByTestId('picker');
    await picker.evaluate((el) => {
      const root = document.querySelector('[data-mode]') ?? document.documentElement;
      for (const name of root.getAttributeNames().filter((n) => n.startsWith('data-'))) {
        el.setAttribute(name, root.getAttribute(name)!);
      }
      el.setAttribute('data-mode', 'dark');
    });
    const band = picker.locator('[data-range="middle"]').first();
    const image = await band.evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(image).toContain(await roleColor(band, 'secondary-container'));
    expect(await roleColor(band, 'secondary-container')).not.toBe(
      await roleColor(page.locator('body'), 'secondary-container'),
    );
  });

  test('the range picker scrolls through the months', async ({ page }) => {
    await openStory(page, 'components-pickers--date-range');
    const picker = page.getByTestId('picker');
    expect(await rect(picker)).toMatchObject({ width: 360, height: 520 });
    const april = page.getByRole('button', { name: /April 2, 2030/ });
    await page.getByRole('button', { name: /March 20, 2030/ }).hover();
    await page.mouse.wheel(0, 400);
    await expect(april).toBeInViewport();
    await april.click();
    await page.getByRole('button', { name: /April 5, 2030/ }).click();
    await expect(page.getByText('Apr 2 – Apr 5')).toBeVisible();
  });

  test('the range picker comes back from the text input mode on the month typed', async ({
    page,
  }) => {
    await openStory(page, 'components-pickers--date-range');
    await page.getByRole('button', { name: 'Switch to text input mode' }).click();
    await page.getByRole('textbox', { name: 'Start date' }).fill('10/09/2031');
    await page.getByRole('button', { name: 'Switch to calendar input mode' }).click();
    const picker = page.getByTestId('picker');
    await expect(picker.getByText('October 2031')).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: /October 9, 2031/ })).toBeInViewport();
  });

  // Every month between the focused day's and the ones in view was drawn.
  test('the range picker keeps a day’s focus as the months scroll far from it', async ({
    page,
  }) => {
    await openStory(page, 'components-pickers--date-range');
    const months = page.getByTestId('picker').getByRole('grid');
    const focused = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
    await page.getByRole('button', { name: /March 20, 2030/ }).focus();
    const list = months.first().locator('xpath=../..');
    const height = await list.evaluate((element) => element.scrollHeight);
    for (const years of [4, -8]) {
      await list.evaluate((element, by) => element.scrollBy(0, by), 336 * 12 * years);
      await expect(
        page.getByText(years > 0 ? 'March 2034' : 'March 2026').first(),
      ).toBeInViewport();
      expect(await months.count()).toBeLessThanOrEqual(6);
      expect(await focused()).toContain('March 20, 2030');
      expect(await list.evaluate((element) => element.scrollHeight)).toBe(height);
    }
    // An arrow key goes on from that day and brings it back into view.
    await page.keyboard.press('ArrowRight');
    expect(await focused()).toContain('March 21, 2030');
    await expect(page.getByRole('button', { name: /March 21, 2030/ })).toBeInViewport();
    // A year on, where nothing was drawn yet.
    await page.keyboard.press('Shift+PageDown');
    await expect.poll(focused).toContain('March 21, 2031');
    await expect(page.getByRole('button', { name: /March 21, 2031/ })).toBeInViewport();
  });
});

// Today's outline and primary text used to win over a selected day's on-primary text, so a
// selected today read primary on primary (2026-11-07). The clock makes the story's selected
// day, March 14, 2030, today.
test.describe('A selected today', () => {
  const selectedTodayColors = async (page: Page, day: Locator) => {
    await settle(page);
    const colors = await day.evaluate((el) => {
      const style = getComputedStyle(el);
      return { text: style.color, fill: style.backgroundColor };
    });
    return { ...colors, onPrimary: await roleColor(day, 'on-primary') };
  };

  for (const [name, story, open] of [
    ['modal', 'components-pickers--date', false],
    ['docked', 'components-pickers--docked', true],
  ] as const) {
    test(`keeps the selected day's on-primary text: ${name}`, async ({ page }) => {
      await page.clock.setFixedTime(new Date(2030, 2, 14, 12));
      await openStory(page, story);
      if (open) await page.getByRole('button', { name: 'Open calendar' }).click();
      const day = page.getByRole('button', { name: /March 14, 2030/ });
      await expect(day).toHaveAttribute('data-today', 'true');
      await expect(day).toHaveAttribute('data-selected', 'true');
      const { text, fill, onPrimary } = await selectedTodayColors(page, day);
      expect(text).toBe(onPrimary);
      expect(text).not.toBe(fill);
    });
  }
});

test.describe('Date picker motion', () => {
  // Compose: the input rises from below and the calendar comes back down, fading in.
  test('switching to input and back animates the new view in', async ({ page }) => {
    await openStory(page, 'components-pickers--date');
    const input = await recordTransitions(page, '[data-enter="input"] > *');
    await page.getByRole('button', { name: 'Switch to text input mode' }).click();
    await expect(page.getByText('Enter date')).toBeVisible();
    await expect.poll(input).toEqual(expect.arrayContaining(['translate', 'opacity']));
    await settle(page);
    const calendar = await recordTransitions(page, '[data-enter="calendar"] > *');
    await page.getByRole('button', { name: 'Switch to calendar input mode' }).click();
    await expect.poll(calendar).toEqual(expect.arrayContaining(['translate', 'opacity']));
  });

  // Compose's `SizeTransform`: the picker's height moves between the views on the default
  // spatial spring instead of jumping (2026-10-17); reduced motion jumps.
  test('the height follows the view on a spring', async ({ page }) => {
    await openStory(page, 'components-pickers--date');
    const picker = page.locator('[data-tokens~="md-comp-date-picker-modal"][data-mode]').first();
    const sampleHeights = () =>
      picker.evaluate(
        (el) =>
          new Promise<number[]>((resolve) => {
            const heights: number[] = [];
            const start = performance.now();
            const frame = () => {
              heights.push(Math.round(el.getBoundingClientRect().height));
              if (performance.now() - start < 700) requestAnimationFrame(frame);
              else resolve(heights);
            };
            requestAnimationFrame(frame);
          }),
      );
    const calendarHeight = (await rect(picker)).height;
    const sampling = sampleHeights();
    await page.getByRole('button', { name: 'Switch to text input mode' }).click();
    const heights = await sampling;
    const inputHeight = heights.at(-1)!;
    expect(inputHeight).toBeLessThan(calendarHeight - 100);
    // Several heights in between, not one jump.
    const between = heights.filter((h) => h < calendarHeight - 4 && h > inputHeight + 4);
    expect(new Set(between).size).toBeGreaterThan(3);
    // Its inline height goes once the spring ends (a slow runner may still be moving at 700ms).
    await expect.poll(() => picker.evaluate((el) => el.style.height)).toBe('');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    const reduced = sampleHeights();
    await page.getByRole('button', { name: 'Switch to calendar input mode' }).click();
    const jumped = await reduced;
    expect(jumped.filter((h) => h > inputHeight + 4 && h < calendarHeight - 4)).toEqual([]);
  });

  // Compose: the year list expands down (`expandVertically`) as it fades in from 60%.
  test('the year list expands as it fades in', async ({ page }) => {
    await openStory(page, 'components-pickers--date');
    const expanding = await recordTransitions(page, '[role="radiogroup"]');
    await page.getByRole('button', { name: /Switch to selecting a year/ }).click();
    const list = page.getByRole('radiogroup', { name: 'Year' });
    await expect(list).toBeVisible();
    await expect.poll(expanding).toEqual(expect.arrayContaining(['clip-path', 'opacity']));
    await settle(page);
    expect(await list.evaluate((el) => getComputedStyle(el).clipPath)).toBe('inset(0px)');
  });

  test('the full-screen range header drops to its content under the top row', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 800 });
    await openStory(page, 'components-pickers--date-range-full-screen');
    const dialog = page.getByRole('dialog');
    await settle(page);
    const header = dialog.getByText('Select dates').locator('..');
    // The 128px minimum less the 60px top-row offset (Compose): 68px, so the header is
    // as tall as its title and headline row.
    expect(await header.evaluate((el) => getComputedStyle(el).minHeight)).toBe('68px');
    expect((await rect(header)).height).toBeLessThan(128);
  });
});

test.describe('Docked date picker', () => {
  // M3 menus: while its list is open, the button keeps a pressed state layer.
  test('the month menu button shows a pressed layer while its list is open', async ({ page }) => {
    await openStory(page, 'components-pickers--docked');
    await page.getByRole('button', { name: 'Open calendar' }).click();
    const calendar = page.getByRole('dialog', { name: 'Choose a date' });
    const month = calendar.getByRole('button', { name: /Choose a month/ });
    const opacity = () =>
      month.evaluate((el) => getComputedStyle(el).getPropertyValue('--m3-open-opacity'));
    await month.click();
    await expect(month).toHaveAttribute('data-menu-open', 'true');
    await expect.poll(async () => parseFloat(await opacity())).toBe(0.1);
  });

  // M3 recommends the full-screen modal picker on compact windows; at 330px the docked
  // calendar's header was cut off and its day targets overlapped (2026-10-15).
  test('opens the full-screen modal picker on a phone, and Save keeps the day', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 330, height: 620 });
    await openStory(page, 'components-pickers--docked');
    await page.getByRole('button', { name: 'Open calendar' }).click();
    const dialog = page.getByRole('dialog', { name: 'Choose a date' });
    await expect(dialog).toBeVisible();
    await settle(page);
    expect(await rect(dialog)).toEqual({ x: 0, y: 0, width: 330, height: 620 });
    await dialog.getByRole('button', { name: /March 15, 2030/ }).click();
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('value')).toHaveText('Value 2030-03-15');
    await expect(page.getByRole('button', { name: 'Open calendar' })).toBeFocused();
  });

  test('a phone dialog opened while its code loads: Escape and a press outside close it, and it never opens after', async ({
    page,
  }) => {
    const chunk = /\/CompactDateDialog-[\w-]+\.js/;
    let release = () => {};
    const waiting = new Promise<void>((resolve) => (release = resolve));
    let asked = () => {};
    const requested = new Promise<void>((resolve) => (asked = resolve));
    await page.route(chunk, async (route) => {
      asked();
      await waiting;
      await route.continue();
    });
    await page.setViewportSize({ width: 330, height: 620 });
    await openStory(page, 'components-pickers--docked');
    const button = page.getByRole('button', { name: 'Open calendar' });
    await button.click();
    await requested;
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await button.click();
    await page.mouse.click(5, 600);
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    // The code coming in opens nothing.
    release();
    await page.waitForResponse(chunk);
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('opens below the field, 360px wide, and Enter saves', async ({ page }) => {
    await openStory(page, 'components-pickers--docked');
    const field = page.getByRole('textbox', { name: 'Date' });
    await page.getByRole('button', { name: 'Open calendar' }).click();
    const calendar = page.getByRole('dialog', { name: 'Choose a date' });
    await expect(page.getByRole('button', { name: /March 14, 2030/ })).toBeFocused();
    await settle(page);
    const panel = await rect(calendar);
    expect(panel.width).toBe(360);
    expect(panel.y).toBeGreaterThan((await rect(field)).y);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(calendar).toBeHidden();
    await expect(field).toHaveValue('03/15/2030');
    await expect(page.getByTestId('value')).toHaveText('Value 2030-03-15');
  });
});

test.describe('Time picker', () => {
  for (const mode of ['dial', 'input'] as const) {
    test(`the app’s own OK waits for an hour that isn’t one: ${mode}`, async ({ page }) => {
      await openStory(page, 'components-pickers--time-dialog');
      const dialog = page.getByRole('dialog', { name: 'Select time' });
      if (mode === 'input')
        await dialog.getByRole('button', { name: 'Toggle input picker' }).click();
      const hour = dialog.getByRole('textbox', { name: 'Hour' });
      await hour.fill('25');
      for (let presses = 0; presses < 2; presses += 1) {
        await dialog.getByRole('button', { name: 'OK' }).click();
        // Longer than the dialog takes to close.
        await page.waitForTimeout(600);
        await expect(hour).toHaveValue('25');
        await expect(hour).toHaveAttribute('aria-invalid', 'true');
      }
      // Moving on in the picker puts back the time there was, in sight.
      await dialog.getByRole('radio', { name: 'AM' }).click();
      await expect(hour).toHaveValue('07');
      await dialog.getByRole('button', { name: 'OK' }).click();
      await expect(dialog).toHaveCount(0);
    });
  }

  test('dragging the dial sets the hour then switches to minutes', async ({ page }) => {
    await openStory(page, 'components-pickers--time-12');
    const dial = page.getByRole('group', { name: 'Clock' });
    const box = await rect(dial);
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    // 3 o'clock: straight right of the centre on the outer ring.
    await page.mouse.move(cx + 101, cy);
    await page.mouse.down();
    await page.mouse.up();
    await expect(page.getByTestId('value')).toHaveText('Value 15:35:00');
    await expect(page.getByRole('textbox', { name: 'Minute' })).toHaveAttribute(
      'data-selected',
      'true',
    );
    // 6 o'clock on the minute face: 30 minutes.
    await page.mouse.click(cx, cy + 101);
    await expect(page.getByTestId('value')).toHaveText('Value 15:30:00');
  });

  interface HandleFrame {
    /** When it was sampled, against `performance.now()`. */
    time: number;
    x: number;
    y: number;
  }

  interface HandleSampling {
    frames: HandleFrame[];
    pressedAt: number;
    until: number;
    done: () => void;
  }

  /**
   * Starts sampling the handle's centre (in dial units) on every frame, before the press that
   * moves it, so a spring can't run unseen however slow the machine is. `stop(ms)` keeps
   * sampling for `ms` more and until the handle settles, then returns the frames and the time
   * of the last pointer press.
   */
  async function sampleHandle(page: Page) {
    await page.evaluate(() => {
      const handle = document.querySelector(
        'svg[role="group"] [data-slot="clock-dial-selector-handle"]',
      )!;
      const state: HandleSampling = { frames: [], pressedAt: -1, until: Infinity, done: () => {} };
      (window as unknown as { handleSampling: typeof state }).handleSampling = state;
      document.addEventListener(
        'pointerdown',
        () => {
          state.pressedAt = performance.now();
        },
        true,
      );
      const tick = () => {
        state.frames.push({
          time: performance.now(),
          x: Number(handle.getAttribute('cx')),
          y: Number(handle.getAttribute('cy')),
        });
        // Past `until`, it stops once the handle has settled: the same place on three frames.
        const last = state.frames.slice(-3);
        const settled =
          last.length === 3 &&
          last.every((frame) => frame.x === last[0]!.x && frame.y === last[0]!.y);
        if (performance.now() < state.until || !settled) requestAnimationFrame(tick);
        else state.done();
      };
      tick();
    });
    return {
      stop: (ms: number) =>
        page.evaluate(
          (duration) =>
            new Promise<{ frames: HandleFrame[]; pressedAt: number }>((resolve) => {
              const state = (window as unknown as { handleSampling: HandleSampling })
                .handleSampling;
              // The last frame is sampled at least `ms` after this call, once settled.
              state.until = performance.now() + duration;
              state.done = () => resolve({ frames: state.frames, pressedAt: state.pressedAt });
            }),
          ms,
        ),
    };
  }

  // M3 motion: "Spatial springs apply to … rotation"; Compose turns the selector the short way.
  test('the hand turns on a spring along the shortest arc', async ({ page }) => {
    await openStory(page, 'components-pickers--time-12');
    const dial = page.getByRole('group', { name: 'Clock' });
    const box = await rect(dial);
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    // From 2 to 11 o'clock: the short way passes 12 at the top, never the bottom half.
    await page.mouse.move(cx - 101 * Math.sin(Math.PI / 6), cy - 101 * Math.cos(Math.PI / 6));
    const sampling = await sampleHandle(page);
    await page.mouse.down();
    const { frames } = await sampling.stop(400);
    const crossfade = await recordTransitions(page, '*');
    await page.mouse.up();
    const end = frames.at(-1)!;
    expect(end.x).toBeCloseTo(128 - 101 * Math.sin(Math.PI / 6), 0);
    // It starts at 2 o'clock and moves through more than two positions on the way.
    expect(frames[0]!.x).toBeGreaterThan(128);
    expect(new Set(frames.map((f) => Math.round(f.x))).size).toBeGreaterThan(4);
    expect(Math.max(...frames.map((f) => f.y))).toBeLessThan(128);
    // Releasing on the hour face crossfades to the minute face.
    await expect(page.getByRole('textbox', { name: 'Minute' })).toHaveAttribute(
      'data-selected',
      'true',
    );
    await expect.poll(crossfade).toContain('opacity');
  });

  // Compose ends the tap's turn at the spring's 0.01 rad threshold, then holds 100ms; waiting
  // for the spring's full rest held the hour about 0.3s longer (2026-10-17).
  test('a tapped hour switches to minutes 100ms after the hand arrives', async ({ page }) => {
    await openStory(page, 'components-pickers--time-12');
    const box = await rect(page.getByRole('group', { name: 'Clock' }));
    const minute = page.getByRole('textbox', { name: 'Minute' });
    // 4 o'clock, 60° on from the story's 2.
    await page.mouse.move(box.x + 128 + 101 * Math.sin((2 * Math.PI) / 3), box.y + 128 + 101 * 0.5);
    await minute.evaluate((field) => {
      const record = window as unknown as { pressedAt?: number; switchedAt?: number };
      document.addEventListener('pointerdown', () => (record.pressedAt = performance.now()), {
        once: true,
      });
      new MutationObserver((_, observer) => {
        if (field.getAttribute('data-selected') !== 'true') return;
        record.switchedAt = performance.now();
        observer.disconnect();
      }).observe(field, { attributes: true });
    });
    await page.mouse.down();
    await page.mouse.up();
    await expect(minute).toHaveAttribute('data-selected', 'true');
    const elapsed = await page.evaluate(() => {
      const record = window as unknown as { pressedAt: number; switchedAt: number };
      return record.switchedAt - record.pressedAt;
    });
    // The expressive default spatial spring arrives in about 0.3s over 60°, then the 100ms
    // hold; its full rest came at about 0.6s.
    expect(elapsed).toBeGreaterThan(250);
    expect(elapsed).toBeLessThan(520);
  });

  test('reduced motion: the hand jumps', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openStory(page, 'components-pickers--time-12');
    const box = await rect(page.getByRole('group', { name: 'Clock' }));
    await page.mouse.move(
      box.x + 128 - 101 * Math.sin(Math.PI / 6),
      box.y + 128 - 101 * Math.cos(Math.PI / 6),
    );
    const sampling = await sampleHandle(page);
    await page.mouse.down();
    const { frames, pressedAt } = await sampling.stop(100);
    await page.mouse.up();
    // Every frame after the press already shows 11 o'clock.
    const afterPress = frames.filter((frame) => frame.time > pressedAt);
    expect(pressedAt).toBeGreaterThan(0);
    expect(afterPress.length).toBeGreaterThan(0);
    for (const frame of afterPress) {
      expect(frame.x).toBeCloseTo(128 - 101 * Math.sin(Math.PI / 6), 1);
    }
  });

  test('minute taps snap to five; the numbers under the handle are on-primary', async ({
    page,
  }) => {
    await openStory(page, 'components-pickers--time-12');
    await page.getByRole('textbox', { name: 'Minute' }).focus();
    const dial = page.getByRole('group', { name: 'Clock' });
    const box = await rect(dial);
    // 7 minutes: 42° clockwise from 12.
    const angle = (7 / 60) * 2 * Math.PI;
    await page.mouse.click(
      box.x + 128 + 101 * Math.sin(angle),
      box.y + 128 - 101 * Math.cos(angle),
    );
    await expect(page.getByTestId('value')).toHaveText('Value 14:05:00');
    // Typed minutes stay exact, and the handle half covers "05": its covered part is on-primary.
    const minute = page.getByRole('textbox', { name: 'Minute' });
    await minute.fill('07');
    await expect(page.getByTestId('value')).toHaveText('Value 14:07:00');
    await settle(page);
    const copy = dial.locator('g[clip-path] text', { hasText: '05' });
    expect(await copy.evaluate((el) => getComputedStyle(el).fill)).toBe(
      await roleColor(dial, 'on-primary'),
    );
    // The hand turns on a spring that overshoots and comes back, so it passes through 7
    // minutes before it rests there. Wait until it is still across two frames (it ends exactly
    // on the value), then read the handle and the numbers' clip together, in one frame.
    const rest = () =>
      dial.evaluate(async (svg) => {
        const read = () => {
          const at = (selector: string) => {
            const circle = svg.querySelector(selector)!;
            return [Number(circle.getAttribute('cx')), Number(circle.getAttribute('cy'))];
          };
          return {
            handle: at('[data-slot="clock-dial-selector-handle"]'),
            clip: at('clipPath circle'),
          };
        };
        const before = read();
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const after = read();
        return { ...after, still: before.handle.join() === after.handle.join() };
      });
    // The hand has turned to 7 minutes.
    const seven = 128 + 101 * Math.sin(angle);
    await expect.poll(async () => (await rest()).still).toBe(true);
    const { handle, clip } = await rest();
    expect(handle[0]).toBeCloseTo(seven, 3);
    expect(clip).toEqual(handle);
  });

  test('a press within 74px of the centre picks the inner 24-hour ring', async ({ page }) => {
    await openStory(page, 'components-pickers--time-24');
    const box = await rect(page.getByRole('group', { name: 'Clock' }));
    const hour = page.getByRole('textbox', { name: 'Hour' });
    await page.mouse.click(box.x + 128 + 78, box.y + 128);
    await expect(hour).toHaveValue('03');
    await hour.focus();
    await page.mouse.click(box.x + 128 + 70, box.y + 128);
    await expect(hour).toHaveValue('15');
  });

  test('selectors show hover and pressed state layers', async ({ page }) => {
    await openStory(page, 'components-pickers--time-12');
    const minute = page.getByRole('textbox', { name: 'Minute' });
    const layer = () =>
      minute.evaluate((el) => getComputedStyle(el).getPropertyValue('--m3-state-opacity'));
    const rest = await layer();
    await minute.hover();
    await expect(minute).toHaveAttribute('data-hovered', 'true');
    await expect.poll(layer).not.toBe(rest);
    await page.mouse.down();
    await expect(minute).toHaveAttribute('data-pressed', 'true');
    await expect.poll(layer).toBe('0.1');
    await page.mouse.up();
  });

  test('the time reads left to right in a right-to-left layout', async ({ page }) => {
    await openStory(page, 'components-pickers--time-12', { dir: 'rtl' });
    const x = (name: string) => rect(page.getByRole('textbox', { name })).then((r) => r.x);
    const am = await rect(page.getByRole('radio', { name: 'AM' }));
    expect(await x('Hour')).toBeLessThan(await x('Minute'));
    expect(await x('Minute')).toBeLessThan(am.x);
  });

  // The page's `dir` with an English locale: AM / PM follow the page, not only the locale.
  test('AM and PM follow a right-to-left page inside the left-to-right time', async ({ page }) => {
    await openStory(page, 'components-pickers--time-12', { dir: 'rtl' });
    await expect(page.getByRole('radiogroup', { name: 'AM or PM' })).toHaveAttribute('dir', 'rtl');
    await openStory(page, 'components-pickers--time-12');
    await expect(page.getByRole('radiogroup', { name: 'AM or PM' })).toHaveAttribute('dir', 'ltr');
  });

  test('the dial numbers are 48px buttons you can Tab to and press', async ({ page }) => {
    await openStory(page, 'components-pickers--time-12');
    const two = page.getByRole('button', { name: '2 hours of 12', exact: true });
    expect(await rect(two)).toMatchObject({ width: 48, height: 48 });
    await page.getByRole('radio', { name: 'PM' }).focus();
    await page.keyboard.press('Tab');
    await expect(two).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('value')).toHaveText('Value 15:35:00');
    await expect(page.getByRole('button', { name: '35 minutes of 60' })).toBeFocused();
  });

  test('selectors and dial follow Compose sizes', async ({ page }) => {
    await openStory(page, 'components-pickers--time-12');
    expect(await rect(page.getByRole('textbox', { name: 'Hour' }))).toMatchObject({
      width: 96,
      height: 80,
    });
    expect(await rect(page.getByRole('group', { name: 'Clock' }))).toMatchObject({
      width: 256,
      height: 256,
    });
    expect(await rect(page.getByRole('radiogroup', { name: 'AM or PM' }))).toMatchObject({
      width: 52,
      height: 80,
    });
  });

  test('24-hour input fields are 96px wide', async ({ page }) => {
    await openStory(page, 'components-pickers--time-input');
    const hour = page.getByTestId('picker-24').getByRole('textbox', { name: 'Hour' });
    expect(await rect(hour)).toMatchObject({ width: 96, height: 72 });
  });

  test('the horizontal layout puts the dial beside a 216 × 38px period selector', async ({
    page,
  }) => {
    await openStory(page, 'components-pickers--time-horizontal');
    const period = await rect(page.getByRole('radiogroup', { name: 'AM or PM' }));
    expect(period).toMatchObject({ width: 216, height: 38 });
    const dial = await rect(page.getByRole('group', { name: 'Clock' }));
    expect(dial.x - (period.x + period.width)).toBe(36);
  });

  test('the dialog never scrolls: horizontal on short windows, input with no room', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 500 });
    await openStory(page, 'components-pickers--time-dialog');
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('group', { name: 'Clock' })).toBeVisible();
    const noScroll = () => dialog.evaluate((el) => el.scrollHeight <= el.clientHeight);
    expect(await noScroll()).toBe(true);
    await page.setViewportSize({ width: 500, height: 420 });
    await expect(dialog.getByRole('group', { name: 'Clock' })).toBeHidden();
    await expect(dialog.getByRole('textbox', { name: 'Hour' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Toggle input picker' })).toBeHidden();
    expect(await noScroll()).toBe(true);
  });
});

test.describe('Pickers layout safety', () => {
  layoutSafetySuite('components-pickers--layout-override', {
    height: 512,
    width: 360,
    radius: '0px',
    interactive: false,
  });
});

test.describe('DateField layout safety', () => {
  for (const override of OVERRIDES) {
    for (const transformedAncestor of [false, true]) {
      for (const dir of ['ltr', 'rtl'] as const) {
        test(`${override}${transformedAncestor ? ' · transformed ancestor' : ''} · ${dir}`, async ({
          page,
        }) => {
          await openStory(
            page,
            'components-pickers--date-field-layout-override',
            { dir },
            { override, transformedAncestor },
          );
          const field = page.getByTestId('target');
          const container = field.locator('div').first();
          expect(await container.evaluate((el) => (el as HTMLElement).offsetHeight)).toBe(56);
          if (override !== 'fullWidth') {
            expect(await field.evaluate((el) => (el as HTMLElement).offsetWidth)).toBe(280);
          }
          // The calendar opens in the window, 360px wide, and a day saves.
          await page.getByRole('button', { name: 'Open calendar' }).click();
          const calendar = page.getByRole('dialog', { name: 'Choose a date' });
          await expect(page.getByRole('button', { name: /March 14, 2030/ })).toBeFocused();
          await settle(page);
          const panel = await rect(calendar);
          const viewport = page.viewportSize()!;
          expect(panel.width).toBe(360);
          expect(panel.x).toBeGreaterThanOrEqual(0);
          expect(panel.y).toBeGreaterThanOrEqual(0);
          expect(panel.x + panel.width).toBeLessThanOrEqual(viewport.width);
          expect(panel.y + panel.height).toBeLessThanOrEqual(viewport.height);
          // The next day: → in left to right, ← in right to left.
          await page.keyboard.press(dir === 'ltr' ? 'ArrowRight' : 'ArrowLeft');
          await page.keyboard.press('Enter');
          await expect(calendar).toBeHidden();
          await expect(page.getByTestId('value')).toHaveText('Value 2030-03-15');
        });
      }
    }
  }
});

test.describe('Picker dialogs in short windows (2026-10-13)', () => {
  /**
   * The dialog's content (the picker's scroll area) and actions row, measured after the
   * content is scrolled to its end: how far the picker reaches over the actions where it
   * isn't clipped, whether the content scrolls, and where the actions and panel sit.
   */
  const layout = (dialog: Locator) =>
    dialog.getByRole('button', { name: 'OK' }).evaluate((ok) => {
      const actions = ok.closest('[class*="justify-between"]')!;
      const content = actions.previousElementSibling as HTMLElement;
      const picker = content.firstElementChild!;
      const style = getComputedStyle(content);
      const scrollable = style.overflowY === 'auto' || style.overflowY === 'scroll';
      content.scrollTop = content.scrollHeight;
      const actionsBox = actions.getBoundingClientRect();
      const panel = actions.parentElement!.getBoundingClientRect();
      // What shows of the picker: clipped to the content when it scrolls.
      const shownBottom = scrollable
        ? Math.min(picker.getBoundingClientRect().bottom, content.getBoundingClientRect().bottom)
        : picker.getBoundingClientRect().bottom;
      // Scrolled to its end, the whole picker (its last row of days, or the range picker's
      // month list) sits above the actions.
      const pickerBottom = picker.getBoundingClientRect().bottom;
      return {
        scrolls: scrollable && content.scrollHeight > content.clientHeight,
        overlap: Math.max(0, Math.round(shownBottom - actionsBox.top)),
        pickerAboveActions: pickerBottom <= actionsBox.top + 0.5,
        actionsInPanel: actionsBox.bottom <= panel.bottom + 0.5,
        panelInWindow: panel.top >= 0 && panel.bottom <= window.innerHeight + 0.5,
      };
    });

  const cases = [
    { name: '720px window at a 32px root', width: 1280, height: 720, root: 32 },
    { name: '480px window at the default root', width: 1024, height: 480, root: 16 },
  ];
  const pickers = [
    { story: 'components-pickers--date-dialog', open: 'Pick a date', title: 'Select date' },
    { story: 'components-pickers--date-range-dialog', open: 'Pick dates', title: 'Select dates' },
  ];

  for (const { name, width, height, root } of cases) {
    for (const { story, open, title } of pickers) {
      test(`${title}: the calendar scrolls above the actions · ${name}`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await openStory(page, story);
        await page.addStyleTag({ content: `html { font-size: ${root}px; }` });
        await page.getByRole('button', { name: open }).click();
        const dialog = page.getByRole('dialog', { name: title });
        await expect(dialog).toBeVisible();
        await settle(page);
        expect(await layout(dialog)).toEqual({
          scrolls: true,
          overlap: 0,
          pickerAboveActions: true,
          actionsInPanel: true,
          panelInWindow: true,
        });
        await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeInViewport();
        await expect(dialog.getByRole('button', { name: 'OK' })).toBeInViewport();
        await dialog.getByRole('button', { name: 'OK' }).click();
        await expect(dialog).toBeHidden();
      });
    }
  }
});

test.describe('TimePicker layout safety', () => {
  layoutSafetySuite('components-pickers--time-layout-override', {
    // The 80px selectors, then the 256px dial 36px below; the selectors and the 52px
    // period selector 12px beside them set the width.
    height: 372,
    width: 280,
    radius: '0px',
    interactive: false,
    async check(page, target) {
      await target.getByRole('radio', { name: 'AM' }).click();
      await expect(page.getByTestId('count')).toHaveText('Value 02:35:00');
    },
  });
});

test.describe('PickerDialog layout safety', () => {
  /**
   * Opens the dialog from its button: it takes focus, sits in the window at 360px with
   * 28px corners, and Cancel closes it and returns focus to the button.
   */
  async function openAndCancel(page: Page, override: string) {
    const target = page.getByTestId('target');
    await target.click();
    const dialog = page.getByRole('dialog', { name: 'Select date' });
    await expect(dialog).toBeVisible();
    await expect
      .poll(() => dialog.evaluate((el) => el.contains(document.activeElement)))
      .toBe(true);
    await settle(page);
    const panel = await panelLayout(dialog);
    expect(panel).toMatchObject({ radius: '28px', inWindow: true, onTop: true });
    if (override !== 'fullWidth') expect(panel.width).toBe(360);
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(target).toBeFocused();
  }

  // The button that opens it keeps its size, corners, state layer and focus ring.
  layoutSafetySuite('components-pickers--dialog-layout-override', {
    height: 40,
    radius: '20px',
    interactive: false,
    directions: ['ltr'],
    async check(page, target) {
      await expectStateLayer(target);
      await expectKeyboardFocusRing(page, target);
      await openAndCancel(page, 'none');
    },
  });

  // A layout class on the dialog (`className`, on its outermost element).
  for (const override of OVERRIDES) {
    test(`panel · ${override}`, async ({ page }) => {
      await openStory(
        page,
        'components-pickers--dialog-layout-override',
        {},
        { override, part: 'panel' },
      );
      await openAndCancel(page, override);
    });
  }
});

/*
 * A date of birth (`autoComplete="bday"`): what a browser's autofill does, a value set outside
 * the page's typing and an `input` event with no `inputType` (Chrome's; Playwright can't open
 * the browser's own autofill), is read at once, through the typed checks.
 */
test.describe('DateField autocomplete', () => {
  const autofill = (input: Locator, text: string) =>
    input.evaluate((element: HTMLInputElement, value) => {
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      setValue.call(element, value);
      element.dispatchEvent(new Event('input', { bubbles: true }));
    }, text);

  test('an autofilled date of birth is read at once; one out of range is refused', async ({
    page,
  }) => {
    await openStory(page, 'components-pickers--date-of-birth');
    const input = page.getByRole('textbox', { name: 'Date of birth' });
    await expect(input).toHaveAttribute('autocomplete', 'bday');
    await autofill(input, '1990-05-17');
    await expect(page.getByTestId('value')).toHaveText('Value 1990-05-17');
    await expect(input).toHaveValue('05/17/1990');
    await expect(input).not.toBeFocused();
    await autofill(input, '2030-05-17');
    await expect(page.getByTestId('value')).toHaveText('Value none');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByText('Date out of range')).toBeVisible();
    // Typed, it waits for the person to leave the field, as before.
    await input.fill('');
    await input.pressSequentially('1991-06-18');
    await expect(page.getByTestId('value')).toHaveText('Value none');
    await input.press('Tab');
    await expect(page.getByTestId('value')).toHaveText('Value 1991-06-18');
    await expect(input).toHaveValue('06/18/1991');
  });
});

/*
 * The docked calendar's neighbouring months' days take the disabled look when they're past
 * `max`, before `min` or unavailable (`data-unavailable`), not the outside colour: React Aria
 * disables every neighbouring day, so `data-disabled` can't tell them apart.
 */
test.describe('DateField: a neighbouring month’s disabled days', () => {
  const FIELDS = ['Until', 'From', 'Weekday'];
  for (const mode of ['light', 'dark'] as const) {
    test(`look disabled at the max end, the min end and when unavailable · ${mode}`, async ({
      page,
    }) => {
      await openStory(page, 'components-pickers--docked-limits', { mode });
      /** The day's text colour and the one it should have, in the calendar's theme. */
      const colours = async (field: string, day: RegExp) => {
        await page
          .getByRole('button', { name: 'Open calendar' })
          .nth(FIELDS.indexOf(field))
          .click();
        const calendar = page.getByRole('dialog', { name: 'Choose a date' });
        await expect(calendar).toBeVisible();
        const cell = calendar.getByRole('button', { name: day });
        await expect(cell).toHaveAttribute('data-outside', 'true');
        await expect(cell).toHaveAttribute('data-unavailable', 'true');
        const result = await cell.evaluate((element) => {
          const probe = (color: string) => {
            const span = document.createElement('span');
            span.style.color = color;
            element.append(span);
            const value = getComputedStyle(span).color;
            span.remove();
            return value;
          };
          return {
            actual: getComputedStyle(element).color,
            disabled: probe('color-mix(in oklab, var(--md-sys-color-on-surface) 38%, transparent)'),
            outside: probe('var(--md-sys-color-on-surface-variant)'),
          };
        });
        await page.keyboard.press('Escape');
        await expect(calendar).toBeHidden();
        return result;
      };
      for (const [field, day] of [
        ['Until', /January 1, 2022/],
        ['From', /December 31, 2021/],
        ['Weekday', /April 6, 2030/],
      ] as const) {
        const { actual, disabled, outside } = await colours(field, day);
        expect(actual, `${field}: the disabled colour`).toBe(disabled);
        expect(actual, `${field}: not the outside colour`).not.toBe(outside);
      }
    });
  }
  test('an available neighbouring day keeps the outside colour', async ({ page }) => {
    await openStory(page, 'components-pickers--docked-limits');
    await page.getByRole('button', { name: 'Open calendar' }).nth(2).click();
    const cell = page.getByRole('button', { name: /April 1, 2030/ });
    await expect(cell).toHaveAttribute('data-outside', 'true');
    // Not pickable from this month (React Aria disables it), but not unavailable.
    await expect(cell).toHaveAttribute('aria-disabled', 'true');
    await expect(cell).not.toHaveAttribute('data-unavailable');
    expect(
      await cell.evaluate((element) => {
        const span = document.createElement('span');
        span.style.color = 'var(--md-sys-color-on-surface-variant)';
        element.append(span);
        const expected = getComputedStyle(span).color;
        span.remove();
        return getComputedStyle(element).color === expected;
      }),
    ).toBe(true);
  });
});

/*
 * A typed date in an order of its own (`dateOrder`): month first on a French page, its hint
 * and text in that order, its calendar still in French.
 */
test.describe('DateField dateOrder', () => {
  test('a French field typed month first, its calendar in French', async ({ page }) => {
    await openStory(page, 'components-pickers--date-order');
    const input = page.getByRole('textbox', { name: 'Date de naissance' });
    await expect(input).toHaveAttribute('placeholder', 'MM/DD/YYYY');
    await input.fill('3/14/2030');
    await input.press('Tab');
    await expect(page.getByTestId('value')).toHaveText('Value 2030-03-14');
    await expect(input).toHaveValue('03/14/2030');
    await page.getByRole('button', { name: 'Open calendar' }).click();
    const calendar = page.getByRole('dialog', { name: 'Choose a date' });
    await expect(calendar).toBeVisible();
    await expect(calendar.getByRole('grid')).toHaveAccessibleName(/mars 2030/iu);
    await expect(calendar.getByRole('columnheader').first()).toHaveAttribute('abbr', /lundi/iu);
    await expect(calendar.getByRole('button', { name: /14 mars 2030/iu })).toBeVisible();
  });
});

/*
 * Where a swipe changes the month (2026-12-19): in the full-screen calendar a phone's DateField
 * opens, anywhere below the header's divider; in the other forms, the month and weekday rows
 * and the six weeks, whatever the month. A swipe that starts on a day counts too (a day's press
 * handling stopped its pointer events), a tap still picks a day, and a vertical drag pages nothing.
 */
test.describe('Month swipes', () => {
  /** A finger moving sideways (or down) at `y`, as a phone's touch screen sends it. */
  async function swipe(page: Page, x: number, y: number, dx: number, dy = 0) {
    const client = await page.context().newCDPSession(page);
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let step = 1; step <= 6; step += 1) {
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: x + (dx * step) / 6, y: y + (dy * step) / 6 }],
      });
    }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  const month = (page: Page) =>
    page
      .getByRole('button', { name: /Switch to selecting a year/ })
      .getAttribute('aria-label')
      .then((label) => label?.split(',')[0]);

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    async function openFullScreen(page: Page, globals = {}) {
      await openStory(page, 'components-pickers--docked', globals);
      await page.getByRole('button', { name: 'Open calendar' }).tap();
      const dialog = page.getByRole('dialog', { name: 'Choose a date' });
      await expect(dialog).toBeVisible();
      await settle(page);
      return dialog;
    }

    test('a swipe anywhere below the header pages the month', async ({ page }) => {
      const dialog = await openFullScreen(page);
      const grid = (await dialog.getByRole('grid').boundingBox())!;
      const window = page.viewportSize()!;
      const places = [
        ['a day', grid.y + 120],
        ['the weekday row', grid.y + 20],
        ['the space below the weeks', grid.y + grid.height + 80],
        ['the bottom of the window', window.height - 16],
        ['the month row', grid.y - 28],
      ] as const;
      let shown = await month(page);
      for (const [where, y] of places) {
        await swipe(page, 320, y, -200);
        await expect.poll(() => month(page), where).not.toBe(shown);
        shown = await month(page);
      }
      // Back the other way.
      await swipe(page, 80, grid.y + 120, 200);
      await expect.poll(() => month(page)).not.toBe(shown);
    });

    test('a vertical drag pages nothing, and a tap still picks a day', async ({ page }) => {
      const dialog = await openFullScreen(page);
      const grid = (await dialog.getByRole('grid').boundingBox())!;
      const shown = await month(page);
      await swipe(page, 200, grid.y + 60, 30, 220);
      await page.waitForTimeout(400);
      expect(await month(page)).toBe(shown);
      await dialog.getByRole('button', { name: /March 20, 2030/ }).tap();
      await expect(dialog.getByRole('button', { name: /March 20, 2030/ })).toHaveAttribute(
        'data-selected',
        'true',
      );
    });

    test('right to left, a swipe to the right goes forward', async ({ page }) => {
      const dialog = await openFullScreen(page, { dir: 'rtl' });
      const grid = (await dialog.getByRole('grid').boundingBox())!;
      await swipe(page, 80, grid.y + grid.height + 80, 200);
      await expect.poll(() => month(page)).toBe('April 2030');
      await swipe(page, 320, grid.y + 120, -200);
      await expect.poll(() => month(page)).toBe('March 2030');
    });

    test('with reduced motion the swipe still pages, at once', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const dialog = await openFullScreen(page);
      const grid = (await dialog.getByRole('grid').boundingBox())!;
      await swipe(page, 320, grid.y + grid.height + 80, -200);
      await expect.poll(() => month(page)).toBe('April 2030');
    });

    test('a swipe along the month button pages and leaves the year list closed', async ({
      page,
    }) => {
      const dialog = await openFullScreen(page);
      const button = dialog.getByRole('button', { name: /Switch to selecting a year/ });
      const box = (await button.boundingBox())!;
      // Starts and ends on the button, which is wider than a swipe.
      expect(box.width).toBeGreaterThan(80);
      await swipe(page, box.x + box.width - 8, box.y + box.height / 2, -64);
      await expect.poll(() => month(page)).toBe('April 2030');
      // The press would come up to 80ms after the finger lifts, the button's tooltip, as for a
      // long press, 500ms after it went down.
      await page.waitForTimeout(800);
      await expect(dialog.getByRole('radiogroup')).toHaveCount(0);
      await expect(page.getByRole('tooltip')).toHaveCount(0);
      await button.tap();
      await expect(dialog.getByRole('radiogroup')).toBeVisible();
    });

    test('two fingers are left to zoom the page', async ({ page }) => {
      const dialog = await openFullScreen(page);
      const grid = dialog.getByRole('grid');
      const box = (await grid.boundingBox())!;
      const shown = await month(page);
      const client = await page.context().newCDPSession(page);
      const fingers = (apart: number) => [
        { x: 195 - apart, y: box.y + 120, id: 1 },
        { x: 195 + apart, y: box.y + 120, id: 2 },
      ];
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: fingers(20),
      });
      for (const apart of [50, 80, 110, 140]) {
        await client.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: fingers(apart),
        });
      }
      await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(400);
      expect(await month(page)).toBe(shown);
      // The areas that page a month let the browser zoom, one inside the other.
      const areas = await grid.evaluate((element) => {
        const found: string[] = [];
        for (let node = element.parentElement; node; node = node.parentElement) {
          const { touchAction } = getComputedStyle(node);
          if (touchAction !== 'auto') found.push(touchAction);
          if (node.getAttribute('role') === 'dialog') break;
        }
        return found;
      });
      expect(areas.length).toBeGreaterThan(0);
      for (const area of areas) expect(area).toMatch(/pinch-zoom|manipulation/);
    });

    test('Save stays on a typed date it refuses, and saves none for a cleared one', async ({
      page,
    }) => {
      const dialog = await openFullScreen(page);
      await dialog.getByRole('button', { name: 'Switch to text input mode' }).tap();
      const input = dialog.getByRole('textbox', { name: 'Date' });
      await input.fill('');
      await input.pressSequentially('13452030');
      await dialog.getByRole('button', { name: 'Save' }).tap();
      await expect(input).toBeFocused();
      await expect(input).toHaveAttribute('aria-invalid', 'true');
      await expect(dialog).toBeVisible();
      await expect(page.getByTestId('value')).toHaveText('Value 2030-03-14');
      await input.fill('');
      await dialog.getByRole('button', { name: 'Save' }).tap();
      await expect(dialog).toBeHidden();
      await expect(page.getByTestId('value')).toHaveText('Value none');
    });

    // The tap's press, which reads the text, and its click come in one task: the app has to hear of
    // a refused text, and render it, between the two.
    test('a tap on the page’s own Save never saves a date the field doesn’t show', async ({
      page,
    }) => {
      await openStory(page, 'components-pickers--date-input-save');
      const input = page.getByRole('textbox', { name: 'Date' });
      const save = page.getByRole('button', { name: 'Save' });
      const saved = page.getByTestId('value');
      for (const text of ['13452030', '']) {
        await input.fill('');
        await input.pressSequentially(text);
        await save.tap();
        await expect(input).toHaveAttribute('aria-invalid', 'true');
        await settle(page);
        await expect(saved).toHaveText('Saved nothing');
      }
      await input.pressSequentially('03202030');
      await save.tap();
      await expect(saved).toHaveText('Saved 2030-03-20');
    });

    test('Page Down still pages from the keyboard', async ({ page }) => {
      const dialog = await openFullScreen(page);
      await dialog.getByRole('button', { name: /March 14, 2030/ }).focus();
      await page.keyboard.press('PageDown');
      await expect.poll(() => month(page)).toBe('April 2030');
    });
  });

  test.describe('on a wide touch screen', () => {
    test.use({ viewport: { width: 1024, height: 900 }, hasTouch: true });

    test('the modal picker: the weekday row and six weeks, the same height every month', async ({
      page,
    }) => {
      await openStory(page, 'components-pickers--date');
      const grid = page.getByRole('grid');
      const before = (await grid.boundingBox())!;
      // Below the last week of a five-week month still swipes: the grid keeps six weeks.
      await swipe(page, before.x + before.width - 40, before.y + 20, -200);
      await expect.poll(() => month(page)).toBe('April 2030');
      const after = (await grid.boundingBox())!;
      expect(after.height).toBe(before.height);
      await swipe(page, after.x + after.width - 40, after.y + after.height - 10, -200);
      await expect.poll(() => month(page)).toBe('May 2030');
    });

    test('the docked calendar: the weekday row too', async ({ page }) => {
      await openStory(page, 'components-pickers--docked');
      await page.getByRole('button', { name: 'Open calendar' }).tap();
      const calendar = page.getByRole('dialog', { name: 'Choose a date' });
      await expect(calendar).toBeVisible();
      await settle(page);
      const grid = (await calendar.getByRole('grid').boundingBox())!;
      const heading = () =>
        calendar.getByRole('button', { name: /Choose a month/ }).getAttribute('aria-label');
      const shown = await heading();
      await swipe(page, grid.x + grid.width - 40, grid.y + 16, -200);
      await expect.poll(heading).not.toBe(shown);
      const next = await heading();
      await swipe(page, grid.x + grid.width - 40, grid.y + 120, -200);
      await expect.poll(heading).not.toBe(next);
    });
  });
});

/*
 * A typed date formatted as it's typed (2026-12-19): a phone's number keypad may have no "/",
 * so the separators come after the day and the month, and the rest of the format shows after
 * the digits ("27/" then "MM/YYYY"), hidden from screen readers. The story's field is `en-US`,
 * month first.
 */
test.describe('Typed dates formatted as typed', () => {
  const field = (page: Page) => page.getByRole('textbox', { name: 'Date of birth' });
  const rest = (page: Page) => page.locator('[data-slot="format-rest"]');

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test('digits alone from the keypad make the date', async ({ page }) => {
      await openStory(page, 'components-pickers--date-of-birth');
      const input = field(page);
      await expect(input).toHaveAttribute('inputmode', 'decimal');
      await input.tap();
      await expect(input).toBeFocused();
      // A phone keyboard's text comes as input events with no key presses.
      const steps: [string, string, string][] = [
        ['1', '1', 'M/DD/YYYY'],
        ['1', '11/', 'DD/YYYY'],
        ['2', '11/2', 'D/YYYY'],
        ['7', '11/27/', 'YYYY'],
        ['1', '11/27/1', 'YYY'],
        ['9', '11/27/19', 'YY'],
        ['9', '11/27/199', 'Y'],
      ];
      for (const [digit, value, shown] of steps) {
        await page.keyboard.insertText(digit);
        await expect(input).toHaveValue(value);
        await expect(rest(page)).toHaveText(shown);
      }
      await page.keyboard.insertText('1');
      await expect(input).toHaveValue('11/27/1991');
      await expect(rest(page)).toHaveCount(0);
      await page.keyboard.insertText('5');
      await expect(input).toHaveValue('11/27/1991');
      await page.getByTestId('value').tap();
      await expect(page.getByTestId('value')).toHaveText('Value 1991-11-27');
    });

    test('the keypad’s dot or comma ends a part', async ({ page }) => {
      await openStory(page, 'components-pickers--date-of-birth');
      await field(page).tap();
      for (const text of ['3', ',', '4', '.', '1991']) await page.keyboard.insertText(text);
      await expect(field(page)).toHaveValue('3/4/1991');
      await page.keyboard.press('Enter');
      await expect(page.getByTestId('value')).toHaveText('Value 1991-03-04');
      await expect(field(page)).toHaveValue('03/04/1991');
    });
  });

  test('the keyboard: Backspace goes back over a separator, and a middle part is corrected in place', async ({
    page,
  }) => {
    await openStory(page, 'components-pickers--date-of-birth');
    const input = field(page);
    await input.click();
    await input.pressSequentially('11');
    await expect(input).toHaveValue('11/');
    await input.press('Backspace');
    await expect(input).toHaveValue('1');
    await input.pressSequentially('1271991');
    await expect(input).toHaveValue('11/27/1991');
    // The caret after the day: correct it to 26 and type on.
    for (let press = 0; press < 5; press += 1) await input.press('ArrowLeft');
    await input.press('Backspace');
    await expect(input).toHaveValue('11/2/1991');
    await input.press('6');
    await expect(input).toHaveValue('11/26/1991');
    expect(await input.evaluate((element: HTMLInputElement) => element.selectionStart)).toBe(6);
    await input.press('Tab');
    await expect(page.getByTestId('value')).toHaveText('Value 1991-11-26');
  });

  test('the rest of the format lies just after the digits, in the placeholder’s colour', async ({
    page,
  }) => {
    await openStory(page, 'components-pickers--date-of-birth');
    const input = field(page);
    await input.click();
    await input.pressSequentially('11');
    await expect(rest(page)).toHaveText('DD/YYYY');
    const overlay = page.locator('[data-slot="input-overlay"]');
    await expect(overlay).toHaveAttribute('aria-hidden', 'true');
    const colours = await page.evaluate(() => {
      const input = document.querySelector<HTMLInputElement>('input[autocomplete="bday"]')!;
      const part = document.querySelector('[data-slot="format-rest"]')!;
      return {
        rest: getComputedStyle(part).color,
        placeholder: getComputedStyle(input, '::placeholder').color,
      };
    });
    expect(colours.rest).toBe(colours.placeholder);
    // The typed copy ends where the input's text does: measured on the input's own text.
    const gap = await page.evaluate(() => {
      const input = document.querySelector<HTMLInputElement>('input[autocomplete="bday"]')!;
      const part = document.querySelector('[data-slot="format-rest"]')!;
      const canvas = document.createElement('canvas').getContext('2d')!;
      const style = getComputedStyle(input);
      canvas.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      canvas.letterSpacing = style.letterSpacing;
      const textEnd = input.getBoundingClientRect().left + canvas.measureText(input.value).width;
      return part.getBoundingClientRect().left - textEnd;
    });
    expect(Math.abs(gap)).toBeLessThan(0.5);
    // On the left the digits keep the field's whole width.
    await expect(input).toHaveCSS('padding-right', '0px');
    // A background an app's class gives the input in some state never covers the digits, and what
    // it draws around them or under them isn't drawn twice. A border keeps its width.
    await page.addStyleTag({
      content: `.app-input {
        background: linear-gradient(red, red) red; color: red; border-bottom: 2px solid red;
        box-shadow: 0 0 0 1px red; outline: 1px solid red; text-decoration: underline;
      }`,
    });
    await overlay.evaluate((element) => element.classList.add('app-input'));
    await expect(overlay).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(overlay).toHaveCSS('background-image', 'none');
    await expect(overlay).toHaveCSS('border-bottom-width', '2px');
    await expect(overlay).toHaveCSS('border-bottom-color', 'rgba(0, 0, 0, 0)');
    await expect(overlay).toHaveCSS('box-shadow', 'none');
    await expect(overlay).toHaveCSS('outline-style', 'none');
    await expect(overlay).toHaveCSS('text-decoration-line', 'none');
    expect(await overlay.evaluate((element) => getComputedStyle(element).color)).toBe(
      colours.placeholder,
    );
  });

  test('a date written in another order is read as written, or refused whole', async ({ page }) => {
    const value = page.getByTestId('value');
    await openStory(page, 'components-pickers--date-of-birth', {}, { locale: 'en-GB' });
    const input = field(page);
    await input.click();
    await input.pressSequentially('20101112');
    await expect(input).toHaveValue('2010-11-12');
    await input.press('Tab');
    await expect(value).toHaveText('Value 2010-11-12');
    await expect(input).toHaveValue('12/11/2010');
    // Over a date that starts with the same digits.
    await input.selectText();
    await page.keyboard.insertText('1211-02-03');
    await expect(input).toHaveValue('1211-02-03');
    await openStory(page, 'components-pickers--date-of-birth', {}, { locale: 'en-CA' });
    await input.click();
    await input.pressSequentially('27/11/1991');
    await input.press('Tab');
    await expect(input).toHaveValue('27-11-1991');
    await expect(page.getByText('Enter a date as YYYY-MM-DD')).toBeVisible();
    await expect(value).toHaveText('Value none');
  });

  // The browser puts an input's first text back; the date is the app's, and stays.
  test('a form’s reset leaves a controlled date as it is, and drops a refused text', async ({
    page,
  }) => {
    // The story in a form, there before React draws it.
    await page.addInitScript(() => {
      document.addEventListener('readystatechange', () => {
        const root = document.querySelector('#storybook-root');
        if (!root || root.closest('form')) return;
        const form = document.createElement('form');
        root.before(form);
        form.append(root);
      });
    });
    await openStory(page, 'components-pickers--date-of-birth');
    const input = field(page);
    const reset = () => input.evaluate((element: HTMLInputElement) => element.form!.reset());
    await input.click();
    await input.pressSequentially('11271991');
    await input.press('Tab');
    await reset();
    await expect(input).toHaveValue('11/27/1991');
    await expect(page.getByTestId('value')).toHaveText('Value 1991-11-27');
    await input.selectText();
    await input.pressSequentially('99');
    await input.press('Tab');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await reset();
    await expect(input).toHaveValue('');
    await expect(input).not.toHaveAttribute('aria-invalid', 'true');
  });

  // An Arabic locale writes a mark before each separator, which turned the date around.
  test('an Arabic date is written day first, left to right, once it is committed', async ({
    page,
  }) => {
    await openStory(page, 'components-pickers--date-of-birth', { dir: 'rtl' }, { locale: 'ar-EG' });
    const input = field(page);
    await input.click();
    await input.pressSequentially('27111991');
    await input.press('Tab');
    await expect(page.getByTestId('value')).toHaveText('Value 1991-11-27');
    await expect(input).toHaveValue('27/11/1991');
    await expect(input).toHaveCSS('direction', 'ltr');
    await expect(input).toHaveCSS('text-align', 'right');
    // An edit in place changes only its own part.
    await input.focus();
    await input.evaluate((element: HTMLInputElement) => element.setSelectionRange(5, 5));
    await input.press('Backspace');
    await input.press('Backspace');
    await expect(input).toHaveValue('27//1991');
    await input.pressSequentially('05');
    await expect(input).toHaveValue('27/05/1991');
    await input.press('Tab');
    await expect(page.getByTestId('value')).toHaveText('Value 1991-05-27');
  });

  test('right to left, the date reads left to right from the field’s start', async ({ page }) => {
    await openStory(page, 'components-pickers--date-of-birth', { dir: 'rtl' });
    const input = field(page);
    await input.click();
    await input.pressSequentially('11');
    await expect(input).toHaveValue('11/');
    const layout = await page.evaluate(() => {
      const input = document.querySelector<HTMLInputElement>('input[autocomplete="bday"]')!;
      const part = document.querySelector('[data-slot="format-rest"]')!;
      const copy = part.previousElementSibling!;
      const style = getComputedStyle(input);
      const box = input.getBoundingClientRect();
      return {
        direction: style.direction,
        align: style.textAlign,
        padding: Number.parseFloat(style.paddingRight),
        restWidth: part.getBoundingClientRect().width,
        restRight: part.getBoundingClientRect().right,
        copyRight: copy.getBoundingClientRect().right,
        restLeft: part.getBoundingClientRect().left,
        inputRight: box.right,
      };
    });
    // Written left to right ("11/", not "/11"), aligned to the right, the start in RTL.
    expect(layout.direction).toBe('ltr');
    expect(layout.align).toBe('right');
    // The rest at the field's start edge, the typed text just before it on its left.
    expect(Math.abs(layout.restRight - layout.inputRight)).toBeLessThan(1);
    expect(Math.abs(layout.copyRight - layout.restLeft)).toBeLessThan(1);
    // The input's own text ends where the copy does: the rest's width is kept free after it.
    expect(Math.abs(layout.padding - layout.restWidth)).toBeLessThan(1);
    await input.pressSequentially('271991');
    await input.press('Tab');
    await expect(page.getByTestId('value')).toHaveText('Value 1991-11-27');
    await expect(input).toHaveValue('11/27/1991');
  });

  test('with reduced motion it formats the same, nothing moving', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openStory(page, 'components-pickers--date-of-birth');
    const input = field(page);
    await input.click();
    await input.pressSequentially('1127');
    await expect(input).toHaveValue('11/27/');
    await expect(rest(page)).toHaveText('YYYY');
    const overlay = page.locator('[data-slot="input-overlay"]');
    await expect(overlay).toHaveCSS('transition-duration', '0s');
    await expect(overlay).toHaveCSS('opacity', '1');
  });
});
