import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { gotoReady } from './navigate';
import { OUT_DIR } from './pages';

/*
 * One script that doesn't come (a lost connection, a file a new deployment replaced) costs its
 * own part of the page: the rest stays and works, the part says so, and "Try again" gets it.
 */

const TOOLTIP = '/components/tooltip';
const HTML = readFileSync(join(OUT_DIR, 'components/tooltip.html'), 'utf8');
const PLAYGROUND = new Set(
  [...HTML.matchAll(/<link rel="preload" href="([^"]+\.js[^"]*)" as="script"/g)].map(
    ([, url]) => url!.split('?')[0]!,
  ),
);

/** The scripts the page asks for by itself, which its HTML doesn't name: its examples'. */
async function exampleChunks(page: Page): Promise<Set<string>> {
  const asked = new Set<string>();
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.endsWith('.js') && !HTML.includes(pathname)) asked.add(pathname);
  });
  await gotoReady(page, TOOLTIP);
  page.removeAllListeners('request');
  return asked;
}

/** Fails the given scripts until the returned function is called. */
async function failChunks(page: Page, chunks: Set<string>, how: 'aborted' | 'missing') {
  let failing = true;
  let failed = 0;
  await page.route(
    (url) => chunks.has(url.pathname),
    (route) => {
      if (!failing) return route.continue();
      failed += 1;
      return how === 'aborted' ? route.abort() : route.fulfill({ status: 404, body: 'Not found' });
    },
  );
  return { restore: () => (failing = false), failed: () => failed };
}

const failures = (page: Page) => page.locator('[data-load-failure]');
const controls = (page: Page) => page.getByRole('group', { name: 'Tooltip props' });
const heading = (page: Page) => page.getByRole('heading', { level: 1 });

/** Follows the page's own link to the tooltip, as a move inside the site. */
async function moveToTooltip(page: Page) {
  await page
    .locator(`a[href="${TOOLTIP}"]`)
    .first()
    .evaluate((link: HTMLElement) => link.click());
  await expect(heading(page)).toHaveText('Tooltip');
}

