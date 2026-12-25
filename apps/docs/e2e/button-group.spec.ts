import { expect, test, type Locator, type Page } from '@playwright/test';
import { MODES, THEMES } from './shots';
import { openStory } from './story';

const width = (locator: Locator) =>
  locator.evaluate((el) => (el as HTMLElement).getBoundingClientRect().width);

const radii = (locator: Locator) =>
  locator.evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      topLeft: s.borderTopLeftRadius,
      topRight: s.borderTopRightRadius,
      bottomLeft: s.borderBottomLeftRadius,
      bottomRight: s.borderBottomRightRadius,
    };
  });

async function settle(page: Page) {
  // Longest spring in play is the fast spatial one (< 400ms).
  await page.waitForTimeout(500);
}

test.describe('ButtonGroup visual regression', () => {
  for (const theme of THEMES) {
    for (const mode of MODES) {
      test(`variants · ${theme} · ${mode}`, async ({ page }) => {
        await openStory(page, 'components-buttongroup--variants', { theme, mode });
        await expect(page.getByTestId('variants')).toHaveScreenshot(
          `variants-${theme}-${mode}.png`,
        );
      });
    }
  }

  test('sizes', async ({ page }) => {
    await openStory(page, 'components-buttongroup--sizes');
    await expect(page.getByTestId('sizes')).toHaveScreenshot('sizes.png');
  });

  test('sizes · rtl', async ({ page }) => {
    await openStory(page, 'components-buttongroup--sizes', { dir: 'rtl' });
    await expect(page.getByTestId('sizes')).toHaveScreenshot('sizes-rtl.png');
  });
});

test.describe('ButtonGroup press expansion', () => {
  for (const [label, name] of [
    ['middle', 'Share'],
    ['end', 'Create'],
  ] as const) {
    test(`a pressed ${label} button grows, its neighbours shrink and the group keeps its width`, async ({
      page,
    }) => {
      await openStory(page, 'components-buttongroup--standard');
      const group = page.getByRole('toolbar', { name: 'Actions' });
      const pressed = group.getByRole('button', { name });
      const groupWidth = await width(group);
      const restWidth = await width(pressed);

      const box = (await pressed.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await settle(page);
      const grown = await width(pressed);
      expect(grown).toBeGreaterThan(restWidth + 4);
      expect(grown).toBeLessThanOrEqual(restWidth * 1.15 + 1);
      expect(Math.abs((await width(group)) - groupWidth)).toBeLessThanOrEqual(1);

      await page.mouse.up();
      await settle(page);
      expect(Math.abs((await width(pressed)) - restWidth)).toBeLessThanOrEqual(0.5);
      expect(await pressed.evaluate((el) => (el as HTMLElement).style.flex)).toBe('');
    });
  }
});

/** How many lines each button's label takes (0 for an icon button). */
const labelLines = (group: Locator) =>
  group.evaluate((el) =>
    [...el.querySelectorAll('button')].map((button) => {
      const text = document.createTreeWalker(button, NodeFilter.SHOW_TEXT).nextNode();
      if (!text) return 0;
      const range = document.createRange();
      range.selectNodeContents(text);
      return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
    }),
  );

/** Replaces a button's label, in its own element (the story's buttons have short ones). */
const relabel = (button: Locator, text: string) =>
  button.evaluate((el, next) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    walker.nextNode()!.textContent = next;
  }, text);

