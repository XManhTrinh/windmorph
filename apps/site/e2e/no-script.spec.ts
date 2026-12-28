import { expect, test } from '@playwright/test';

test.use({ javaScriptEnabled: false });

test('without JavaScript every live example says that it needs it', async ({ page }) => {
  await page.goto('/components/tooltip');
  const examples = page.locator('[data-example]');
  const count = await examples.count();
  expect(count).toBeGreaterThan(0);
  // `getByText` leaves out what a `noscript` holds.
  const lines = examples.locator('noscript p');
  await expect(lines).toHaveText(Array(count).fill('This live example needs JavaScript.'));
  for (const line of await lines.all()) await expect(line).toBeVisible();
});