async function recordShift(page: Page) {
  await page.addInitScript(() => {
    const log = window as unknown as { shift: number };
    log.shift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        log.shift += (entry as unknown as { value: number }).value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
  return () => page.evaluate(() => (window as unknown as { shift: number }).shift);
}

for (const how of ['aborted', 'missing'] as const) {
  test(`a playground whose code is ${how} keeps the loaded page and tries again`, async ({
    page,
  }) => {
    const shift = await recordShift(page);
    const chunks = await failChunks(page, PLAYGROUND, how);
    await page.goto(TOOLTIP);
    await expect(failures(page).getByRole('status').first()).toHaveText(
      'This part of the page didn’t load.',
    );
    await expect(heading(page)).toHaveText('Tooltip');
    // The server's playground is still there, and out of reach.
    const kept = page.locator('[aria-label="Tooltip props"]');
    await expect(kept).toBeVisible();
    expect(await kept.evaluate((element) => element.closest('[inert]') !== null)).toBe(true);
    const before = await kept.boundingBox();
    expect(await shift()).toBeLessThan(0.01);

    chunks.restore();
    await failures(page).getByRole('button', { name: 'Try again' }).first().click();
    // The button is gone, and focus isn't lost with it. The kept controls are visible all along, so
    // this is what says that the loaded ones are there.
    await expect(page.getByText('This part of the page has loaded.').first()).toBeFocused();
    await expect(controls(page)).toBeVisible();
    expect(await kept.evaluate((element) => element.closest('[inert]') !== null)).toBe(false);
    expect(await kept.boundingBox()).toEqual(before);
    const toggle = controls(page).getByRole('switch').first();
    const was = await toggle.isChecked();
    await toggle.press('Space');
    await expect(toggle).toBeChecked({ checked: !was });
  });

  test(`a playground whose code is ${how} doesn't stop a move to its page`, async ({ page }) => {
    await gotoReady(page, '/components/skip-link');
    const chunks = await failChunks(page, PLAYGROUND, how);
    await moveToTooltip(page);
    await expect(failures(page).first()).toBeVisible();
    expect(chunks.failed()).toBeGreaterThan(0);
    chunks.restore();
    await failures(page).getByRole('button', { name: 'Try again' }).first().click();
    await expect(controls(page)).toBeVisible();
    await expect(heading(page)).toHaveText('Tooltip');
  });
}

test('an example whose code fails keeps the loaded page and tries again', async ({
  page,
  context,
}) => {
  const examples = await exampleChunks(page);
  expect(examples.size).toBeGreaterThan(0);
  const next = await context.newPage();
  const shift = await recordShift(next);
  const chunks = await failChunks(next, examples, 'aborted');
  await next.goto(TOOLTIP);
  await expect(failures(next).first()).toBeVisible();
  await expect(heading(next)).toHaveText('Tooltip');
  await expect(controls(next)).toBeVisible();
  const count = await next.locator('[data-example]').count();
  await expect(failures(next)).toHaveCount(count);
  // The server's examples are still there, under their messages.
  await expect(next.locator('[data-example] > [inert] button').first()).toBeVisible();
  expect(await shift()).toBeLessThan(0.01);
  chunks.restore();
  for (let left = count; left > 0; left -= 1) {
    await failures(next).getByRole('button', { name: 'Try again' }).first().click();
    await expect(failures(next)).toHaveCount(left - 1);
  }
  await expect(next.locator('[data-example]:not([data-ready])')).toHaveCount(0);
});

test("an example whose code fails doesn't stop a move to its page", async ({ page, context }) => {
  const examples = await exampleChunks(page);
  const next = await context.newPage();
  await gotoReady(next, '/components/skip-link');
  const chunks = await failChunks(next, examples, 'missing');
  await moveToTooltip(next);
  await expect(failures(next).first()).toBeVisible();
  await expect(controls(next)).toBeVisible();
  const count = await next.locator('[data-example]').count();
  await expect(failures(next)).toHaveCount(count);
  chunks.restore();
  await failures(next).getByRole('button', { name: 'Try again' }).first().click();
  await expect(failures(next)).toHaveCount(count - 1);
});

test('a preview that loads apart keeps the rest of its playground', async ({ page, context }) => {
  const url = '/components/phone-field';
  const html = readFileSync(join(OUT_DIR, `${url}.html`), 'utf8');
  const asked = new Set<string>();
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.endsWith('.js') && !html.includes(pathname)) asked.add(pathname);
  });
  await gotoReady(page, url);
  const next = await context.newPage();
  const chunks = await failChunks(next, asked, 'aborted');
  await next.goto(url);
  const preview = next.locator('[data-playground-preview]');
  await expect(preview.locator('[data-load-failure]')).toBeVisible();
  await expect(next.getByRole('group', { name: 'PhoneField props' })).toBeVisible();
  await expect(preview.locator('input').first()).toBeVisible();
  chunks.restore();
  await preview.getByRole('button', { name: 'Try again' }).click();
  await expect(preview.locator('[data-load-failure]')).toHaveCount(0);
  await expect(preview.getByRole('textbox').first()).toBeEditable();
});

test('a second failure offers to reload the page, which gets it', async ({ page }) => {
  const chunks = await failChunks(page, PLAYGROUND, 'missing');
  await page.goto(TOOLTIP);
  await failures(page).getByRole('button', { name: 'Try again' }).first().click();
  const reload = failures(page).getByRole('button', { name: 'Reload the page' });
  await expect(reload.first()).toBeVisible();
  await expect(failures(page).getByRole('status').first()).toHaveText(
    'This part of the page still didn’t load. Reload the page to get it.',
  );
  chunks.restore();
  await reload.first().click();
  await expect(failures(page)).toHaveCount(0);
  await expect(page.locator('[data-example]:not([data-ready])')).toHaveCount(0);
  await expect(controls(page)).toBeVisible();
});
