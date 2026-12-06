# Plan: CheckboxIndicator, the checkbox's box drawn alone (`@windmorph/react`)

Status: **approved 2026-12-06; built 2026-12-06**. Options taken: a new flat export, `CheckboxIndicator` (the box alone, no input, `aria-hidden`), with `checked`, `indeterminate`, `disabled`, `invalid`, `className`, `classNames` (`box`, `icon`), `style`, `ref` and the span's DOM attributes; `excludeFromTabOrder` is **not** passed through to `Checkbox`.

## Goal

An app asked for M3's checkbox box as a drawing only. Where a larger element is itself the checkbox (a row of a list in selection mode, where each row carries the checked state and the list is one Tab stop, or a card that is a checkbox), the row needs the box to show its state, but `Checkbox` always renders a native input, which takes focus and is announced as a second checkbox. The box (`CheckboxBox`, `checkbox/checkbox-box.tsx`) already exists for list items that are checkboxes, but it is internal and styled from a `group/control` ancestor's state attributes, so an app can't use it.

## Sources (fetched 2026-12-06)

| Source | What it says |
|---|---|
| Compose `Checkbox.kt` (`androidx.compose.material3`) | `onCheckedChange`: "called when this checkbox is clicked. If `null`, then this checkbox will not be interactable, unless something else handles its input events and updates its state." The toggleable-row pattern draws a passive `Checkbox` inside a row that owns the semantics |
| Mantine `Checkbox.Indicator` (mantine.dev/core/checkbox) | "does not have any semantic meaning, it's just a visual representation of checkbox state", "useful in cards based on buttons, trees, etc.", and "should not be used as a replacement for the `Checkbox` component"; it takes `checked`, `indeterminate` and `disabled` |
| The core's `SelectionControl` | Already calls the drawn part "the drawn indicator (box, ring, track), hidden from assistive tech" (its `indicator` prop) |
| WAI-ARIA APG, Checkbox and Listbox patterns | A custom checkbox is an element with `role="checkbox"` and `aria-checked`; a multi-select list box is one Tab stop whose options carry `aria-selected`, with focus moved by the arrow keys |
| The core's `public-api-names.test.ts` | Fails on React Aria's `excludeFromTabOrder` in any component's props (the 2026-10-17 naming round) |

## Decisions

| # | Decision | Value |
|---|---|---|
| 1 | Shape | A presentational component, not a `Checkbox` mode: the control around it owns the role, the name, the state, the keys and the state layer, so a second input or a second state would only compete with it |
| 2 | Name | **`CheckboxIndicator`**: the library's own word for the drawn part (`SelectionControl`'s `indicator`) and Mantine's `Checkbox.Indicator` for the same thing. Not `CheckboxBox` (the internal module's name, which reads as a stutter) and not `CheckboxMark` (`mark` is already the check and dash strokes' slot) |
| 3 | Props | `checked`, `indeterminate` (wins over `checked`, as `Checkbox`'s dash does), `disabled`, `invalid`, `className` and `style` on the root, `classNames` with `Checkbox`'s own `box` and `icon` keys, `ref`, `id` and the span's DOM attributes. No `density` (it changes only the state layer, which the indicator doesn't draw) and no hover, focus or press states (the outer control's state layer shows them, as a checkbox list item's does) |
| 4 | Structure | A root `<span aria-hidden="true">` that is the box's `group/control` ancestor and carries `data-checked`, `data-indeterminate`, `data-invalid` and `data-disabled` (the same attributes `Checkbox` sets), with the shared `CheckboxBox` inside: one drawing for `Checkbox`, the list's checkbox items and this |
| 5 | Tokens | The checkbox's own (`--md-comp-checkbox-*`): the root joins `data-tokens="md-comp-checkbox"` (an app's own sets merged in), and the box carries it as before. No new tokens |
| 6 | Server rendering | No hooks and no `"use client"`: a server component can render it |
| 7 | `excludeFromTabOrder` | **Not added.** The name is React Aria's, which the API rules forbid, and a checkbox input that isn't a tab stop is still announced as its own checkbox inside a row that is one. The comment in `Checkbox.tsx` that pointed to `tabIndex={-1}` was wrong (`Checkbox` takes no `tabIndex`); it now points here |
| 8 | Ancestors | The box's state classes read the nearest-or-any `group/control` ancestor, as Tailwind's named groups do; the indicator is its own group, so it draws its own state, but placed inside another checked selection control it would also match that one. It belongs inside an app's own control, never inside a `Checkbox`, `Radio`, `Switch` or a list's control item |

## API

```tsx
<div role="checkbox" aria-checked={selected} tabIndex={0} onClick={toggle} onKeyDown={toggleOnSpace}>
  <CheckboxIndicator checked={selected} />
  Weekly report
</div>
```

## Accessibility

- The indicator is `aria-hidden` and never focusable; the app's control carries `role="checkbox"` and `aria-checked` (or `role="option"` and `aria-selected` in a list box), its name, its keys (Space toggles a checkbox) and its focus indicator.
- Its 18px box is no touch target: the control around it is (at least 48px tall, as a list row is).
- Forced colours and reduced motion follow `Checkbox`'s box exactly (the same classes).

## Tests

- Unit: no input and no tab stop; the state attributes for each prop, the dash winning; `data-tokens` merged; `className` winning through `cn()`, `classNames.box` and `classNames.icon` reaching their parts; `ref`, `id`, `style` and `data-*` on the root; inside a `role="checkbox"` row, one checkbox in the tree and axe clean. The whole-export checks (`public-api-names`, `root-dom-props`, `server-safe-exports`) and the site's coverage tests take it in.
- Storybook `Components/Checkbox/Indicator` (every state, enabled, invalid and disabled) and a row that is the checkbox; Playwright: screenshots in each theme and mode, the 18px box with its 2px outline, the check drawing in as the row is checked, and nothing focusable inside the row; its computed-style baseline.

## Docs site

The Checkbox page: an "Indicator only" example (rows that are checkboxes), the indicator in the API section, and the Accessibility tab's notes on when to use it.
