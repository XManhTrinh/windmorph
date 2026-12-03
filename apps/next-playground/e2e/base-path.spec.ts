import { expect, test, type Page } from '@playwright/test';

/**
 * A build with `basePath: '/docs'`, `trailingSlash` and two locales: every address is written once,
 * on the server as after hydration, in both routers.
 */
function collectProblems(page: Page) {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  return problems;
}

const address = (page: Page, name: string) =>
  page.getByRole('link', { name, exact: true }).getAttribute('href');

test('the App Router writes an address as a plain next/link does', async ({ page, browser }) => {
  const problems = collectProblems(page);
  await page.goto('/docs/links/');
  const plain = (await address(page, 'plain'))!;
  expect(plain).toBe('/docs/links/slow/plain/');
  for (const name of ['button-href', 'button-render', 'card-href', 'list-href', 'list-render']) {
    expect(await address(page, name)).toBe(plain.replace('plain', name));
  }
  await page.getByRole('link', { name: 'button-href', exact: true }).click();
  await expect(page.getByTestId('arrived')).toHaveText('button-href');
  expect(page.url()).toContain('/docs/links/slow/button-href/');
  expect(problems).toEqual([]);

  const context = await browser.newContext({ javaScriptEnabled: false });
  const server = await context.newPage();
  await server.goto(new URL('/docs/links/', page.url()).href);
  expect(await address(server, 'button-href')).toBe('/docs/links/slow/button-href/');
  await context.close();
});

test("a guard's proceed() adds the base path once, with the menu gone too", async ({ page }) => {
  await page.goto('/docs/links/guarded/');
  await page.getByLabel('Changed').check();
  await page.getByRole('button', { name: 'Menu none' }).click();
  await page.getByRole('menuitem', { name: 'href' }).click();
  await expect(page.getByRole('menu')).toHaveCount(0);
  await page.getByRole('button', { name: 'Leave anyway' }).click();
  await expect(page.getByTestId('arrived')).toHaveText('menu-href-none');
  expect(new URL(page.url()).pathname).toBe('/docs/links/slow/menu-href-none/');
});

for (const locale of ['', '/fr']) {
  for (const link of ['given', 'none']) {
    test(`the Pages Router writes every address once (locale "${locale}", link ${link})`, async ({
      page,
      browser,
    }) => {
      const problems = collectProblems(page);
      const path = `/docs${locale}/pages-links/?link=${link}`;
      await page.goto(path);
      // Without the app's `link`, `href` knows the base path from the provider, but not the locale.
      const routed = link === 'given' ? locale : '';
      const expected = { plain: locale, href: routed, render: locale };
      const context = await browser.newContext({ javaScriptEnabled: false });
      const server = await context.newPage();
      await server.goto(new URL(path, page.url()).href);
      for (const [name, prefix] of Object.entries(expected)) {
        const shown = `/docs${prefix}/pages-router/`;
        expect(await address(server, name), `${name} on the server`).toBe(shown);
        expect(await address(page, name), `${name} in the browser`).toBe(shown);
      }
      await context.close();
      await page.getByRole('link', { name: 'href', exact: true }).click();
      await expect(page.getByRole('heading', { name: 'Pages Router' })).toBeVisible();
      expect(new URL(page.url()).pathname).toBe(`/docs${locale}/pages-router/`);
      expect(problems).toEqual([]);
    });
  }
}
