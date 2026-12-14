import { expect, test, type Locator, type Page } from '@playwright/test';
import { MODES, THEMES, shotWithMargin } from './shots';
import { openStory } from './story';
import { tabTo } from './keyboard';
import { OVERRIDES } from './layout-safety';
import { ringAndLabelRoom } from './focus-ring-clearance';

const dashOffset = (path: Locator) =>
  path.evaluate((el) => Number.parseFloat(getComputedStyle(el).strokeDashoffset));
const borderColor = (box: Locator) => box.evaluate((el) => getComputedStyle(el).borderTopColor);
/** A colour role resolved inside the story's theme scope, in the `rgb()` form computed styles use. */
const role = (page: Page, name: string) =>
  page
    .locator('#storybook-root > *')
    .first()
    .evaluate((root, name) => {
      const probe = document.createElement('div');
      probe.style.color = `var(--md-sys-color-${name})`;
      root.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    }, name);
const TRANSPARENT = 'rgba(0, 0, 0, 0)';

test.describe('Checkbox visual regression', () => {
  for (const theme of THEMES) {
    for (const mode of MODES) {
      test(`states · ${theme} · ${mode}`, async ({ page }) => {
        await openStory(page, 'components-checkbox--states', { theme, mode });
        await expect(page.getByTestId('states')).toHaveScreenshot(`states-${theme}-${mode}.png`);
      });
    }
  }
});

