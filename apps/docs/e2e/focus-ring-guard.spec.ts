import { expect, test } from '@playwright/test';
import { allStoryIds } from './catalog-stories';

/**
 * In every story, the keyboard focus ring of each focusable element keeps at least 2px of its
 * thickness on every side (WCAG 2.4.13's least thickness): a scroller or another ancestor that
 * clips its overflow mustn't cut it away. A ring drawn inside (`focus-ring-inset`) can't be cut;
 * one outside needs room. Found by this check (2026-11-10): the first carousel item's ring was
 * cut on its whole start side.
 *
 * Elements partly scrolled out of their scroller are skipped (scrolling them in is the
 * browser's job), as are the layout-override stories, whose classes clip on purpose.
 */

/** Stories left out, with the reason. */
const SKIPPED = /benchmark|layout-override|positioner-override/;

/** The least part of the ring's thickness that must show, px. */
const LEAST_THICKNESS = 2;

/** Focusable elements that show focus another way than a ring, by what they are. */
const OWN_INDICATOR = [
  // A field's text box: M3 thickens and colours its indicator or outline instead.
  '[data-field-state] *',
  // The time picker's typed hour and minute: text boxes too, whose border thickens and colours.
  '[data-tokens~="md-comp-time-picker"][data-mode="input"] input',
  // The options' list, which hands focus to an option on the first arrow key; opened by the
  // keyboard, it's on one from the start.
  '[role="listbox"]',
].join(', ');

for (const id of allStoryIds.filter((story) => !SKIPPED.test(story))) {
  test(`focus rings keep their thickness · ${id}`, async ({ page }) => {
    await page.goto(`/iframe.html?id=${id}&viewMode=story`);
    await page
      .locator('#storybook-root > *')
      .first()
      .waitFor({ timeout: 8000 })
      .catch(() => undefined);
    await page.evaluate(() => document.fonts.ready);
    const found = await page.evaluate(
      async ([least, ownIndicator]) => {
        const cut: string[] = [];
        const bare: string[] = [];
        const describe = (element: Element) => {
          const name = (element.getAttribute('aria-label') ?? element.textContent ?? '').trim();
          const kind = element.getAttribute('role') ?? element.localName;
          const at =
            element.closest('[data-tokens]')?.getAttribute('data-tokens') ?? 'no component';
          return `${kind} "${name.slice(0, 40)}" (${at})`;
        };
        const drawn = (element: Element, style = getComputedStyle(element)) =>
          style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0;
        // The whole page: an open dialog or menu lies outside the story's root.
        const focusables = [
          ...document.body.querySelectorAll<HTMLElement>(
            'a[href], button, input, select, textarea, summary, [contenteditable="true"], [tabindex]',
          ),
        ].filter(
          (element) =>
            element.tabIndex >= 0 &&
            !(element as HTMLButtonElement).disabled &&
            !element.closest('[inert], [aria-hidden="true"]') &&
            element.getClientRects().length > 0,
        );
        for (const element of focusables.slice(0, 200)) {
          // What draws the ring: the element, one round it (a field's box) or, for a control whose
          // input is out of sight, one beside it in the same component.
          const beside = element.closest('[data-tokens], label');
          const around: Element[] = [element];
          for (let up = element.parentElement; up && up !== document.body; up = up.parentElement)
            around.push(up);
          if (beside) around.push(...beside.querySelectorAll('*'));
          // Outlines drawn already aren't its ring, unless it had focus from the start or they're
          // round it (a search pill keeps its ring while focus moves among what it holds).
          const focused = document.activeElement === element;
          const before = new Set(
            around.filter(
              (part) => !focused && drawn(part) && (part === element || !part.contains(element)),
            ),
          );
          // Keyboard modality, so React Aria and `:focus-visible` show the ring. (A dialog's focus
          // scope moves focus on it too.)
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
          element.focus({ preventScroll: true });
          const own = (part: Element) => getComputedStyle(part).outlineStyle !== 'auto';
          // A few frames for it to be drawn, more where an overlay is still taking its place.
          let rings: Element[] = [];
          for (let frame = 0; frame < 30 && !rings.some(own); frame += 1) {
            await new Promise((resolve) => requestAnimationFrame(resolve));
            if (document.activeElement !== element) break;
            // The ring focus left behind is gone by the next frame.
            if (frame > 0) rings = around.filter((part) => drawn(part) && !before.has(part));
          }
          if (document.activeElement !== element) continue;
          // The browser's own ring is a plain element's of the story, never a component's.
          const ringed = rings.find(own);
          if (!ringed) {
            const plain = rings.length > 0 && !element.closest('[data-tokens]');
            if (!plain && !element.matches(ownIndicator))
              bare.push(`${describe(element)} shows no ring`);
            continue;
          }
          const style = getComputedStyle(ringed);
          if (parseFloat(style.outlineWidth) < least) {
            bare.push(`${describe(element)} shows a ring of ${style.outlineWidth}`);
            continue;
          }
          const thickness = parseFloat(style.outlineWidth);
          const outside = parseFloat(style.outlineOffset) + thickness;
          if (outside <= 0) continue;
          const box = ringed.getBoundingClientRect();
          for (let clip = ringed.parentElement; clip && clip !== document.body;) {
            const clipStyle = getComputedStyle(clip);
            if (clipStyle.overflowX === 'visible' && clipStyle.overflowY === 'visible') {
              clip = clip.parentElement;
              continue;
            }
            const outer = clip.getBoundingClientRect();
            const left = outer.left + clip.clientLeft;
            const top = outer.top + clip.clientTop;
            const right = left + clip.clientWidth;
            const bottom = top + clip.clientHeight;
            // Partly scrolled out: not this check's concern.
            if (box.left < left - 0.5 || box.right > right + 0.5) break;
            if (box.top < top - 0.5 || box.bottom > bottom + 0.5) break;
            const lost = Math.max(
              left - (box.left - outside),
              box.right + outside - right,
              top - (box.top - outside),
              box.bottom + outside - bottom,
            );
            if (lost > thickness - least + 0.5) {
              cut.push(
                `${describe(element)} loses ${lost.toFixed(1)}px of its ${thickness}px ring`,
              );
            }
            break;
          }
        }
        return { cut: [...new Set(cut)], bare: [...new Set(bare)] };
      },
      [LEAST_THICKNESS, OWN_INDICATOR] as const,
    );
    expect(found.bare, 'no ring').toEqual([]);
    expect(found.cut, 'a cut ring').toEqual([]);
  });
}
