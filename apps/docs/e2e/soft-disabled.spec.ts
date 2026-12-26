import { expect, test, type Locator } from '@playwright/test';
import { MODES } from './shots';
import { openStory } from './story';

/** What a button paints, its focus ring aside. */
const look = (button: Locator) =>
  button.evaluate((element) => {
    const { backgroundColor, color, borderColor, borderRadius, boxShadow, opacity, cursor } =
      getComputedStyle(element);
    return { backgroundColor, color, borderColor, borderRadius, boxShadow, opacity, cursor };
  });

const VARIANTS = ['filled', 'tonal', 'outlined'];

for (const { component, story, soft, variants } of [
  {
    component: 'Button',
    story: 'components-button--soft-disabled',
    soft: 'soft',
    variants: [...VARIANTS, 'elevated', 'text', 'toggle'],
  },
  {
    component: 'IconButton',
    story: 'components-iconbutton--soft-disabled',
    soft: 'softDisabled',
    variants: [...VARIANTS, 'standard'],
  },
]) {
  for (const mode of MODES) {
    for (const forcedColors of ['none', 'active'] as const) {
      test(`${component}: looks as a disabled one · ${mode} · forced colours ${forcedColors}`, async ({
        page,
      }) => {
        await page.emulateMedia({ forcedColors, colorScheme: mode });
        await openStory(page, story, { mode });
        for (const variant of variants) {
          const button = page.getByTestId(`${soft}-${variant}`);
          expect(await look(button), variant).toEqual(
            await look(page.getByTestId(`disabled-${variant}`)),
          );
          // And no state layer or lift under the pointer.
          const rest = await look(button);
          await button.hover();
          await page.waitForTimeout(300);
          expect(await look(button), variant).toEqual(rest);
        }
      });
    }
  }
}

test('is reached with Tab, with its focus ring and tooltip, and its keys do nothing', async ({
  page,
}) => {
  await openStory(page, 'components-button--soft-disabled');
  await page.keyboard.press('Tab');
  const button = page.getByTestId('soft-elevated');
  await expect(button).toBeFocused();
  expect(await button.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid');
  const tooltip = page.getByRole('tooltip', { name: 'Add a recipient first' });
  await expect(tooltip).toBeVisible();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(tooltip).toBeVisible();
  // Past the disabled one, to the next.
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('soft-filled')).toBeFocused();
});

test('keeps its tooltip through a click, until the pointer leaves', async ({ page }) => {
  await openStory(page, 'components-button--soft-disabled');
  const box = (await page.getByTestId('soft-filled').boundingBox())!;
  // A hover counts once the pointer has moved.
  await page.mouse.move(5, 5);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const tooltip = page.getByRole('tooltip', { name: 'Add a recipient first' });
  await expect(tooltip).toBeVisible();
  await page.mouse.down();
  await page.mouse.up();
  // Longer than its exit takes.
  await page.waitForTimeout(500);
  await expect(tooltip).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(tooltip).toBeHidden();
});

// Forced clicks: Playwright waits for a control that says `aria-disabled` to be enabled.
test('sends no form, keeps a toggle and follows no link', async ({ page, context }) => {
  await openStory(page, 'components-button--soft-disabled');
  const form = page.getByTestId('soft-form');
  await page.getByRole('textbox').fill('Sam');
  await page.keyboard.press('Enter');
  await page.getByTestId('soft-submit').click({ force: true });
  await page.getByTestId('soft-toggle').click({ force: true });
  const url = page.url();
  const link = page.getByTestId('soft-link');
  await link.click({ force: true });
  await link.click({ button: 'middle', force: true });
  await link.click({ modifiers: ['ControlOrMeta'], force: true });
  await link.press('Enter');
  await page.waitForTimeout(200);
  await expect(form).not.toHaveAttribute('data-submitted');
  await expect(page.getByTestId('soft-toggle')).toHaveAttribute('aria-pressed', 'true');
  expect(page.url()).toBe(url);
  expect(context.pages()).toHaveLength(1);
});