test.describe('ButtonGroup labels', () => {
  // 2026-12-24: the expressive spring passes its end by 9%, so a neighbour is narrower than its
  // compression limit for a few frames, and its label wrapped (or broke inside a word) for them.
  for (const label of ['Save as draft', 'Rearrangements']) {
    test(`"${label}" beside a pressed button stays on one line in every frame`, async ({
      page,
    }) => {
      await openStory(page, 'components-buttongroup--standard');
      const group = page.getByRole('toolbar', { name: 'Actions' });
      const buttons = group.getByRole('button');
      const texts = [`${label} now`, label, label];
      for (const [index, text] of texts.entries()) await relabel(buttons.nth(index), text);
      expect((await labelLines(group)).slice(0, 3)).toEqual([1, 1, 1]);
      // The most lines, and the narrowest, each button has had in any frame.
      await group.evaluate((el) => {
        const labels = [...el.querySelectorAll('button')].slice(0, 3);
        const seen = { lines: 0, narrowest: Infinity };
        (window as unknown as { seen: typeof seen }).seen = seen;
        const tick = () => {
          for (const button of labels) {
            const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
            const range = document.createRange();
            range.selectNodeContents(walker.nextNode()!);
            const tops = [...range.getClientRects()].map((rect) => Math.round(rect.top));
            seen.lines = Math.max(seen.lines, new Set(tops).size);
          }
          seen.narrowest = Math.min(seen.narrowest, labels[1]!.getBoundingClientRect().width);
          requestAnimationFrame(tick);
        };
        tick();
      });
      const rest = await width(buttons.nth(1));
      // Each in turn, the last two without waiting, so a grown button compresses at once.
      for (const [index, wait] of [
        [0, 500],
        [2, 500],
        [1, 60],
        [0, 500],
      ] as const) {
        const box = (await buttons.nth(index).boundingBox())!;
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        await page.waitForTimeout(wait);
        await page.mouse.up();
      }
      await settle(page);
      const seen = await page.evaluate(
        () => (window as unknown as { seen: { lines: number; narrowest: number } }).seen,
      );
      // The neighbour gave up its 16px, and the spring took it past them.
      expect(seen.narrowest).toBeLessThan(rest - 16);
      expect(seen.lines).toBe(1);
      // Nothing inline is left behind.
      const inline = await buttons
        .nth(1)
        .evaluate((el) => [
          (el as HTMLElement).style.flex,
          (el.firstElementChild as HTMLElement).style.maxWidth,
        ]);
      expect(inline).toEqual(['', '']);
    });
  }

  // 2026-12-24: while widths move, a label was held to the width of the one before it.
  test('a label that changes on the press stays on one line in every frame', async ({ page }) => {
    await openStory(page, 'components-buttongroup--standard');
    const group = page.getByRole('toolbar', { name: 'Actions' });
    const toggle = group.getByRole('button').nth(1);
    await relabel(toggle, 'Play');
    // As a toggle's: "Play" to "Pause" once the press ends, while the widths still settle.
    await toggle.evaluate((el) => {
      const text = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode()!;
      const seen = { lines: 0, held: 0 };
      (window as unknown as { seen: typeof seen }).seen = seen;
      el.addEventListener('click', () => (text.textContent = 'Pause'));
      const tick = () => {
        const range = document.createRange();
        range.selectNodeContents(text);
        const tops = [...range.getClientRects()].map((rect) => Math.round(rect.top));
        seen.lines = Math.max(seen.lines, new Set(tops).size);
        if (text.textContent === 'Pause' && el.style.flex !== '') seen.held += 1;
        requestAnimationFrame(tick);
      };
      tick();
    });
    const box = (await toggle.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await settle(page);
    await page.mouse.up();
    await settle(page);
    await expect(toggle).toHaveText('Pause');
    const seen = await page.evaluate(
      () => (window as unknown as { seen: { lines: number; held: number } }).seen,
    );
    // The new label showed while the group still held the widths.
    expect(seen.held).toBeGreaterThan(0);
    expect(seen.lines).toBe(1);
  });

  // 2026-12-24: each button kept its own height, so a wrapped one stood taller than the rest.
  test('a wrapped label in a connected group grows every button in its row, and only the row', async ({
    page,
  }) => {
    await openStory(page, 'components-buttongroup--connected-single-selection');
    const group = page.getByRole('radiogroup', { name: 'Calendar view' });
    const radios = group.getByRole('radio');
    const heights = () =>
      radios.evaluateAll((all) => all.map((el) => el.getBoundingClientRect().height));
    expect(await heights()).toEqual([40, 40, 40, 40]);
    // In a taller group the buttons keep their height, in the middle.
    await group.evaluate((el) => (el.style.height = '100px'));
    expect(await heights()).toEqual([40, 40, 40, 40]);
    const [outer, inner] = [(await group.boundingBox())!, (await radios.first().boundingBox())!];
    expect(inner.y - outer.y).toBeCloseTo(30, 0);
    await group.evaluate((el) => el.removeAttribute('style'));
    // 200% text in a narrow column.
    await page.addStyleTag({ content: 'html { font-size: 32px; }' });
    await page.getByTestId('connected').evaluate((el) => (el.style.width = '320px'));
    await relabel(radios.nth(2), 'Whole month');
    expect((await labelLines(group))[2]).toBeGreaterThan(1);
    const [first, ...others] = await heights();
    expect(first).toBeGreaterThan(40);
    for (const height of others) expect(height).toBeCloseTo(first!, 1);
  });

  // An app's `h-full` buttons fill a group with a height of its own; the others keep theirs, also
  // where a flex row stretches the group. `cn()` puts the app's class in place of `h-auto`.
  test('full-height buttons fill a connected group, and the others keep their height', async ({
    page,
  }) => {
    await openStory(page, 'components-buttongroup--connected-single-selection');
    const group = page.getByRole('radiogroup', { name: 'Calendar view' });
    const radios = group.getByRole('radio');
    const heights = () =>
      radios.evaluateAll((all) => all.map((el) => el.getBoundingClientRect().height));
    const swap = (from: string, to: string) =>
      radios.evaluateAll(
        (all, [before, after]) => all.forEach((el) => el.classList.replace(before!, after!)),
        [from, to],
      );
    await group.evaluate((el) => {
      Object.assign(el.parentElement!.style, {
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'stretch',
        height: '100px',
      });
    });
    expect((await group.boundingBox())!.height).toBe(100);
    expect(await heights()).toEqual([40, 40, 40, 40]);
    const [outer, inner] = [(await group.boundingBox())!, (await radios.first().boundingBox())!];
    expect(inner.y - outer.y).toBeCloseTo(30, 0);
    await group.evaluate((el) => {
      el.parentElement!.removeAttribute('style');
      el.style.height = '56px';
    });
    expect(await heights()).toEqual([40, 40, 40, 40]);
    for (const full of ['h-full', 'size-full']) {
      await swap('h-auto', full);
      expect(await heights()).toEqual([56, 56, 56, 56]);
      await swap(full, 'h-auto');
    }
    // Every way to write it, and not what only limits a height. An app's `content-*` wins.
    const row = () => group.evaluate((el) => getComputedStyle(el).alignContent);
    for (const [name, value] of [
      ['md:h-full', 'stretch'],
      ['h-full!', 'stretch'],
      ['min-h-full', 'stretch'],
      ['max-h-full', 'center'],
      ['h-12', 'center'],
    ] as const) {
      await swap('h-auto', name);
      expect([name, await row()]).toEqual([name, value]);
      await swap(name, 'h-auto');
    }
    await swap('h-auto', 'h-full');
    await group.evaluate((el) => {
      el.classList.remove('content-center');
      el.style.alignContent = 'start';
    });
    expect(await row()).toBe('start');
  });

  // Their tooltips add no element around them, so the group sees them as its own children.
  test('full-height icon buttons fill a connected group too', async ({ page }) => {
    await openStory(page, 'components-buttongroup--content-sized');
    const group = page.getByRole('toolbar', { name: 'Reply with icons' });
    await group.evaluate((el) => (el.style.height = '56px'));
    const heights = () =>
      group
        .getByRole('button')
        .evaluateAll((all) => all.map((el) => el.getBoundingClientRect().height));
    expect(await heights()).toEqual([40, 40, 40]);
    await group
      .getByRole('button')
      .first()
      .evaluate((el) => {
        // The classes of an icon button with an app's height.
        el.classList.remove(
          'min-h-[var(--m3-icon-button-height)]',
          'self-stretch',
          'in-data-pinned:self-center',
        );
        el.classList.replace('h-auto', 'h-full');
      });
    expect(await heights()).toEqual([56, 56, 56]);
  });

  test('a wrapped label in a connected group grows the icon buttons too', async ({ page }) => {
    await openStory(page, 'components-buttongroup--content-sized');
    const group = page.getByRole('toolbar', { name: 'Reply with icons' });
    const heights = () =>
      group
        .getByRole('button')
        .evaluateAll((all) => all.map((el) => el.getBoundingClientRect().height));
    expect(await heights()).toEqual([40, 40, 40]);
    await page.addStyleTag({ content: 'html { font-size: 32px; }' });
    await page.getByTestId('content-sized').evaluate((el) => (el.style.width = '360px'));
    expect((await labelLines(group))[2]).toBeGreaterThan(1);
    const [star, edit, later] = await heights();
    expect(later).toBeGreaterThan(40);
    expect(star).toBeCloseTo(later!, 1);
    expect(edit).toBeCloseTo(later!, 1);
  });
});

test.describe('ButtonGroup standard', () => {
  test('spaces its buttons by size: 18, 12, then 8px', async ({ page }) => {
    await openStory(page, 'components-buttongroup--sizes');
    const gaps = await Promise.all(
      ['xs', 'sm', 'md', 'lg', 'xl'].map((size) =>
        page
          .getByRole('toolbar', { name: `Standard ${size}` })
          .evaluate((el) => getComputedStyle(el).columnGap),
      ),
    );
    expect(gaps).toEqual(['18px', '12px', '8px', '8px', '8px']);
  });

  test('arrow keys move between buttons without a selection mode', async ({ page }) => {
    await openStory(page, 'components-buttongroup--standard');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Create' })).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('button', { name: 'Share' })).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('button', { name: 'Create' })).toBeFocused();
  });
});

test.describe('ButtonGroup connected', () => {
  test('a pressed button changes shape only: no button changes width', async ({ page }) => {
    await openStory(page, 'components-buttongroup--connected-single-selection');
    const radios = page.getByRole('radio');
    const before = await Promise.all((await radios.all()).map(width));
    const day = page.getByRole('radio', { name: 'Day' });
    const box = (await day.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await settle(page);
    expect((await radii(day)).topRight).toBe('4px');
    expect(await Promise.all((await radios.all()).map(width))).toEqual(before);
    await page.mouse.up();
  });

  test('spans its container, and XS / S icon buttons stay 48px wide', async ({ page }) => {
    await openStory(page, 'components-buttongroup--connected-single-selection');
    expect(await width(page.getByRole('radiogroup'))).toBe(480);
    await openStory(page, 'components-buttongroup--connected-multiple-selection');
    for (const button of await page.getByTestId('format').getByRole('button').all()) {
      expect(await width(button)).toBeGreaterThanOrEqual(48);
    }
  });

  test('inner corners grow with size, and square groups square the outer corners', async ({
    page,
  }) => {
    await openStory(page, 'components-buttongroup--sizes');
    const inner = { xs: '4px', sm: '8px', md: '8px', lg: '16px', xl: '20px' };
    for (const [size, corner] of Object.entries(inner)) {
      const round = page.getByRole('toolbar', { name: `Connected round ${size}` });
      const square = page.getByRole('toolbar', { name: `Connected square ${size}` });
      const roundFirst = await radii(round.getByRole('button').first());
      expect(roundFirst.topRight).toBe(corner);
      expect(roundFirst.topLeft).not.toBe(corner);
      expect(await radii(square.getByRole('button').first())).toEqual({
        topLeft: corner,
        topRight: corner,
        bottomLeft: corner,
        bottomRight: corner,
      });
    }
  });

  test('inner corners are small, outer corners full, and selected buttons become full', async ({
    page,
  }) => {
    await openStory(page, 'components-buttongroup--connected-single-selection');
    const day = page.getByRole('radio', { name: 'Day' });
    const week = page.getByRole('radio', { name: 'Week' });
    const year = page.getByRole('radio', { name: 'Year' });

    expect(await radii(day)).toEqual({
      topLeft: '20px',
      bottomLeft: '20px',
      topRight: '8px',
      bottomRight: '8px',
    });
    expect(await radii(year)).toMatchObject({ topLeft: '8px', topRight: '20px' });
    // "Week" is selected: all corners full.
    expect(await radii(week)).toEqual({
      topLeft: '20px',
      topRight: '20px',
      bottomLeft: '20px',
      bottomRight: '20px',
    });

    await day.click();
    await page.mouse.move(0, 0);
    await settle(page);
    await expect(day).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('selection')).toHaveText('day');
    expect((await radii(day)).topRight).toBe('20px');
    expect((await radii(week)).topRight).toBe('8px');
  });

  test('outer corners follow the reading direction in RTL', async ({ page }) => {
    await openStory(page, 'components-buttongroup--connected-single-selection', { dir: 'rtl' });
    const day = page.getByRole('radio', { name: 'Day' });
    expect(await radii(day)).toMatchObject({ topRight: '20px', topLeft: '8px' });
  });

  test('arrow keys move between options and select them, and the selection is announced', async ({
    page,
  }) => {
    await openStory(page, 'components-buttongroup--connected-single-selection');
    // Tab enters at the selected option; the arrows move and select (APG radio group).
    await page.keyboard.press('Tab');
    await expect(page.getByRole('radio', { name: 'Week' })).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', { name: 'Month' })).toBeFocused();
    await expect(page.getByTestId('selection')).toHaveText('month');
    await expect(page.getByRole('radiogroup', { name: 'Calendar view' })).toBeVisible();
  });

  test('multiple selection with icon buttons', async ({ page }) => {
    await openStory(page, 'components-buttongroup--connected-multiple-selection');
    const italic = page.getByRole('button', { name: 'Italic' });
    await italic.click();
    await expect(italic).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'Bold' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.mouse.move(0, 0);
    await settle(page);
    await expect(page.getByTestId('format')).toHaveScreenshot('connected-multiple.png');
  });
});

test.describe('ButtonGroup layout safety', () => {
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
    for (const connected of [false, true]) {
      for (const dir of ['ltr', 'rtl'] as const) {
        test(`${override} · ${connected ? 'connected' : 'standard'} · ${dir}`, async ({ page }) => {
          await openStory(
            page,
            'components-buttongroup--layout-override',
            { dir },
            { override, connected, transformedAncestor: override === 'transform' },
          );
          const group = page.getByTestId('target');
          const buttons = group.getByRole('button');
          await expect(buttons).toHaveCount(3);
          for (const button of await buttons.all()) {
            expect(await button.evaluate((el) => (el as HTMLElement).offsetHeight)).toBe(40);
          }
          const gap = await group.evaluate((el) => getComputedStyle(el).columnGap);
          expect(gap).toBe(connected ? '2px' : '12px');
          await buttons.first().click();
          await expect(page.getByTestId('count')).toHaveText('Pressed 1');
        });
      }
    }
  }
});

