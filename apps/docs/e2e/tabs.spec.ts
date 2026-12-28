import { expect, test, type Locator, type Page } from '@playwright/test';
import { layoutSafetySuite } from './layout-safety';
import { MODES, THEMES } from './shots';
import { openStory } from './story';

const box = async (locator: Locator) => {
  const b = (await locator.boundingBox())!;
  return { x: Math.round(b.x), width: Math.round(b.width), bottom: Math.round(b.y + b.height) };
};

const indicator = (page: Page, list: Locator) => list.locator('[aria-hidden="true"]').last();

test.describe('Tabs visual regression', () => {
  for (const theme of THEMES) {
    for (const mode of MODES) {
      test(`variants · ${theme} · ${mode}`, async ({ page }) => {
        await openStory(page, 'components-tabs--variants', { theme, mode });
        await expect(page.getByTestId('variants')).toHaveScreenshot(
          `variants-${theme}-${mode}.png`,
        );
      });
    }
  }

  test('follows the page as it turns from right to left while open', async ({ page }) => {
    await openStory(page, 'components-tabs--playground');
    const list = page.getByRole('tablist').first();
    const selected = list.locator('[aria-selected="true"]');
    const centre = async (locator: Locator) => {
      const { x, width } = await box(locator);
      return x + width / 2;
    };
    const before = await centre(selected);
    // As an app does on a change of language, on the element that holds its direction.
    await page.evaluate(() => {
      for (const element of [document.documentElement, ...document.querySelectorAll('[dir]')]) {
        element.setAttribute('dir', 'rtl');
      }
    });
    await expect.poll(() => centre(selected)).toBeGreaterThan(before);
    await expect
      .poll(async () => Math.abs((await centre(indicator(page, list))) - (await centre(selected))))
      .toBeLessThanOrEqual(1);
    await selected.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(list.getByRole('tab').nth(1)).toBeFocused();
  });

  test('variants · rtl', async ({ page }) => {
    await openStory(page, 'components-tabs--variants', { dir: 'rtl' });
    await expect(page.getByTestId('variants')).toHaveScreenshot('variants-rtl.png');
  });

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`badges and alignment · ${dir}`, async ({ page }) => {
      await openStory(page, 'components-tabs--badges', { dir });
      await expect(page.getByTestId('badges')).toHaveScreenshot(`badges-${dir}.png`);
    });
  }
});

