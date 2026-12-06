import { expect, test, type Page } from '@playwright/test';
import { openStory } from './story';

/**
 * A right-to-left region of a left-to-right page (the Direction toolbar sets `dir` on the story's
 * theme scope; the locale stays `en-US`), in every engine: React Aria reads the arrow keys'
 * direction from the locale `localeWithDirection` gives the region, and each engine reads a
 * locale's direction its own way (WebKit from the language, Chromium and Firefox from the
 * script), so this file runs in Chromium, Firefox and WebKit (`playwright.config.ts`).
 */

const focusedName = (page: Page) =>
  page.evaluate(
    () =>
      document.activeElement?.getAttribute('aria-label') ??
      document.activeElement?.textContent?.trim(),
  );

test.describe('Arrow keys in a right-to-left region of a left-to-right page', () => {
  test('tabs: ArrowLeft moves to the next tab', async ({ page }) => {
    await openStory(page, 'components-tabs--playground', { dir: 'rtl' });
    await page.getByRole('tab', { name: 'Sent' }).click();
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('tab', { name: 'Drafts' })).toBeFocused();
  });

  test('toolbar: ArrowLeft moves to the next control, ArrowRight back', async ({ page }) => {
    await openStory(page, 'components-toolbar--docked', { dir: 'rtl' });
    await page.keyboard.press('Tab');
    await expect.poll(() => focusedName(page)).toBe('Search');
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => focusedName(page)).toBe('Starred');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => focusedName(page)).toBe('Search');
  });

  test('list: ArrowLeft reaches a row’s trailing switch', async ({ page }) => {
    await openStory(page, 'components-list--interactive', { dir: 'rtl' });
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('row', { name: /Sent/ })).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('switch', { name: 'Notify for sent mail' })).toBeFocused();
  });

  test('slider: ArrowLeft raises the value', async ({ page }) => {
    await openStory(page, 'components-slider--variants', { dir: 'rtl' });
    const slider = page.getByRole('slider').first();
    await slider.focus();
    const before = Number(await slider.inputValue());
    const step = Number(await slider.getAttribute('step'));
    await page.keyboard.press('ArrowLeft');
    await expect(slider).toHaveValue(String(before + step));
  });
});
