# Plan: a soft-disabled state on Button and IconButton (`@windmorph/react`)

Status: **approved 2026-12-26, built 2026-12-26.**

## Goal

A disabled button leaves the Tab order and shows no tooltip, so people who use a keyboard or a screen reader never learn that the action exists, or why they can't use it. `softDisabled` is a button that looks disabled and does nothing, but can still be reached and can say why.

## When to use it

| Use | When |
|---|---|
| `disabled` | The action doesn't apply here, and nobody needs to find it |
| `softDisabled`, with visible text named by `aria-describedby` that says why (a tooltip second: a tap doesn't show it, only a long press) | People should find the action and learn what it waits for; or it turns unavailable while it may have focus (the last page of a "Next" button) |
| `pending` | The action was started and is running |

## What others do (read 2026-12-26)

- **Material Web** (its source on GitHub): `softDisabled` on its buttons, icon buttons and chips: "Whether or not the button is 'soft-disabled' (disabled but still focusable). Use this when a button needs increased visibility when disabled." It renders `aria-disabled="true"` without the native attribute, turns the ripple off, and stops the click: its propagation and its default action. Its icon button's link form can't be soft-disabled, and its FAB has no disabled state at all.
- **WAI-ARIA APG**, "Focusability of disabled controls": a disabled control may stay focusable, with `aria-disabled="true"`, where people should find it, such as Copy, Cut and Paste in a toolbar; one they can infer from a control beside it (a grid's "Previous" beside "Next") needn't.

M3's own pages define only the disabled look, so this one has the same look.

## Decisions

| # | Decision | Value |
|---|---|---|
| 1 | Name | `softDisabled`, Material Web's |
| 2 | Where it lives | `ButtonBase`, on what `pending` had (the blocked React Aria hooks, `aria-disabled`, the tab stop). Its type is apart, `ButtonBaseSoftDisabledProps`, so FABs, chips, cards and list items don't inherit it |
| 3 | Look | The disabled one: `data-disabled`, so every disabled rule applies, forced colours (`GrayText`) too. No new tokens |
| 4 | `disabled` too | `disabled` wins, also a `ButtonGroup`'s |
| 5 | Presses | `onPress`, `onClick`, Enter and Space do nothing, and end on the button: a pressable card around it doesn't take them for its own. The app's other handlers still run |
| 6 | Forms | The button stays `type="submit"` and its click is prevented. Enter in a field clicks the form's first submit button, so nothing is sent then either, as with a disabled one, while another submit button and the app's own `requestSubmit()` still work. (A pending button blocks those too, since its form is being sent.) Before the page's script runs, a server-rendered one would still submit, so the server checks what it gets, as always |
| 7 | Links | No `href`, as a disabled link: a middle click, "Open in new tab" and a router's prefetch have no address. It keeps `role="link"` and its tab stop. The app's own link gives way to a plain `<a>`, so focus moves on to it (`useFocusHandOver`, from `Carousel`) |
| 8 | Toggles and groups | The selection stays. Arrow keys reach it in a toolbar and in a group; in a single selection they don't choose it, and Tab still enters at it when it's the chosen one. Folded into a group's overflow menu, it's a disabled item |
| 9 | Triggers | A soft-disabled button in a `MenuTrigger` opens no menu: React Aria's trigger opened it from its own key handler (Enter, Space, the arrows), past the blocked press. A pending one did the same, and is fixed with it. A tooltip still opens, and stays through those keys and a click, until the pointer leaves |
| 10 | Which components | `Button` and `IconButton`, toggles and links included, and so any menu, dialog or tooltip trigger made of them. **Never** the FABs: M3 and Material Web give them no disabled state. **Later**, once an app needs it: chips (Material Web has it, but ours also have a remove button and a set's own arrow keys and selection, which each need the rule) and `SplitButton` (two halves, one menu) |

## Checks

- Unit (`primitives/soft-disabled.test.tsx`): each form of the button; presses, keys, submit, reset, the implicit submission; a pressable parent; tooltip and description; menu triggers; links by `href`, `render` and `LinkProvider`; focus kept as it turns on and off; toolbars, selection groups and the overflow menu; `disabled` wins; axe.
- Browser: the `SoftDisabled` stories' computed styles in every theme, mode and contrast; the look equals `disabled`'s, in forced colours too; the focus ring; the keyboard, a middle click and a form.
