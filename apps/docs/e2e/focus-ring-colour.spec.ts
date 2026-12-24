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