test.describe('Tabs behaviour', () => {
  for (const dir of ['ltr', 'rtl'] as const) {
    test(`the indicator follows the selection · ${dir}`, async ({ page }) => {
      await openStory(page, 'components-tabs--playground', { dir }, { iconPlacement: 'start' });
      const list = page.getByRole('tablist');
      const sent = page.getByRole('tab', { name: 'Sent' });
      await sent.click();
      await expect(sent).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByRole('tabpanel')).toHaveText('Messages you sent.');
      // Primary: as wide as the icon + label, centred under them, on the row's bottom edge.
      const label = await box(sent.locator('[data-tab-part]').last());
      const icon = await box(sent.locator('[data-tab-part]').first());
      const content = {
        x: Math.min(icon.x, label.x),
        width: Math.max(icon.x + icon.width, label.x + label.width) - Math.min(icon.x, label.x),
      };
      const listBottom = (await box(list)).bottom;
      // Within 1px: the boxes are rounded from sub-pixel widths.
      await expect
        .poll(async () => {
          const bar = await box(indicator(page, list));
          return (
            Math.abs(bar.x - content.x) <= 1 &&
            Math.abs(bar.width - content.width) <= 1 &&
            bar.bottom === listBottom
          );
        })
        .toBe(true);

      // Arrow keys follow the laid-out direction and move focus; Enter selects (M3).
      await page.keyboard.press(dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight');
      const drafts = page.getByRole('tab', { name: 'Drafts' });
      await expect(drafts).toBeFocused();
      await expect(drafts).toHaveAttribute('aria-selected', 'false');
      await page.keyboard.press('Enter');
      await expect(drafts).toHaveAttribute('aria-selected', 'true');
    });
  }

  test('tabs are 48px, or 64px with the icon above the label (M3 token)', async ({ page }) => {
    await openStory(page, 'components-tabs--variants');
    const height = (name: string) =>
      page
        .getByRole('tablist', { name })
        .getByRole('tab')
        .first()
        .evaluate((el) => Math.round(el.getBoundingClientRect().height));
    expect(await height('primary text')).toBe(48);
    expect(await height('primary icons')).toBe(64);
    expect(await height('primary inline icons')).toBe(48);
    expect(await height('secondary icons')).toBe(64);
    // The icon, a 2px gap and the 20px label line are centred: 9px above and below.
    const layout = await page
      .getByRole('tablist', { name: 'primary icons' })
      .getByRole('tab')
      .first()
      .evaluate((tab) => {
        const box = tab.getBoundingClientRect();
        const icon = tab.querySelector('svg')!.getBoundingClientRect();
        return {
          iconTop: Math.round(icon.top - box.top),
          iconBottom: Math.round(icon.bottom - box.top),
        };
      });
    expect(layout).toEqual({ iconTop: 9, iconBottom: 33 });
  });

  test('indicators: primary 3px with rounded top corners, secondary 2px', async ({ page }) => {
    await openStory(page, 'components-tabs--variants');
    const bar = (name: string) =>
      indicator(page, page.getByRole('tablist', { name })).evaluate((el) => {
        const style = getComputedStyle(el);
        return {
          height: Math.round(el.getBoundingClientRect().height),
          top: style.borderTopLeftRadius,
          bottom: style.borderBottomLeftRadius,
        };
      });
    expect(await bar('primary text')).toEqual({ height: 3, top: '3px', bottom: '0px' });
    expect((await bar('secondary text')).height).toBe(2);
  });

  test('centred fixed tabs are as wide as the widest', async ({ page }) => {
    await openStory(page, 'components-tabs--badges');
    const list = page.getByRole('tablist', { name: 'Updates' });
    const widths = await list
      .getByRole('tab')
      .evaluateAll((tabs) => tabs.map((tab) => Math.round(tab.getBoundingClientRect().width)));
    expect(widths[0]).toBe(widths[1]);
    expect((await box(list)).width).toBeLessThan(560);
    await expect(page.getByRole('tab', { name: 'New' })).toHaveAccessibleDescription('999+');
  });

  test('a panel reached with Tab shows its ring, inside its box', async ({ page }) => {
    await openStory(page, 'components-tabs--playground');
    const panel = page.getByRole('tabpanel');
    await page.getByRole('tab').first().click();
    await expect(panel).toHaveCSS('outline-style', 'none');
    await page.keyboard.press('Tab');
    await expect(panel).toBeFocused();
    await expect(panel).toHaveCSS('outline-style', 'solid');
    await expect(panel).toHaveCSS('outline-width', '3px');
    await expect(panel).toHaveCSS('outline-offset', '-3px');
  });

  test('a swipe on a swipeable panel changes tab', async ({ page }) => {
    await openStory(page, 'components-tabs--playground', {}, { swipeable: true });
    const panel = page.getByRole('tabpanel');
    const swipe = (from: number, to: number) =>
      panel.evaluate(
        (el, [start, end]) => {
          const init = {
            pointerId: 7,
            pointerType: 'touch',
            isPrimary: true,
            bubbles: true,
            clientY: 10,
          };
          el.dispatchEvent(new PointerEvent('pointerdown', { ...init, clientX: start }));
          el.dispatchEvent(new PointerEvent('pointerup', { ...init, clientX: end }));
        },
        [from, to],
      );
    await swipe(300, 100);
    await expect(page.getByRole('tabpanel')).toHaveText('Messages you sent.');
    await swipe(100, 300);
    await expect(page.getByRole('tabpanel')).toHaveText('Everything in one place.');
  });

  /*
   * The browser's own touch handling decides what a swipe reaches (`touch-action`, the pointer
   * a swipe takes from the press under it, a scroller's pan), so these are real touches.
   */
  test.describe('swipes on a swipeable panel (touch)', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    type Point = { x: number; y: number };
    const touch = async (page: Page) => {
      const cdp = await page.context().newCDPSession(page);
      return (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: Point[]) =>
        cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    };
    /** A finger moving sideways by `dx` from `from`, or from the middle of an element. */
    const swipe = async (page: Page, from: Locator | Point, dx: number) => {
      let start = from as Point;
      if (!('x' in from)) {
        const b = (await from.boundingBox())!;
        start = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
      }
      const send = await touch(page);
      await send('touchStart', [start]);
      for (let step = 1; step <= 8; step += 1) {
        await send('touchMove', [{ x: start.x + (dx * step) / 8, y: start.y }]);
        await page.waitForTimeout(16);
      }
      await send('touchEnd', []);
      // Past the click a press on a touch screen waits for (80ms), and what it would start.
      await page.waitForTimeout(250);
    };
    const open = async (page: Page, name: string) => {
      await openStory(page, 'components-tabs--swipeable');
      const tab = page.getByRole('tab', { name });
      await tab.tap();
      await expect(tab).toHaveAttribute('aria-selected', 'true');
      return tab;
    };
    const selected = (page: Page) => page.getByRole('tab', { selected: true });
    const month = (page: Page) =>
      page.getByRole('button', { name: /Switch to selecting a year/ }).first();

    test('one from a link row changes the tab and opens nothing; a tap opens', async ({ page }) => {
      await open(page, 'Stays');
      const row = page.getByRole('link', { name: /Harbour House/ });
      // There is no tab before the first, and it was still a swipe.
      await swipe(page, row, 150);
      await expect(selected(page)).toHaveText('Stays');
      expect(new URL(page.url()).hash).toBe('');
      await swipe(page, row, -150);
      await expect(selected(page)).toHaveText('Dates');
      expect(new URL(page.url()).hash).toBe('');
      await page.getByRole('tab', { name: 'Stays' }).tap();
      await row.tap();
      await expect.poll(() => new URL(page.url()).hash).toBe('#harbour');
    });

    test('a calendar pages its month, in the panel and opened from it', async ({ page }) => {
      await open(page, 'Dates');
      await expect(month(page)).toHaveAccessibleName(/March 2030/);
      // A day, and the weekday row above the days.
      await swipe(page, page.getByRole('button', { name: /March 13, 2030/ }), -150);
      await expect(month(page)).toHaveAccessibleName(/April 2030/);
      await swipe(page, page.getByRole('columnheader').nth(3), -150);
      await expect(month(page)).toHaveAccessibleName(/May 2030/);
      await expect(selected(page)).toHaveText('Dates');
      await page.getByRole('button', { name: 'Open calendar' }).tap();
      const dialog = page.getByRole('dialog', { name: 'Choose a date' });
      // The space below the weeks, which pages the month of a phone's full-screen calendar.
      const weeks = (await dialog.getByRole('grid').boundingBox())!;
      await swipe(page, { x: 270, y: weeks.y + weeks.height + 80 }, -150);
      await expect(dialog.getByRole('button', { name: /April 13, 2030/ })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(selected(page)).toHaveText('Dates');
    });

    test('a slider, a carousel and a sheet opened from the panel keep theirs', async ({ page }) => {
      await open(page, 'Filters');
      const slider = page.getByRole('slider');
      const track = (await page.getByRole('group', { name: 'Price' }).boundingBox())!;
      await swipe(page, { x: track.x + track.width * 0.8, y: track.y + track.height / 2 }, -200);
      expect(Number(await slider.inputValue())).toBeLessThan(40);
      await expect(selected(page)).toHaveText('Filters');

      const photo = page.getByRole('group', { name: '1 of 5' });
      const before = (await photo.boundingBox())!.x;
      await swipe(page, photo, -120);
      await expect.poll(async () => (await photo.boundingBox())!.x).toBeLessThan(before - 40);
      await expect(selected(page)).toHaveText('Filters');

      await page.getByRole('button', { name: 'More filters' }).tap();
      const sheet = page.getByRole('dialog', { name: 'More filters' });
      const text = sheet.getByText('Breakfast, parking and pets.');
      await expect(text).toBeInViewport({ ratio: 1 });
      await swipe(page, text, 170);
      await expect(sheet).toBeHidden();
      await expect(selected(page)).toHaveText('Filters');

      await swipe(page, page.getByText('Swipe to see your notes.'), -150);
      await expect(selected(page)).toHaveText('Notes');
    });

    test('content whose pointerdown an app stops keeps its swipes', async ({ page }) => {
      await open(page, 'Stays');
      const text = page.getByText('Swipe to see the dates.');
      await text.evaluate((el) => el.addEventListener('pointerdown', (e) => e.stopPropagation()));
      await swipe(page, text, -150);
      await expect(selected(page)).toHaveText('Stays');
      // The row stops its own as it's pressed, and its swipe is the tabs'.
      await swipe(page, page.getByRole('link', { name: /Harbour House/ }), -150);
      await expect(selected(page)).toHaveText('Dates');
    });

    test('two fingers zoom the page and change no tab', async ({ page }) => {
      await open(page, 'Dates');
      await page.getByRole('tab', { name: 'Filters' }).tap();
      const b = (await page.getByText('Swipe to see your notes.').boundingBox())!;
      const y = b.y + b.height / 2;
      const send = await touch(page);
      const fingers = (apart: number) => [
        { x: 195 - apart, y },
        { x: 195 + apart, y },
      ];
      await send('touchStart', fingers(20).slice(0, 1));
      await send('touchStart', fingers(20));
      for (let apart = 30; apart <= 150; apart += 10) {
        await send('touchMove', fingers(apart));
        await page.waitForTimeout(16);
      }
      await send('touchEnd', []);
      await expect.poll(() => page.evaluate(() => visualViewport!.scale)).toBeGreaterThan(1.2);
      await expect(selected(page)).toHaveText('Filters');
    });
  });

  test('secondary indicators span the tab', async ({ page }) => {
    await openStory(page, 'components-tabs--playground', {}, { variant: 'secondary' });
    const list = page.getByRole('tablist');
    const drafts = page.getByRole('tab', { name: 'Drafts' });
    await drafts.click();
    const tab = await box(drafts);
    await expect
      .poll(async () => {
        const bar = await box(indicator(page, list));
        return Math.abs(bar.x - tab.x) <= 1 && Math.abs(bar.width - tab.width) <= 1;
      })
      .toBe(true);
  });

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`scrollable indicators sit under the selected label (${dir})`, async ({ page }) => {
      await openStory(page, 'components-tabs--scrollable', { dir });
      const list = page.getByRole('tablist');
      for (const name of ['Overview', 'Reviews', 'Accessories']) {
        const tab = page.getByRole('tab', { name });
        await tab.click();
        await expect
          .poll(async () => {
            const label = await box(tab.locator('[data-tab-part]').first());
            const bar = await box(indicator(page, list));
            return Math.abs(bar.x + bar.width / 2 - (label.x + label.width / 2));
          })
          .toBeLessThan(2);
      }
    });
  }

  test('scrollable rows centre the selected tab', async ({ page }) => {
    await openStory(page, 'components-tabs--scrollable');
    const scroller = page.getByRole('tablist').locator('..');
    expect(await scroller.evaluate((el) => el.scrollLeft)).toBe(0);
    await page.getByRole('tab', { name: 'Reviews' }).click();
    await page.getByRole('tab', { name: 'Accessories' }).click();
    await expect
      .poll(async () => {
        const tab = await box(page.getByRole('tab', { name: 'Accessories' }));
        const frame = await box(scroller);
        return Math.abs(tab.x + tab.width / 2 - (frame.x + frame.width / 2));
      })
      .toBeLessThan(2);
  });
});

