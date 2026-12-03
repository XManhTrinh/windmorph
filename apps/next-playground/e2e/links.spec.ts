import { expect, test, type Page } from '@playwright/test';

/**
 * Library links are `next/link`: each case here runs on a plain one too and expects the same, so
 * the suite follows Next. What unit tests can't see: prefetching, the loading state shown before
 * the server answers, and the browser's own keyboard.
 */

/** Links in both forms, and the plain one they must behave as. */
const LINKS = [
  'plain',
  'button-href',
  'button-render',
  'card-href',
  'card-object',
  'icon-href',
  'icon-render',
  'bar-href',
  'bar-render',
  'list-href',
  'list-render',
  'carousel-0',
];

const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true });

/** The requests Next makes for a page's data, told apart by what it asks them for. */
function watchRequests(page: Page, from: string) {
  const seen = { prefetches: 0, navigations: 0, documents: 0 };
  page.on('request', (request) => {
    if (!new URL(request.url()).pathname.endsWith(`/slow/${from}`)) return;
    if (request.isNavigationRequest()) seen.documents += 1;
    else if (request.headers()['next-router-prefetch']) seen.prefetches += 1;
    else seen.navigations += 1;
  });
  return seen;
}

/** Fails on a hydration error or anything else the page logs as one. */
function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

test.describe('links in the App Router', () => {
  for (const name of LINKS) {
    test(`${name} prefetches, shows the loading state at once and navigates once`, async ({
      page,
    }) => {
      const errors = collectErrors(page);
      const seen = watchRequests(page, name);
      await page.goto('/links');
      await link(page, name).scrollIntoViewIfNeeded();
      await expect.poll(() => seen.prefetches).toBeGreaterThan(0);
      await page.waitForLoadState('networkidle');
      const started = Date.now();
      await link(page, name).click();
      await expect(page.getByTestId('loading')).toBeVisible();
      // The server takes a second.
      expect(Date.now() - started).toBeLessThan(700);
      await expect(page.getByTestId('arrived')).toHaveText(name);
      expect(seen).toMatchObject({ navigations: 1, documents: 0 });
      await page.goBack();
      await expect(link(page, 'plain')).toBeVisible();
      expect(errors).toEqual([]);
    });
  }

  for (const name of ['plain', 'button-href', 'button-render', 'list-render']) {
    test(`${name} is followed once by Enter`, async ({ page }) => {
      const seen = watchRequests(page, name);
      await page.goto('/links');
      await link(page, name).focus();
      await page.keyboard.press('Enter');
      await expect(page.getByTestId('arrived')).toHaveText(name);
      expect(seen).toMatchObject({ navigations: 1, documents: 0 });
    });

    test(`${name} opens in a new tab with a modifier`, async ({ page, context }) => {
      await page.goto('/links');
      const opened = context.waitForEvent('page');
      await link(page, name).click({ modifiers: ['ControlOrMeta'] });
      expect((await opened).url()).toContain(`/slow/${name}`);
      expect(new URL(page.url()).pathname).toBe('/links');
    });
  }

  test("a link's own options work", async ({ page }) => {
    const unfetched = watchRequests(page, 'no-prefetch');
    await page.goto('/links');
    await link(page, 'no-prefetch').scrollIntoViewIfNeeded();
    await link(page, 'no-prefetch').hover();
    await page.waitForLoadState('networkidle');
    expect(unfetched.prefetches).toBe(0);

    await expect(link(page, 'replace')).toHaveAttribute('data-unknown', 'kept');
    const entries = await page.evaluate(() => history.length);
    await link(page, 'replace').click();
    await expect(page.getByTestId('arrived')).toHaveText('replace');
    expect(await page.evaluate(() => history.length)).toBe(entries);
  });

  test('useLinkStatus works inside a library link', async ({ page }) => {
    await page.goto('/links');
    await expect(page.getByTestId('status')).toHaveText('idle');
    // Pending ends as soon as the loading state arrives, too soon to ask the page for it.
    await page.getByTestId('status').evaluate((status) => {
      new MutationObserver(() => {
        if (status.textContent === 'pending') Object.assign(window, { wasPending: true });
      }).observe(status, { characterData: true, childList: true, subtree: true });
    });
    await page.getByRole('link', { name: 'with' }).click();
    await expect(page.getByTestId('arrived')).toHaveText('status');
    expect(await page.evaluate(() => 'wasPending' in window)).toBe(true);
  });

  test('a disabled link has no address, and neither it nor a pending one is followed', async ({
    page,
  }) => {
    const disabled = watchRequests(page, 'disabled');
    await page.goto('/links');
    await expect(link(page, 'disabled')).not.toHaveAttribute('href');
    await link(page, 'disabled').click({ force: true });
    await page.getByRole('link', { name: 'pending' }).click({ force: true });
    await page.waitForLoadState('networkidle');
    expect(new URL(page.url()).pathname).toBe('/links');
    expect(disabled).toEqual({ prefetches: 0, navigations: 0, documents: 0 });
  });

  test('a download is never fetched ahead', async ({ page }) => {
    const file = watchRequests(page, 'file');
    await page.goto('/links');
    const download = link(page, 'download');
    await expect(download).toHaveAttribute('download');
    await download.scrollIntoViewIfNeeded();
    await download.hover();
    await page.waitForLoadState('networkidle');
    expect(file).toEqual({ prefetches: 0, navigations: 0, documents: 0 });
  });

  test('a link to a new tab opens one', async ({ page, context }) => {
    await page.goto('/links');
    const opened = context.waitForEvent('page');
    await link(page, 'new-tab').click();
    expect((await opened).url()).toContain('/slow/tab');
    expect(new URL(page.url()).pathname).toBe('/links');
  });

  for (const selection of ['none', 'single', 'multiple']) {
    for (const form of ['href', 'render']) {
      for (const how of ['click', 'Enter', 'Space']) {
        test(`a menu link (${selection}, ${form}) is followed once by ${how}`, async ({ page }) => {
          const name = `menu-${form}-${selection}`;
          const seen = watchRequests(page, name);
          await page.goto('/links');
          await page.getByRole('button', { name: `Menu ${selection}` }).click();
          const item = page.getByRole('menu').getByText(form, { exact: true });
          await expect(item).toBeVisible();
          if (how === 'click') await item.click();
          else {
            await page.keyboard.press('ArrowDown');
            if (form === 'render') await page.keyboard.press('End');
            else await page.keyboard.press('Home');
            await page.keyboard.press(how, { delay: 100 });
          }
          await expect(page.getByRole('menu')).toHaveCount(0);
          await expect(page.getByTestId('arrived')).toHaveText(name);
          expect(seen).toMatchObject({ navigations: 1, documents: 0 });
        });
      }
    }
  }
});

