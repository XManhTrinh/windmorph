import { expect, test, type Page } from '@playwright/test';
import { insetEdges, sampleMotion } from './motion-frames';
import { openStory } from './story';

const STORY = 'components-select--option-popover-placement';

/** Opens the popover of the trigger in `testId` and reads where it sits against it. */
async function open(page: Page, testId: string) {
  await page.getByTestId(testId).getByRole('button').click();
  const reveal = page.locator('[data-placement]');
  await expect(reveal).toBeVisible();
  await expect(reveal).not.toHaveAttribute('data-entering');
  const trigger = (await page.getByTestId(testId).getByRole('button').boundingBox())!;
  const popover = (await reveal.boundingBox())!;
  return { placement: await reveal.getAttribute('data-placement'), trigger, popover };
}

test.describe('OptionPopover placement', () => {
  test('placement top opens above its trigger when there is room', async ({ page }) => {
    await openStory(page, STORY);
    const { placement, trigger, popover } = await open(page, 'above');
    expect(placement).toBe('top');
    expect(popover.y + popover.height).toBeLessThanOrEqual(trigger.y);
  });

  test('placement top flips below its trigger when there is no room above', async ({ page }) => {
    await openStory(page, STORY);
    const { placement, trigger, popover } = await open(page, 'flips');
    expect(placement).toBe('bottom');
    expect(popover.y).toBeGreaterThanOrEqual(trigger.y + trigger.height);
  });

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`top-start lines up with the trigger's start edge · ${dir}`, async ({ page }) => {
      await openStory(page, STORY, { dir });
      const { placement, trigger, popover } = await open(page, 'wide');
      expect(placement).toBe('top');
      expect(popover.width).toBeGreaterThan(trigger.width);
      if (dir === 'ltr') expect(Math.abs(popover.x - trigger.x)).toBeLessThanOrEqual(1);
      else {
        expect(
          Math.abs(popover.x + popover.width - (trigger.x + trigger.width)),
        ).toBeLessThanOrEqual(1);
      }
    });
  }

  test('opened above, it grows up from its bottom edge', async ({ page }) => {
    await openStory(page, STORY);
    const frames = await sampleMotion(page, {
      act: { click: '[data-testid="above"] button' },
      started: '[data-placement]',
      parts: { reveal: '[data-placement]' },
      duration: 200,
    });
    await expect(page.locator('[data-placement]')).toHaveAttribute('data-placement', 'top');
    const shown = frames.flatMap(({ parts }) => (parts.reveal ? [parts.reveal] : []));
    expect(shown.length).toBeGreaterThan(3);
    const sides = shown.map((part) => insetEdges(part.clipPath, part.width, part.height));
    // Clipped from the top, the edge away from the trigger; the bottom edge stays open.
    expect(sides[0]![0]).toBeGreaterThan(shown[0]!.height / 2);
    for (const [, , bottom] of sides) expect(bottom).toBeLessThanOrEqual(0);
  });

  test('flipped below, it grows down from its top edge', async ({ page }) => {
    await openStory(page, STORY);
    const frames = await sampleMotion(page, {
      act: { click: '[data-testid="flips"] button' },
      started: '[data-placement]',
      parts: { reveal: '[data-placement]' },
      duration: 200,
    });
    await expect(page.locator('[data-placement]')).toHaveAttribute('data-placement', 'bottom');
    const shown = frames.flatMap(({ parts }) => (parts.reveal ? [parts.reveal] : []));
    expect(shown.length).toBeGreaterThan(3);
    const sides = shown.map((part) => insetEdges(part.clipPath, part.width, part.height));
    expect(sides[0]![2]).toBeGreaterThan(shown[0]!.height / 2);
    for (const [top] of sides) expect(top).toBeLessThanOrEqual(0);
  });
});
