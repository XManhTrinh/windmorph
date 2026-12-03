import { expect, test } from '@playwright/test';

// On a long page React sends a Server Component's elements as lazy ones, in development too.
test('links from a Server Component work on a long page', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/links/long');
  await expect(page.getByRole('link')).toHaveCount(24);
  await page.getByRole('link', { name: 'long-23', exact: true }).click();
  await expect(page.getByTestId('arrived')).toHaveText('long-23');
  expect(errors).toEqual([]);
});