test.describe('links under a guard', () => {
  for (const name of ['button-href', 'button-render', 'replace']) {
    for (const how of ['click', 'Enter']) {
      test(`${name} asks and is followed once by ${how}`, async ({ page }) => {
        const seen = watchRequests(page, name);
        await page.goto('/links/guarded');
        await page.getByLabel('Changed').check();
        const entries = await page.evaluate(() => history.length);
        if (how === 'click') await link(page, name).click();
        else {
          await link(page, name).focus();
          await page.keyboard.press('Enter');
        }
        await expect(page.getByTestId('asked')).toHaveText('1');
        expect(new URL(page.url()).pathname).toBe('/links/guarded');
        await page.getByRole('button', { name: 'Leave anyway' }).click();
        await expect(page.getByTestId('arrived')).toHaveText(name);
        expect(seen).toMatchObject({ navigations: 1, documents: 0 });
        expect(await page.evaluate(() => history.length)).toBe(
          name === 'replace' ? entries : entries + 1,
        );
      });
    }
  }

  for (const form of ['href', 'render']) {
    for (const how of ['click', 'Space']) {
      test(`a closed menu's link (${form}, ${how}) is followed without a reload`, async ({
        page,
      }) => {
        const name = `menu-${form}-none`;
        const seen = watchRequests(page, name);
        await page.goto('/links/guarded');
        await page.getByLabel('Changed').check();
        await page.getByRole('button', { name: 'Menu none' }).click();
        const item = page.getByRole('menuitem', { name: form });
        await expect(item).toBeVisible();
        if (how === 'click') await item.click();
        else {
          await item.focus();
          await page.keyboard.press('Space', { delay: 100 });
        }
        await expect(page.getByTestId('asked')).toHaveText('1');
        await expect(page.getByRole('menu')).toHaveCount(0);
        await page.getByRole('button', { name: 'Leave anyway' }).click();
        await expect(page.getByTestId('arrived')).toHaveText(name);
        expect(seen).toMatchObject({ navigations: 1, documents: 0 });
      });
    }
  }
});

test('links work in the Pages Router', async ({ page }) => {
  const errors = collectErrors(page);
  for (const name of ['plain', 'href', 'render']) {
    await page.goto('/pages-links');
    await page.evaluate(() => Object.assign(window, { kept: true }));
    await link(page, name).click();
    await expect(page.getByRole('heading', { name: 'Pages Router' })).toBeVisible();
    expect(await page.evaluate(() => 'kept' in window)).toBe(true);
  }
  // A row that can't be a link opens its address through the router.
  await page.goto('/pages-links');
  await page.evaluate(() => Object.assign(window, { kept: true }));
  await page.getByRole('row', { name: 'row' }).click();
  await expect(page.getByRole('heading', { name: 'Pages Router' })).toBeVisible();
  expect(await page.evaluate(() => 'kept' in window)).toBe(true);
  expect(errors).toEqual([]);
});

test.describe("an app's own link with a locale", () => {
  test('a button and a menu link open the same address', async ({ page }) => {
    await page.goto('/links/locale');
    await expect(link(page, 'button')).toHaveAttribute('href', '/links/slow/fr-trips');
    for (const name of ['button', 'item']) {
      await page.goto('/links/locale');
      await page.evaluate(() => Object.assign(window, { kept: true }));
      if (name === 'item') await page.getByRole('button', { name: 'Menu' }).click();
      await page.getByText(name, { exact: true }).click();
      await expect(page.getByTestId('arrived')).toHaveText('fr-trips');
      expect(await page.evaluate(() => 'kept' in window)).toBe(true);
    }
  });

  test("a closed menu's link keeps the locale and the link's options", async ({ page }) => {
    await page.goto('/links/locale');
    await page.getByLabel('Changed').check();
    await page.evaluate(() => Object.assign(window, { kept: true }));
    const entries = await page.evaluate(() => history.length);
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('menuitem', { name: 'item' }).click();
    await expect(page.getByRole('menu')).toHaveCount(0);
    await page.getByRole('button', { name: 'Leave anyway' }).click();
    await expect(page.getByTestId('arrived')).toHaveText('fr-trips');
    expect(await page.evaluate(() => 'kept' in window)).toBe(true);
    // The wrapper's `replace`.
    expect(await page.evaluate(() => history.length)).toBe(entries);
  });
});