test.describe('Tabs selection colour, page scroll and forced colours', () => {
  test('the first selection after mount fades the colours', async ({ page }) => {
    await openStory(page, 'components-tabs--playground');
    await page.waitForTimeout(300);
    const tab = page.getByRole('tab', { name: 'Drafts' });
    // Sample the newly selected tab's colour on every frame from the press.
    await tab.evaluate((el) => {
      const colours: string[] = [];
      (window as unknown as { __colours: string[] }).__colours = colours;
      const start = performance.now();
      const tick = () => {
        colours.push(getComputedStyle(el).color);
        if (performance.now() - start < 400) requestAnimationFrame(tick);
      };
      el.addEventListener('pointerdown', () => requestAnimationFrame(tick), { once: true });
    });
    await tab.click();
    await page.waitForTimeout(600);
    const colours = await page.evaluate(
      () => (window as unknown as { __colours: string[] }).__colours,
    );
    // A fade passes through colours between the two ends; a jump shows only the two.
    expect(new Set(colours).size, colours.join(' ')).toBeGreaterThan(3);
  });

  test('arrow keys in a scrollable row on screen never scroll the page', async ({ page }) => {
    await openStory(page, 'components-tabs--scrollable');
    const list = page.getByRole('tablist');
    await list.evaluate((el) => {
      document.body.style.padding = '1500px 0 2500px';
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 200);
    });
    const before = await page.evaluate(() => window.scrollY);
    expect(before).toBeGreaterThan(1000);
    await page.getByRole('tab').first().focus();
    const scroller = list.locator('..');
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('ArrowRight');
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
      expect(await page.evaluate(() => window.scrollY)).toBe(before);
    }
    // The row itself still reveals the focused tab.
    expect(await scroller.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    const focused = await box(page.locator('[role="tab"]:focus'));
    const frame = await box(scroller);
    expect(focused.x + focused.width).toBeLessThanOrEqual(frame.x + frame.width + 1);
  });

  test('an unselected primary tab hovers with an on-surface state layer', async ({ page }) => {
    await openStory(page, 'components-tabs--playground');
    const layer = (name: string) =>
      page.getByRole('tab', { name }).evaluate((el) => {
        const probe = document.createElement('div');
        probe.style.color = 'var(--m3-state-layer-color)';
        el.append(probe);
        const colour = getComputedStyle(probe).color;
        probe.remove();
        return colour;
      });
    const roles = await page.evaluate(() => {
      const probe = document.createElement('div');
      document.body.append(probe);
      probe.style.color = 'var(--md-sys-color-on-surface)';
      const onSurface = getComputedStyle(probe).color;
      probe.style.color = 'var(--md-sys-color-primary)';
      const primary = getComputedStyle(probe).color;
      probe.remove();
      return { onSurface, primary };
    });
    const selected = await page.getByRole('tab', { selected: true }).textContent();
    expect(await layer('Drafts')).toBe(roles.onSurface);
    expect(await layer(selected!.trim())).toBe(roles.primary);
  });

  test('forced colours keep the indicator, the divider and the selected label', async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openStory(page, 'components-tabs--playground');
    const list = page.getByRole('tablist');
    const styles = await list.evaluate((el) => {
      const probe = document.createElement('div');
      probe.style.color = 'Highlight';
      document.body.append(probe);
      const highlight = getComputedStyle(probe).color;
      probe.remove();
      const indicator = el.querySelector('[data-ready]')!;
      const selected = el.querySelector('[role="tab"][aria-selected="true"]')!;
      const other = el.querySelector('[role="tab"][aria-selected="false"]')!;
      return {
        highlight,
        indicator: getComputedStyle(indicator).backgroundColor,
        divider: getComputedStyle(el).borderBottomWidth,
        selected: getComputedStyle(selected).color,
        other: getComputedStyle(other).color,
      };
    });
    expect(styles.indicator).toBe(styles.highlight);
    expect(styles.divider).toBe('1px');
    expect(styles.selected).toBe(styles.highlight);
    expect(styles.other).not.toBe(styles.highlight);
  });
});