test.describe('Checkbox interaction', () => {
  test('the check draws in on checking and snaps away after unchecking', async ({ page }) => {
    await openStory(page, 'components-checkbox--playground');
    const checkbox = page.getByRole('checkbox', { name: 'Label' });
    const check = page.locator('svg path').first();
    expect(await dashOffset(check)).toBe(1);

    await page.getByText('Label').click();
    await expect(checkbox).toBeChecked();
    await expect.poll(() => dashOffset(check)).toBeCloseTo(0, 1);

    await page.getByText('Label').click();
    await expect(checkbox).not.toBeChecked();
    await expect.poll(() => dashOffset(check), { timeout: 1000 }).toBe(1);
  });

  test('box geometry: 18px box, 2px outline, 40px state layer', async ({ page }) => {
    await openStory(page, 'components-checkbox--playground');
    const box = page.locator('[aria-hidden="true"].rounded-\\[2px\\]');
    const control = page.locator('.state-layer');
    expect((await box.boundingBox())!.width).toBe(18);
    expect(await box.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe('2px');
    expect((await control.boundingBox())!.width).toBe(40);
  });

  test('hover shows the state layer and keyboard focus the ring', async ({ page }) => {
    await openStory(page, 'components-checkbox--playground');
    const control = page.locator('.state-layer');
    await control.hover();
    await expect(control).toHaveAttribute('data-hovered', 'true');
    await shotWithMargin(page, control, 'state-hover.png');
    await page.mouse.move(0, 0);
    await page.keyboard.press('Tab');
    await expect(control).toHaveAttribute('data-focus-visible', 'true');
    await shotWithMargin(page, control, 'state-focus.png');
  });

  // The 3px ring at a 2px offset ends 5px past the 40px control: the label's text starts clear
  // of it, on either side of the control and in either direction.
  for (const dir of ['ltr', 'rtl'] as const) {
    test(`the focus ring leaves the label's text uncovered · ${dir}`, async ({ page }) => {
      await openStory(page, 'components-checkbox--playground', { dir });
      const control = page.locator('.state-layer').first();
      await page.keyboard.press('Tab');
      await expect(control).toHaveAttribute('data-focus-visible', 'true');
      const { ring, room } = await ringAndLabelRoom(control);
      expect(ring).toBe(5);
      expect(room).toBeGreaterThanOrEqual(ring);
    });
  }

  for (const mode of MODES) {
    test(`the unselected outline turns on-surface on hover, focus and press · ${mode}`, async ({
      page,
    }) => {
      await openStory(page, 'components-checkbox--playground', { mode });
      const control = page.locator('.state-layer');
      const box = control.locator('[aria-hidden="true"].rounded-\\[2px\\]');
      const [rest, active] = [
        await role(page, 'on-surface-variant'),
        await role(page, 'on-surface'),
      ];
      await expect.poll(() => borderColor(box)).toBe(rest);
      await control.hover();
      await expect.poll(() => borderColor(box)).toBe(active);
      await page.mouse.down();
      await expect(control).toHaveAttribute('data-pressed', 'true');
      await expect.poll(() => borderColor(box)).toBe(active);
      // Released away from the control, the press is cancelled and the box stays unchecked.
      await page.mouse.move(0, 0);
      await page.mouse.up();
      await expect(page.getByRole('checkbox')).not.toBeChecked();
      await tabTo(page, page.getByRole('checkbox'));
      await expect(control).toHaveAttribute('data-focus-visible', 'true');
      await expect(control).not.toHaveAttribute('data-hovered', 'true');
      await expect.poll(() => borderColor(box)).toBe(active);
    });

    test(`a checked or indeterminate box has no outline, invalid included · ${mode}`, async ({
      page,
    }) => {
      await openStory(page, 'components-checkbox--states', { mode });
      const boxes = page.getByTestId('states').locator('[aria-hidden="true"].rounded-\\[2px\\]');
      // Columns: enabled, invalid, disabled; rows: unchecked, checked, indeterminate.
      for (const index of [1, 2, 4, 5, 7, 8]) {
        await expect.poll(() => borderColor(boxes.nth(index))).toBe(TRANSPARENT);
      }
      const error = await role(page, 'error');
      await expect.poll(() => borderColor(boxes.nth(3))).toBe(error);
      for (const index of [4, 5]) {
        expect(await boxes.nth(index).evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
          error,
        );
      }
      // Pressing an invalid box keeps its error outline, and a checked one stays outline-free.
      const controls = page.getByTestId('states').locator('.state-layer');
      await controls.nth(3).hover();
      await page.mouse.down();
      await expect.poll(() => borderColor(boxes.nth(3))).toBe(error);
      await page.mouse.up();
      await controls.nth(4).hover();
      await page.mouse.down();
      await expect.poll(() => borderColor(boxes.nth(4))).toBe(TRANSPARENT);
      await page.mouse.up();
    });
  }

  test('the 48px touch target extends past the 40px state layer', async ({ page }) => {
    await openStory(page, 'components-checkbox--playground');
    const control = (await page.locator('.state-layer').boundingBox())!;
    await page.mouse.click(control.x + control.width / 2, control.y - 3);
    await expect(page.getByRole('checkbox')).toBeChecked();
  });

  test('select all becomes indeterminate and checks every child', async ({ page }) => {
    await openStory(page, 'components-checkbox--select-all');
    const all = page.getByRole('checkbox', { name: 'All fruit' });
    expect(await all.evaluate((el) => (el as HTMLInputElement).indeterminate)).toBe(true);
    await page.getByText('All fruit').click();
    for (const name of ['Apples', 'Pears', 'Plums']) {
      await expect(page.getByRole('checkbox', { name })).toBeChecked();
    }
    expect(await all.evaluate((el) => (el as HTMLInputElement).indeterminate)).toBe(false);
  });
});

test.describe('Checkbox layout safety', () => {
  const overrides = [
    'none',
    'fixed',
    'absolute',
    'sticky',
    'static',
    'overflowHidden',
    'fullWidth',
    'transform',
  ];
  for (const override of overrides) {
    for (const dir of ['ltr', 'rtl'] as const) {
      test(`${override} · ${dir}`, async ({ page }) => {
        await openStory(page, 'components-checkbox--layout-override', { dir }, { override });
        const control = page.getByTestId('target').locator('.state-layer');
        expect(await control.evaluate((el) => (el as HTMLElement).offsetWidth)).toBe(40);
        await page.getByText('Layout').click();
        await expect(page.getByRole('checkbox')).toBeChecked();
      });
    }
  }
});

test.describe('CheckboxIndicator', () => {
  for (const theme of THEMES) {
    for (const mode of MODES) {
      test(`states · ${theme} · ${mode}`, async ({ page }) => {
        await openStory(page, 'components-checkbox--indicator', { theme, mode });
        await expect(page.getByTestId('indicators')).toHaveScreenshot(
          `indicator-${theme}-${mode}.png`,
        );
      });
    }
  }

  test("draws Checkbox's 18px box with its 2px outline, and nothing to focus", async ({ page }) => {
    await openStory(page, 'components-checkbox--indicator');
    const boxes = page.locator('[data-slot="box"]');
    await expect(boxes).toHaveCount(9);
    const box = boxes.first();
    expect((await box.boundingBox())!.width).toBe(18);
    expect(await box.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe('2px');
    expect(await borderColor(box)).toBe(await role(page, 'on-surface-variant'));
    expect(await boxes.nth(1).evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
      await role(page, 'primary'),
    );
    await expect(page.locator('#storybook-root input, #storybook-root [tabindex]')).toHaveCount(0);
  });

  test('a token set on the root repaints the box, as on a Checkbox', async ({ page }) => {
    await openStory(page, 'components-checkbox--indicator');
    const root = page.locator('[data-checked][data-tokens~="md-comp-checkbox"]').first();
    await root.evaluate((el) =>
      (el as HTMLElement).style.setProperty(
        '--md-comp-checkbox-selected-container-color',
        'rgb(1, 2, 3)',
      ),
    );
    const box = root.locator('[data-slot="box"]');
    await expect
      .poll(() => box.evaluate((el) => getComputedStyle(el).backgroundColor))
      .toBe('rgb(1, 2, 3)');
  });

  // The box's own check is positioned inside it, as in a Checkbox, so this runs the override
  // matrix as `Checkbox layout safety` does, not `layoutSafetySuite` (which forbids any
  // positioned descendant).
  test.describe('layout safety', () => {
    for (const override of OVERRIDES) {
      for (const transformedAncestor of [false, true]) {
        for (const dir of ['ltr', 'rtl'] as const) {
          test(`${override}${transformedAncestor ? ' · transformed ancestor' : ''} · ${dir}`, async ({
            page,
          }) => {
            await openStory(
              page,
              'components-checkbox--indicator-layout-override',
              { dir },
              { override, transformedAncestor },
            );
            const box = page.getByTestId('target').locator('[data-slot="box"]');
            const size = await box.evaluate((el) => [
              (el as HTMLElement).offsetWidth,
              (el as HTMLElement).offsetHeight,
            ]);
            expect(size).toEqual([18, 18]);
            const icon = await box
              .locator('svg')
              .evaluate((el) => [el.getBoundingClientRect().width, getComputedStyle(el).position]);
            expect(icon[1]).toBe('absolute');
            expect(await box.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
              await role(page, 'primary'),
            );
          });
        }
      }
    }
  });

  test('a row that is the checkbox is one tab stop, and its box draws the check', async ({
    page,
  }) => {
    await openStory(page, 'components-checkbox--indicator-rows');
    const row = page.getByRole('checkbox', { name: 'Weekly report' });
    await expect(page.getByRole('checkbox')).toHaveCount(3);
    const check = row.locator('svg path').first();
    expect(await dashOffset(check)).toBe(1);
    await page.keyboard.press('Tab');
    await expect(row).toBeFocused();
    await page.keyboard.press('Space');
    await expect(row).toHaveAttribute('aria-checked', 'true');
    await expect.poll(() => dashOffset(check)).toBeCloseTo(0, 1);
    // The next Tab goes to the next row: nothing inside a row takes focus.
    await page.keyboard.press('Tab');
    await expect(page.getByRole('checkbox', { name: 'Monthly summary' })).toBeFocused();
    await expect(page.getByTestId('rows')).toHaveScreenshot('indicator-rows.png');
  });
});
