import { expect, test, type Locator, type Page } from '@playwright/test';
import { openStory } from './story';

/*
 * The keyboard focus ring on a coloured item or container takes the colour of the content there
 * (2026-12-24): the page's `secondary` was as low as 1:1 on one. The contrast in every theme is
 * `packages/react/src/components/focus-ring.test.ts`'s; here the browser resolves the colour.
 */

/** Waits for menus to finish their motion. */
const settle = (page: Page) => page.waitForTimeout(500);

const ring = (element: Locator) =>
  element.evaluate((el) => {
    const { outlineColor, outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(el);
    return { color: outlineColor, style: outlineStyle, width: outlineWidth, offset: outlineOffset };
  });

/** A colour role, as the browser computes it where the element is. */
const role = (element: Locator, name: string) =>
  element.evaluate((el, value) => {
    const probe = document.createElement('div');
    probe.style.color = `var(--md-sys-color-${value})`;
    el.append(probe);
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  }, name);

/** Tabs until the element has focus. */
async function tabTo(page: Page, element: Locator) {
  for (let presses = 0; presses < 40; presses += 1) {
    await page.keyboard.press('Tab');
    if (await element.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error('Tab never reached the element');
}

for (const mode of ['light', 'dark'] as const) {
  test.describe(`Focus ring on colour · ${mode}, high contrast`, () => {
    test('a selected menu item, and any item of a vibrant menu', async ({ page }) => {
      const cases = [
        { variant: 'standard', selected: 'on-tertiary-container', other: 'secondary' },
        { variant: 'vibrant', selected: 'on-tertiary', other: 'on-tertiary-container' },
      ];
      for (const { variant, selected, other } of cases) {
        await openStory(
          page,
          'components-menu--single-selection',
          { mode, contrast: 'high' },
          { variant },
        );
        await tabTo(page, page.getByRole('button', { name: /Sort by/ }));
        await page.keyboard.press('Enter');
        const name = page.getByRole('menuitemradio', { name: 'Name' });
        await expect(name).toBeFocused();
        await settle(page);
        expect(await ring(name)).toEqual({
          color: await role(name, selected),
          style: 'solid',
          width: '3px',
          offset: '-3px',
        });
        await page.keyboard.press('ArrowDown');
        const date = page.getByRole('menuitemradio', { name: 'Date modified' });
        await expect(date).toBeFocused();
        await settle(page);
        expect((await ring(date)).color).toBe(await role(date, other));
      }
    });

    test("the Back button of a vibrant menu's submenu in place", async ({ page }) => {
      await openStory(
        page,
        'components-menu--player-settings',
        { mode, contrast: 'high' },
        { variant: 'vibrant' },
      );
      await page.getByRole('button', { name: 'Settings' }).press('Enter');
      const quality = page.getByRole('menuitem', { name: /^Quality/ });
      await expect(quality).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(page.locator('[role="menuitemradio"]:focus')).toHaveCount(1);
      // Tab closes a menu, so what reaches Back here is a screen reader's cursor.
      const back = page.getByRole('button', { name: 'Back' });
      await back.focus();
      await expect(back).toBeFocused();
      await settle(page);
      expect(await ring(back)).toEqual({
        color: await role(back, 'on-tertiary-container'),
        style: 'solid',
        width: '3px',
        offset: '2px',
      });
    });

    test('a vibrant menu in a sheet, in the standard colours', async ({ page }) => {
      await openStory(
        page,
        'components-menu--submenus',
        { mode, contrast: 'high' },
        { variant: 'vibrant', presentation: 'sheet' },
      );
      await page.getByRole('button', { name: 'File' }).press('Enter');
      const sheet = page.getByRole('dialog', { name: 'File' });
      await expect(sheet.getByRole('menuitem').first()).toBeFocused();
      const share = sheet.getByRole('menuitem', { name: 'Share' });
      await share.focus();
      await settle(page);
      const colour = (element: Locator) => element.evaluate((el) => getComputedStyle(el).color);
      expect(await colour(share)).toBe(await role(share, 'on-surface'));
      expect((await ring(share)).color).toBe(await role(share, 'secondary'));
      await page.keyboard.press('ArrowRight');
      await expect(sheet.getByRole('menuitem', { name: 'Email' })).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      const back = page.getByRole('button', { name: 'Back' });
      await expect(back).toBeFocused();
      expect(await colour(back)).toBe(await role(back, 'on-surface-variant'));
      expect((await ring(back)).color).toBe(await role(back, 'secondary'));
    });

    test('the controls on a vibrant toolbar', async ({ page }) => {
      await openStory(page, 'components-toolbar--docked', { mode, contrast: 'high' });
      for (const [name, colour] of [
        ['vibrant', 'on-primary-container'],
        ['centered', 'secondary'],
      ] as const) {
        const search = page
          .getByRole('toolbar', { name, exact: true })
          .getByRole('button', { name: 'Search' });
        await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
        await tabTo(page, search);
        await settle(page);
        expect(await ring(search)).toMatchObject({
          color: await role(search, colour),
          style: 'solid',
        });
      }
    });

    test('the days of a date range, drawn inside the day', async ({ page }) => {
      await openStory(page, 'components-pickers--date-range', { mode, contrast: 'high' });
      const start = page.getByRole('button', { name: /March 10, 2030/ });
      await tabTo(page, start);
      await settle(page);
      expect(await ring(start)).toMatchObject({
        color: await role(start, 'on-primary'),
        offset: '-3px',
      });
      await page.keyboard.press('ArrowRight');
      const middle = page.getByRole('button', { name: /March 11, 2030/ });
      await expect(middle).toBeFocused();
      await settle(page);
      expect(await ring(middle)).toMatchObject({
        color: await role(middle, 'on-secondary-container'),
        offset: '-3px',
      });
      // A day outside the range keeps the page's ring, around it.
      for (let presses = 0; presses < 3; presses += 1) await page.keyboard.press('ArrowRight');
      const after = page.getByRole('button', { name: /March 14, 2030/ });
      await expect(after).toBeFocused();
      await settle(page);
      expect(await ring(after)).toMatchObject({
        color: await role(after, 'secondary'),
        offset: '2px',
      });
    });
  });
}

/*
 * Forced colours: the browser repaints an outline, but not on a part that opts out to keep its
 * `Highlight` fill (a selected toggle, switch, day or hour), where the ring stayed the theme's, or
 * an app's token: 1.05:1 on the forced page (2026-12-26). `CanvasText` everywhere, and
 * `HighlightText` where it's drawn inside a `Highlight` fill.
 */
const FORCED_STORIES = [
  'components-button--toggle',
  'components-buttongroup--connected-single-selection',
  'components-chips--filters',
  'components-chips--types',
  'components-iconbutton--toggle',
  'components-menu--single-selection',
  'components-navigation--bar',
  'components-pickers--date',
  'components-pickers--date-range',
  'components-pickers--time-12',
  'components-pickers--time-24',
  'components-splitbutton--playground',
  'components-switch--states',
  'components-tabs--swipeable',
];

/** Every focusable's ring against what it lies on: the ratios under 3:1, and how many it read. */
async function faintRings(page: Page) {
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });
  return page.evaluate(async () => {
    const parse = (color: string) => (color.match(/[\d.]+/g) ?? []).map(Number);
    const luminance = (color: string) => {
      const [r, g, b] = parse(color).map((channel) => {
        const part = channel / 255;
        return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const contrast = (a: string, b: string) => {
      const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
      return (high! + 0.05) / (low! + 0.05);
    };
    const ground = (from: Element | null) => {
      for (let el = from; el; el = el.parentElement) {
        const { backgroundColor } = getComputedStyle(el);
        if (parse(backgroundColor)[3] !== 0) return backgroundColor;
      }
      const probe = document.createElement('i');
      probe.style.cssText = 'forced-color-adjust: none; color: Canvas';
      document.body.append(probe);
      const { color } = getComputedStyle(probe);
      probe.remove();
      return color;
    };
    const faint: string[] = [];
    let read = 0;
    const focusables = [
      ...document.querySelectorAll<HTMLElement>('a[href], button, input, [tabindex]'),
    ].filter(
      (el) =>
        !el.matches(':disabled') &&
        !el.closest('[inert], [aria-hidden="true"]') &&
        el.getClientRects().length > 0,
    );
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    for (const element of focusables.slice(0, 80)) {
      if (element.matches('button[aria-pressed="false"]')) element.click();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
      element.focus({ preventScroll: true });
      await frame();
      await frame();
      if (document.activeElement !== element) continue;
      let ringed: HTMLElement | null = element;
      while (ringed && getComputedStyle(ringed).outlineStyle !== 'solid')
        ringed = ringed.parentElement;
      // A control beside its input draws the ring for it (a checkbox, a switch, a slider).
      ringed ??=
        [...(element.closest('label, div')?.querySelectorAll<HTMLElement>('*') ?? [])].find(
          (el) => getComputedStyle(el).outlineStyle === 'solid',
        ) ?? null;
      if (!ringed) continue;
      read += 1;
      const { outlineColor, outlineOffset } = getComputedStyle(ringed);
      const inside = parseFloat(outlineOffset) < 0;
      const on = ground(inside ? ringed : ringed.parentElement);
      const ratio = contrast(outlineColor, on);
      if (ratio >= 3) continue;
      const name = element.getAttribute('aria-label') ?? element.textContent ?? '';
      faint.push(`"${name.trim().slice(0, 40)}" ${outlineColor} on ${on}: ${ratio.toFixed(2)}:1`);
    }
    return { faint, read };
  });
}

for (const palette of ['light', 'dark'] as const) {
  test.describe(`Focus ring in forced colours · ${palette} palette`, () => {
    for (const id of FORCED_STORIES) {
      test(`is 3:1 or more on what it lies on · ${id}`, async ({ page }) => {
        await page.emulateMedia({ forcedColors: 'active', colorScheme: palette });
        // The theme's own colour, the app in the other mode than the palette; then an app's token
        // of the palette's own mode, the colour of the page or near it.
        const other = palette === 'light' ? 'dark' : 'light';
        for (const [mode, token] of [
          [other, null],
          [palette, 'var(--md-sys-color-on-primary)'],
        ] as const) {
          await openStory(page, id, { mode });
          if (token) {
            await page.addStyleTag({
              content: `:root { --md-sys-focus-indicator-color: ${token}; }`,
            });
          }
          const { faint, read } = await faintRings(page);
          expect(read, 'rings read').toBeGreaterThan(0);
          expect(faint, token ? 'an app’s token' : 'the theme’s colour').toEqual([]);
        }
      });
    }
  });
}
