import { expect, test } from '@playwright/test';
import { waitForBar } from './navigate';

/** The docs shell: page search, display settings and the direction switch. */
test.describe('Docs shell', () => {
  test("the top bar's search is 48px, and opens over itself as M3's 56px field", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/getting-started');
    const input = page.getByRole('combobox', { name: 'Search documentation' });
    // The pill fills the bar: one height, set on the bar.
    const pill = input.locator('..');
    expect((await pill.boundingBox())!.height).toBe(48);
    await input.click();
    const dialog = page.getByRole('dialog', { name: 'Search documentation' });
    const field = dialog.getByRole('searchbox').locator('..');
    // The expanded docked field is always M3's 56px, centred on the bar.
    await expect.poll(async () => (await field.boundingBox())!.height).toBe(56);
  });

  test('search finds a component page and opens it', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/getting-started');
    await page.getByRole('combobox', { name: 'Search documentation' }).click();
    const dialog = page.getByRole('dialog', { name: 'Search documentation' });
    await dialog.getByRole('searchbox').fill('slid');
    await dialog.getByRole('row', { name: /^Slider/ }).click();
    // Slider has a full Playground, whose island reflects its state in the query string once
    // it hydrates — so allow an optional query (same pattern as rail.spec.ts).
    await expect(page).toHaveURL(/\/components\/slider(\?|$)/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Slider/);
  });

  test('finds a component by a keyword that is not in its title', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/getting-started');
    await page.getByRole('combobox', { name: 'Search documentation' }).click();
    const dialog = page.getByRole('dialog', { name: 'Search documentation' });
    await dialog.getByRole('searchbox').fill('otp');
    await dialog.getByRole('row', { name: /^PIN input/ }).click();
    await expect(page).toHaveURL(/\/components\/pin-input(\?|$)/);
  });

  test('Enter opens the best match; no match says so', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/getting-started');
    await page.getByRole('combobox', { name: 'Search documentation' }).click();
    const input = page.getByRole('dialog').getByRole('searchbox');
    await input.fill('zzzz');
    await expect(page.getByText('No results for “zzzz”')).toBeVisible();
    await input.fill('theming');
    await input.press('Enter');
    await expect(page).toHaveURL(/\/theming$/);
  });

  test('compact windows search from the app bar and show no crowded controls', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/components/button');
    const heading = page.getByRole('heading', { level: 1 });
    // The bar stays one 64px row above the page heading.
    const appBar = page
      .locator('header:visible')
      .filter({ has: page.getByRole('combobox', { name: 'Search documentation' }) });
    const bar = await appBar.boundingBox();
    const top = await heading.boundingBox();
    expect(bar!.height).toBe(64);
    expect(top!.y).toBeGreaterThanOrEqual(bar!.y + bar!.height);
    await page.getByRole('combobox', { name: 'Search documentation' }).click();
    const dialog = page.getByRole('dialog', { name: 'Search documentation' });
    await dialog.getByRole('searchbox').fill('menu');
    await dialog.getByRole('row', { name: /^Menu/ }).click();
    await expect(page).toHaveURL(/\/components\/menu$/);
  });

  test('search opens a component on the tab the query asks for', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/getting-started');
    await page.getByRole('combobox', { name: 'Search documentation' }).click();
    const dialog = page.getByRole('dialog', { name: 'Search documentation' });
    await dialog.getByRole('searchbox').fill('slider keyboard');
    await dialog.getByRole('row', { name: /^Slider, Accessibility/ }).click();
    await expect(page).toHaveURL(/\/components\/slider\/accessibility$/);
    await expect(page.getByRole('tab', { name: 'Accessibility' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  test('the skip link moves focus to the page content', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/theming');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main-content')).toBeFocused();
    // The page's title shows below the sticky top bar, not under it.
    const top = await page
      .getByRole('heading', { level: 1 })
      .evaluate((heading) => heading.getBoundingClientRect().top);
    expect(top).toBeGreaterThanOrEqual(64);
  });

  test('keyboard focus never lands under the top bar or the bottom navigation bar', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/pro');
    // Every 4th stop forward from the top, then back up from the footer.
    const obscured: string[] = [];
    const check = async (direction: string) => {
      const box = await page.evaluate(() => {
        const element = document.activeElement;
        if (
          !element ||
          element === document.body ||
          element.closest('.sticky, nav[aria-label="Primary"]')
        )
          return null;
        const { top, bottom } = element.getBoundingClientRect();
        return { top, bottom, name: element.textContent?.trim().slice(0, 40) ?? '' };
      });
      if (box && (box.top < 64 || box.bottom > 844 - 64)) {
        obscured.push(`${direction} ${box.name}: ${Math.round(box.top)}–${Math.round(box.bottom)}`);
      }
    };
    for (let stop = 0; stop < 60; stop += 1) {
      await page.keyboard.press('Tab');
      if (stop % 4 === 3) await check('forward');
    }
    await page.getByRole('link', { name: 'Privacy' }).last().focus();
    for (let stop = 0; stop < 60; stop += 1) {
      await page.keyboard.press('Shift+Tab');
      if (stop % 4 === 3) await check('back');
    }
    expect(obscured).toEqual([]);
  });

  test('the outline lists the sections and marks the one being read', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/getting-started');
    const outline = page.getByRole('navigation', { name: 'On this page' });
    await expect(outline.getByRole('link').first()).toHaveText('Install');
    await expect(outline.getByRole('link', { name: 'Install' })).toHaveAttribute(
      'aria-current',
      'location',
    );
    await outline.getByRole('link', { name: 'Icons' }).click();
    await expect(page).toHaveURL(/#icons$/);
    await expect(outline.getByRole('link', { name: 'Icons' })).toHaveAttribute(
      'aria-current',
      'location',
    );
  });

  test('the outline is hidden on small windows', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/getting-started');
    await expect(page.getByRole('navigation', { name: 'On this page' })).toBeHidden();
  });

  test('display settings switch the mode and the direction, which persists', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/components/button');
    await waitForBar(page);
    await page
      .getByRole('navigation', { name: 'Components and settings' })
      .getByRole('button', { name: 'Display settings' })
      .click();
    const sheet = page.getByRole('dialog', { name: 'Display' });
    // A preference cookie only once the reader picks a setting.
    const themeCookie = async () =>
      (await page.context().cookies()).find((cookie) => cookie.name === 'windmorph-theme');
    await expect(sheet).toBeVisible();
    expect(await themeCookie()).toBeUndefined();
    await sheet.getByRole('radio', { name: 'Dark' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
    await expect.poll(async () => (await themeCookie())?.value).toContain('dark');
    // Users press the switch's label (its input is visually hidden under the touch target).
    await sheet.getByText('Right to left').click();
    await expect(sheet.getByRole('switch', { name: 'Right to left' })).toBeChecked();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
  });
});

test('the content keeps its place while the page is painted without its outline', async ({
  page,
}) => {
  // A slow browser paints the page before it has read the outline, which comes last.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/components/tooltip');
  const places = await page.locator('[data-docs-content]').evaluate((content) => {
    const place = () => {
      const { x, width } = content.getBoundingClientRect();
      return { x, width };
    };
    const outline = content.nextElementSibling as HTMLElement;
    const withOutline = place();
    outline.style.display = 'none';
    const without = place();
    outline.style.display = '';
    return { withOutline, without };
  });
  expect(places.without).toEqual(places.withOutline);
});
