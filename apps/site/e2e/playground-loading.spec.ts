import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { gotoReady } from './navigate';
import { OUT_DIR } from './pages';

/*
 * A playground's code is a chunk of its own, which a slow connection brings late: until then a
 * loaded page keeps the playground in its HTML, and a move from another page keeps that page,
 * so nothing shifts and no gap shows.
 */

const TOOLTIP = readFileSync(join(OUT_DIR, 'components/tooltip.html'), 'utf8');
/** The playground's chunks, which the tooltip's page preloads. */
const CHUNKS = [
  ...TOOLTIP.matchAll(/<link rel="preload" href="([^"]+\.js[^"]*)" as="script"/g),
].map(([, url]) => url!.split('?')[0]!);

/** Holds the playground's chunks back until the returned function is called. */
async function holdChunks(page: Page) {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  let asked = 0;
  await page.route(
    (url) => CHUNKS.includes(url.pathname),
    async (route) => {
      asked += 1;
      await released;
      await route.continue();
    },
  );
  return { release, asked: () => asked };
}

const controls = (page: Page) => page.getByRole('group', { name: 'Tooltip props' });

test('a loaded page shows its playground before its code arrives, and never shifts', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const log = window as unknown as { shift: number };
    log.shift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        log.shift += (entry as unknown as { value: number }).value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
  const chunks = await holdChunks(page);
  await page.goto('/components/tooltip', { waitUntil: 'commit' });
  await expect(controls(page)).toBeVisible();
  await expect.poll(chunks.asked).toBeGreaterThan(0);
  const before = await controls(page).boundingBox();
  await page.waitForTimeout(500);
  await expect(controls(page)).toBeVisible();
  chunks.release();
  await expect(page.locator('[data-example]:not([data-ready])')).toHaveCount(0);
  expect(await controls(page).boundingBox()).toEqual(before);
  expect(await page.evaluate(() => (window as unknown as { shift: number }).shift)).toBeLessThan(
    0.01,
  );
});

test('a move to a page waits for its playground', async ({ page }) => {
  // A component page with no playground, so none of those chunks is there yet.
  await gotoReady(page, '/components/skip-link');
  const chunks = await holdChunks(page);
  const heading = page.getByRole('heading', { level: 1 });
  const from = await heading.innerText();
  // Every frame that shows the tooltip's heading without its playground.
  await page.evaluate(() => {
    const log = window as unknown as { gaps: number };
    log.gaps = 0;
    const look = () => {
      const heading = document.querySelector('h1')?.textContent?.trim();
      const shown = document.querySelector('[role="group"][aria-label="Tooltip props"]');
      if (heading === 'Tooltip' && !shown) log.gaps += 1;
      requestAnimationFrame(look);
    };
    look();
  });
  await page
    .locator('a[href="/components/tooltip"]')
    .first()
    .evaluate((link: HTMLElement) => link.click());
  await expect.poll(chunks.asked).toBeGreaterThan(0);
  await page.waitForTimeout(500);
  await expect(heading).toHaveText(from);
  chunks.release();
  await expect(heading).toHaveText('Tooltip');
  await expect(controls(page)).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { gaps: number }).gaps)).toBe(0);
});