test.describe('ButtonGroup spec fixes (2026-10-13)', () => {
  test('connected buttons share the width equally', async ({ page }) => {
    await openStory(page, 'components-buttongroup--connected-single-selection');
    const widths = await Promise.all((await page.getByRole('radio').all()).map(width));
    // 480px, 3 × 2px gaps, four buttons.
    for (const w of widths) expect(Math.abs(w - (480 - 6) / 4)).toBeLessThan(0.5);
  });

  test('an XS connected press tightens the inner corners to 2px', async ({ page }) => {
    await openStory(page, 'components-buttongroup--connected-multiple-selection');
    const italic = page.getByRole('button', { name: 'Italic' });
    expect((await radii(italic)).topLeft).toBe('4px');
    const box = (await italic.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await settle(page);
    expect(await radii(italic)).toEqual({
      topLeft: '2px',
      topRight: '2px',
      bottomLeft: '2px',
      bottomRight: '2px',
    });
    await page.mouse.up();
  });

  test('under reduced motion a press changes no widths', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openStory(page, 'components-buttongroup--standard');
    const buttons = await page.getByRole('toolbar').getByRole('button').all();
    const before = await Promise.all(buttons.map(width));
    const box = (await buttons[1]!.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await expect(buttons[1]!).toHaveAttribute('data-pressed', 'true');
    await settle(page);
    expect(await Promise.all(buttons.map(width))).toEqual(before);
    await page.mouse.up();
  });

  test('a group variant reaches its icon buttons', async ({ page }) => {
    await openStory(page, 'components-buttongroup--sizes');
    const group = page.getByRole('toolbar', { name: 'Standard sm' });
    const [copy, search] = await Promise.all([
      group
        .getByRole('button', { name: 'One' })
        .evaluate((el) => getComputedStyle(el).backgroundColor),
      group
        .getByRole('button', { name: 'Search' })
        .evaluate((el) => getComputedStyle(el).backgroundColor),
    ]);
    expect(search).toBe(copy);
  });
});

test.describe('ButtonGroup overflow', () => {
  const shown = (group: Locator) =>
    group.evaluate((el) =>
      [...el.children]
        .filter((child) => getComputedStyle(child).display !== 'none')
        .map((child) => child.getAttribute('aria-label') ?? child.textContent),
    );

  test('folds the trailing buttons that do not fit, and brings them back with room', async ({
    page,
  }) => {
    await openStory(page, 'components-buttongroup--overflow', {}, { width: '320' });
    const group = page.getByTestId('standard');
    expect(await shown(group)).toEqual(['Reply', 'Forward', 'More options']);
    // The indicator sits within the group, the gap after the last button.
    const more = group.getByRole('button', { name: 'More options' });
    const groupBox = (await group.boundingBox())!;
    const moreBox = (await more.boundingBox())!;
    expect(moreBox.x + moreBox.width).toBeLessThanOrEqual(groupBox.x + groupBox.width + 0.5);

    await openStory(page, 'components-buttongroup--overflow', {}, { width: '720' });
    expect(await shown(page.getByTestId('standard'))).toEqual([
      'Reply',
      'Forward',
      'Star',
      'Archive',
      'Delete',
    ]);

    // Resizing re-measures.
    await openStory(page, 'components-buttongroup--overflow', {}, { width: '720' });
    await page.getByTestId('overflow').evaluate((el) => (el.style.width = '200px'));
    await expect.poll(() => shown(page.getByTestId('standard'))).toEqual(['Reply', 'More options']);
  });

  test('the menu holds the folded buttons: only toggles are checkable, actions stay plain', async ({
    page,
  }) => {
    await openStory(page, 'components-buttongroup--overflow', {}, { width: '320' });
    const group = page.getByTestId('standard');
    await group.getByRole('button', { name: 'More options' }).click();
    const menu = page.getByRole('menu');
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitemcheckbox')).toHaveText(['Star']);
    await expect(menu.getByRole('menuitem')).toHaveText(['Archive', 'Delete']);
    for (const name of ['Archive', 'Delete']) {
      await expect(menu.getByRole('menuitem', { name })).not.toHaveAttribute('aria-checked');
    }
    await expect(menu.getByRole('menuitem', { name: 'Delete' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    const star = menu.getByRole('menuitemcheckbox', { name: 'Star' });
    await expect(star).toHaveAttribute('aria-checked', 'false');
    await star.click();
    // A toggle keeps the menu open and shows its new state.
    await expect(star).toHaveAttribute('aria-checked', 'true');
    // An action runs its button and closes the menu, with no checked state.
    await menu.getByRole('menuitem', { name: 'Archive' }).click();
    await expect(page.getByTestId('last')).toContainText('Last: archive');
    await expect(menu).toBeHidden();
  });

  // Re-audit 2026-10-15: after a mouse choice, focus dropped to <body> in both groups.
  test('a choice made with the mouse returns focus to the indicator', async ({ page }) => {
    await openStory(page, 'components-buttongroup--overflow', {}, { width: '200' });
    for (const id of ['standard', 'connected']) {
      const more = page.getByTestId(id).getByRole('button', { name: 'More options' });
      await more.click();
      const menu = page.getByRole('menu');
      await expect(menu).toBeVisible();
      await menu.getByRole('menuitem').or(menu.getByRole('menuitemradio')).first().click();
      await expect(menu).toBeHidden();
      await expect(more, id).toBeFocused();
    }
  });

  test('keyboard: arrows reach the indicator, Enter opens the menu, a choice selects', async ({
    page,
  }) => {
    await openStory(page, 'components-buttongroup--overflow', {}, { width: '200' });
    const connected = page.getByTestId('connected');
    expect((await shown(connected)).length).toBeLessThan(5);
    const more = connected.getByRole('button', { name: 'More options' });
    // The indicator takes the trailing corners.
    const r = await radii(more);
    expect(r.topRight).toBe('20px');
    await more.focus();
    await page.keyboard.press('Enter');
    const menu = page.getByRole('menu');
    await expect(menu).toBeVisible();
    await menu.getByRole('menuitemradio', { name: 'Year' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('last')).toContainText('View: year');
  });

  test('mirrors in RTL: the indicator is at the trailing (left) end', async ({ page }) => {
    await openStory(page, 'components-buttongroup--overflow', { dir: 'rtl' }, { width: '320' });
    const group = page.getByTestId('standard');
    const more = (await group.getByRole('button', { name: 'More options' }).boundingBox())!;
    const reply = (await group.getByRole('button', { name: 'Reply' }).boundingBox())!;
    expect(more.x).toBeLessThan(reply.x);
  });
});

test.describe('ButtonGroup press expansion, frame by frame (2026-10-14)', () => {
  interface Frame {
    /** The frame's `performance.now()`. */
    time: number;
    /** Each item's layout width (`offsetWidth`, no transforms). */
    widths: number[];
    /** Each item's space before and after its content, in layout px (2026-10-15). */
    gaps: [number, number][];
    /** Whether the group still sizes any item inline. */
    pinned: boolean;
  }
  interface Recording {
    frames: Frame[];
    running: boolean;
  }

  /** Samples the group's items on every animation frame until `stop()`. */
  async function recordFrames(page: Page, group: Locator) {
    await group.evaluate((el) => {
      const items = [...el.children] as HTMLElement[];
      const state: Recording = { frames: [], running: true };
      const sample = () => {
        state.frames.push({
          time: performance.now(),
          widths: items.map((item) => item.offsetWidth),
          // What's painted: the icons and the text, wherever they overflow their wrappers.
          gaps: items.map((item) => {
            const box = item.getBoundingClientRect();
            const rects = [...item.querySelectorAll('svg')].map((icon) =>
              icon.getBoundingClientRect(),
            );
            const walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
              if (!node.textContent?.trim()) continue;
              const range = document.createRange();
              range.selectNodeContents(node);
              rects.push(range.getBoundingClientRect());
            }
            const left = Math.min(...rects.map((rect) => rect.left));
            const right = Math.max(...rects.map((rect) => rect.right));
            const scale = item.offsetWidth / box.width;
            return [(left - box.left) * scale, (box.right - right) * scale];
          }),
          pinned: items.some((item) => item.style.flex !== ''),
        });
        if (state.running) requestAnimationFrame(sample);
      };
      sample();
      (window as unknown as { widthRecording: Recording }).widthRecording = state;
    });
    return {
      stop: () =>
        page.evaluate(() => {
          const state = (window as unknown as { widthRecording: Recording }).widthRecording;
          state.running = false;
          return state.frames;
        }),
    };
  }

  /**
   * Presses `press` in `group`, holds, releases and lets it settle, checking every frame:
   * widths only move between rest and the bump, each item's content stays centred and inside
   * it, and the group lets go of its sizing only once the release has settled.
   */
  async function checkPress(page: Page, group: Locator, press: string, equalWidths = false) {
    const items = await group.evaluate((el) =>
      ([...el.children] as HTMLElement[]).map((item) => ({
        name: item.getAttribute('aria-label') ?? item.textContent,
        rest: item.offsetWidth,
        // The hook's compression limit: half the space around the content, unscaled.
        limit:
          (item.offsetWidth -
            (item.firstElementChild!.getBoundingClientRect().width * item.offsetWidth) /
              item.getBoundingClientRect().width) /
          2,
      })),
    );
    const rest = items.map((item) => item.rest);
    if (equalWidths) {
      // The story's three labelled buttons share the width equally.
      for (const item of items.slice(0, 3)) {
        expect(Math.abs(item.rest - rest[0]!)).toBeLessThanOrEqual(1);
      }
    }
    const index = items.findIndex((item) => item.name === press);
    const bump = 0.15 * rest[index]!;
    // The fast spatial spring overshoots its target a little in the expressive scheme.
    const overshoot = bump / 4 + 1;
    // The release's spring, in ms (a minified stylesheet writes it in seconds).
    const spring = await group.evaluate((el) => {
      const value = getComputedStyle(el.firstElementChild!)
        .getPropertyValue('--md-sys-motion-spring-spatial-fast-duration')
        .trim();
      return Number.parseFloat(value) * (value.endsWith('ms') ? 1 : 1000);
    });
    expect(spring).toBeGreaterThan(100);

    const recorder = await recordFrames(page, group);
    const box = (await group.getByRole('button', { name: press, exact: true }).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(600);
    const releasedAt = await page.evaluate(() => performance.now());
    await page.mouse.up();
    await page.waitForTimeout(1200);
    const frames = await recorder.stop();

    // The press bumped the item.
    expect(Math.max(...frames.map((frame) => frame.widths[index]!))).toBeGreaterThan(
      rest[index]! + bump / 2,
    );
    for (const [n, { widths, gaps }] of frames.entries()) {
      for (const [i, item] of items.entries()) {
        const where = `frame ${n}, ${item.name}: ${widths.join(' / ')}`;
        const floor = Math.abs(i - index) === 1 ? item.rest - item.limit : item.rest;
        const ceiling = i === index ? item.rest + bump : item.rest;
        expect(widths[i]!, where).toBeGreaterThanOrEqual(Math.floor(floor - overshoot));
        expect(widths[i]!, where).toBeLessThanOrEqual(Math.ceil(ceiling + overshoot));
        // A compressed item gives up the space around its content equally on both sides, and
        // never more than that space (Compose's compression limit).
        const [before, after] = gaps[i]!;
        const space = `${where}, space around the content ${before.toFixed(2)} | ${after.toFixed(2)}`;
        expect(Math.abs(before - after), space).toBeLessThanOrEqual(1);
        expect(Math.min(before, after), space).toBeGreaterThanOrEqual(0);
      }
    }

    // The group lets go of its inline sizing only once the release has settled at rest, so
    // nothing jumps then, and the items stay exactly at rest afterwards.
    const lastPinned = frames.findLastIndex((frame) => frame.pinned);
    expect(lastPinned).toBeGreaterThan(0);
    expect(lastPinned).toBeLessThan(frames.length - 5);
    const [before, after] = [frames[lastPinned]!, frames[lastPinned + 1]!];
    expect(after.time - releasedAt).toBeGreaterThanOrEqual(spring);
    // The frame painted just before (a starved runner may paint none for a while).
    if (after.time - before.time < 50) {
      for (const [i, width] of before.widths.entries()) {
        expect(Math.abs(width - rest[i]!), `last pinned frame, item ${i}`).toBeLessThanOrEqual(1);
      }
    }
    for (const { widths } of frames.slice(lastPinned + 1)) expect(widths).toEqual(rest);
  }

  const connected = { variant: 'connected', expandedRatio: '0.15' };
  for (const [label, args, press, layout] of [
    ['standard', {}, 'Share', {}],
    ['connected, equal widths', connected, 'Share', {}],
    ['connected, equal widths · rtl', connected, 'Share', { rtl: true }],
    // The group's width comes from its items', so pinning only the moving ones would change it.
    ['connected, sized by its content', connected, 'Create', { fit: true }],
    // Layout widths, not the scaled boxes.
    ['connected, in a scaled container', connected, 'Share', { fit: true, scale: '0.8' }],
  ] as const) {
    test(`${label}: widths only move between rest and the bump`, async ({ page }) => {
      const rtl = 'rtl' in layout;
      await openStory(page, 'components-buttongroup--standard', rtl ? { dir: 'rtl' } : {}, args);
      await page.locator('#storybook-root').evaluate(
        (root, { fit, scale }) => {
          if (scale) root.style.scale = scale;
          if (fit)
            (root.querySelector('[role="toolbar"]') as HTMLElement).style.width = 'fit-content';
        },
        { fit: 'fit' in layout, scale: 'scale' in layout ? layout.scale : undefined },
      );
      const group = page.getByRole('toolbar', { name: 'Actions' });
      await checkPress(page, group, press, label.includes('equal widths'));
    });
  }

  // An end button takes all its growth from its one neighbour, up to that neighbour's limit.
  for (const size of ['xs', 'sm', 'md', 'lg', 'xl']) {
    test(`standard ${size}: the compressed neighbour keeps its content centred`, async ({
      page,
    }) => {
      await openStory(page, 'components-buttongroup--sizes');
      await checkPress(page, page.getByRole('toolbar', { name: `Standard ${size}` }), 'One');
    });
  }
});

test.describe('ButtonGroup connected, sized by its content (2026-10-15)', () => {
  interface Item {
    name: string;
    /** Layout width. */
    width: number;
    /** The painted content's space before and after it. */
    before: number;
    after: number;
    /** The item's own space at each side (padding and border). */
    padding: number;
    /** Its natural width: the content and its padding, or its minimum width if larger. */
    natural: number;
  }

  const measureItems = (group: Locator) =>
    group.evaluate((el): Item[] =>
      ([...el.children] as HTMLElement[]).map((item) => {
        const style = getComputedStyle(item);
        const box = item.getBoundingClientRect();
        const rects = [...item.querySelectorAll('svg')].map((icon) => icon.getBoundingClientRect());
        const walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          if (!node.textContent?.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          rects.push(range.getBoundingClientRect());
        }
        const left = Math.min(...rects.map((rect) => rect.left));
        const right = Math.max(...rects.map((rect) => rect.right));
        const padding =
          Number.parseFloat(style.paddingInlineStart) +
          Number.parseFloat(style.borderInlineStartWidth);
        return {
          name: item.getAttribute('aria-label') ?? item.textContent ?? '',
          width: box.width,
          before: left - box.left,
          after: box.right - right,
          padding,
          natural: Math.max(Number.parseFloat(style.minWidth) || 0, right - left + 2 * padding),
        };
      }),
    );

  const groups = [
    ...['xs', 'sm', 'md', 'lg', 'xl'].map((size) => `Reply ${size}`),
    'Reply with icons',
  ];
  for (const dir of ['ltr', 'rtl'] as const) {
    for (const name of groups) {
      test(`${name} · ${dir}: every item takes the widest natural width, with full padding`, async ({
        page,
      }) => {
        await openStory(page, 'components-buttongroup--content-sized', { dir });
        const items = await measureItems(page.locator(`[aria-label="${name}"]`));
        const widest = Math.max(...items.map((item) => item.natural));
        for (const item of items) {
          const where = `${item.name}: ${items.map((i) => i.width.toFixed(2)).join(' / ')}, widest natural ${widest.toFixed(2)}`;
          expect(Math.abs(item.width - widest), where).toBeLessThanOrEqual(1);
          // Centred, and never inside its padding.
          expect(Math.abs(item.before - item.after), where).toBeLessThanOrEqual(1);
          expect(Math.min(item.before, item.after), where).toBeGreaterThanOrEqual(item.padding - 1);
        }
        // The widest label rests with exactly its padding around it.
        const longest = items.reduce((a, b) => (b.natural > a.natural ? b : a));
        if (longest.padding > 0) {
          expect(Math.abs(longest.before - longest.padding)).toBeLessThanOrEqual(1);
          expect(Math.abs(longest.after - longest.padding)).toBeLessThanOrEqual(1);
        }
      });
    }
  }

  test('with too little room, no button shrinks below its natural width', async ({ page }) => {
    await openStory(page, 'components-buttongroup--content-sized');
    const items = await measureItems(page.locator('[aria-label="Reply, too little room"]'));
    for (const item of items) {
      expect(item.width, item.name).toBeGreaterThanOrEqual(item.natural - 1);
      expect(Math.min(item.before, item.after), item.name).toBeGreaterThanOrEqual(item.padding - 1);
    }
  });

  test('a group with a definite width still shares it equally', async ({ page }) => {
    await openStory(page, 'components-buttongroup--content-sized');
    const items = await measureItems(page.getByRole('radiogroup', { name: 'Reply, fixed width' }));
    // 480px, 2 × 2px gaps, three buttons.
    for (const item of items) expect(Math.abs(item.width - (480 - 4) / 3)).toBeLessThan(0.5);
  });
});