test.describe('Tabs first paint and resizing', () => {
  test('the indicator and selected colour appear in place, with no slide or fade', async ({
    page,
  }) => {
    // Sample from the very first frame: the indicator's box and the selected tab's colour.
    await page.addInitScript(() => {
      const samples: { x: number; width: number; color: string }[] = [];
      (window as unknown as { __tabs: typeof samples }).__tabs = samples;
      const tick = () => {
        const indicator = document.querySelector<HTMLElement>('[role="tablist"] > [data-ready]');
        const tab = document.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
        if (indicator && tab) {
          const { x, width } = indicator.getBoundingClientRect();
          samples.push({ x, width, color: getComputedStyle(tab).color });
        }
        if (samples.length < 40) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await openStory(page, 'components-tabs--playground');
    await page.waitForTimeout(800);
    const samples = await page.evaluate(
      () => (window as unknown as { __tabs: { x: number; width: number; color: string }[] }).__tabs,
    );
    expect(samples.length).toBeGreaterThan(5);
    // It never slides: each frame shows it where it was first placed (before the page's
    // styles finished loading, the row may still have had another width) or where it ends.
    const [first, last] = [samples[0]!, samples.at(-1)!];
    const at = (a: { x: number; width: number }, b: { x: number; width: number }) =>
      Math.abs(a.x - b.x) < 0.5 && Math.abs(a.width - b.width) < 0.5;
    for (const sample of samples) {
      expect(at(sample, first) || at(sample, last)).toBe(true);
      expect(sample.color).toBe(last.color);
    }
    // Later selections still slide.
    await page.getByRole('tab', { name: 'Drafts' }).click();
    const list = page.getByRole('tablist');
    expect(
      await indicator(page, list).evaluate((el) => getComputedStyle(el).transitionProperty),
    ).toBe('translate, width');
  });

  test("the indicator follows the selected tab's content when only that resizes", async ({
    page,
  }) => {
    await openStory(page, 'components-tabs--playground');
    const list = page.getByRole('tablist');
    const tab = page.getByRole('tab', { name: 'All' });
    const rowWidth = (await box(list)).width;
    // As when a web font loads after mount: the label widens, the row doesn't.
    await tab
      .locator('[data-tab-part]')
      .last()
      .evaluate((el) => {
        (el as HTMLElement).style.letterSpacing = '6px';
      });
    expect((await box(list)).width).toBe(rowWidth);
    await expect
      .poll(async () => {
        const parts = await tab.locator('[data-tab-part]').evaluateAll((els) => {
          const rects = els.map((el) => el.getBoundingClientRect());
          return Math.max(...rects.map((r) => r.right)) - Math.min(...rects.map((r) => r.left));
        });
        const bar = (await indicator(page, list).boundingBox())!;
        return Math.abs(bar.width - parts);
      })
      .toBeLessThan(1);
  });
});

test.describe('Tabs layout safety', () => {
  layoutSafetySuite('components-tabs--layout-override', {
    height: 48,
    width: 320,
    radius: '0px',
    interactive: false,
    async check(page, target) {
      const two = target.getByRole('tab', { name: 'Two' });
      expect(await two.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain(
        'linear-gradient',
      );
      await two.click();
      await expect(two).toHaveAttribute('aria-selected', 'true');
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('ArrowRight');
      await expect(two).toHaveAttribute('data-focus-visible', 'true');
      expect(await two.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid');
    },
  });
});
