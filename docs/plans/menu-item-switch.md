# Menu: an on/off setting as a checkable item

Status: **approved 2026-12-06, built.** Options taken: decision 1 **B** (Compose's checkable item, drawn as M3's selected item with its check; no switch drawing), decision 2 **item-owned state**, decision 5 **`control="checkbox"` only**, shaped so a later `control="switch"` needs no rename. Decisions 3 and 4 belong to the switch drawing and wait with it (option A, below). A patch release. Asked by an app (0.2.19): a menu that holds actions beside one on/off setting ("Active status" in an account menu).

## The gap

`MenuItem` had no on/off state of its own. An on/off setting in a menu could only be a checkbox item: the menu (or a `MenuGroup`) took `selectionMode="multiple"`, a `Set` of keys for one setting.

The other way an app tried is a `Switch` in `trailingIcon`. That breaks the item:

- `trailingIcon` is rendered inside an `aria-hidden` span (`MenuItemView` in `Menu.tsx`), but the `Switch` inside it holds a real `<input>` that a pointer can still focus: an `aria-hidden` subtree with a focusable element (axe's `aria-hidden-focus`).
- The item and the switch are two controls: a press on the switch toggles it and also runs the item, and the menu closes, since a plain item closes its menu.

`ListItem` solved the same need in lists with `control="switch"` (`docs/plans/list-selection-items.md`).

## The spec (decision 1)

M3's menu guidelines, read on m3.material.io on 2026-12-05 (the guidelines page and the accessibility page both carry it):

> Don't add buttons, switches, or other direct actions into the menu item. Nested elements should only perform one action. Adding multiple actions can break keyboard navigation and screen reader functionality.

And on selection (accessibility page): "By default, menu items change shape and color when selected", "The default color contrast is 3:1 between selected and unselected menu items", "Use multiple visual cues like color, shape, and icons to show that an item is selected". Multi-select menus "stay open until the person dismisses the menu".

Compose's `CheckableDropdownMenuItem(checked, onCheckedChange, …)` (the Material 3 library's checkable menu item, developer.android.com) is documented as "suitable for menu items that represent an on/off setting, behaving like a checkbox or switch within the menu". It draws no switch: it takes the selected colours (`SelectableMenuItemColors`) and an optional `checkedLeadingIcon` and `trailingContent`.

| | What | For | Against |
|---|---|---|---|
| A | `control="switch"` in the core as a flagged extension of M3, as submenus in place were (`menu-in-place-and-container.md`) | One control, one name; the drawn switch is the list's | The spec's words name switches; the core is M3 only |
| **B (built)** | The item-owned state (`checked` / `onCheckedChange`, Compose's checkable item), drawn as M3's selected item with its check; no switch | Within the spec and Compose; fixes the real gap (one toggle beside actions without a group) | The app can't show a switch |
| C | B in the core, and the switch look in Windmorph Pro | The core stays M3 only | Pro can't reach into `MenuItemView`: the core would export a drawing slot, the same feature by another door |
| D | Nothing new: a `MenuGroup selectionMode="multiple"` around the one item | No work | Verbose for one setting; the report's need stays |

**Taken: B.** A stays a future option only (§ Later: the switch), built only with an explicit approval of the deviation from M3.

## API (built)

```tsx
<Menu aria-label="Account">
  <MenuItem key="profile">Profile</MenuItem>
  <MenuItem
    key="active"
    control="checkbox"
    checked={active}
    onCheckedChange={setActive}
    description="Others see when you're online"
  >
    Active status
  </MenuItem>
  <MenuItem key="sign-out">Sign out</MenuItem>
</Menu>
```

| Prop (on `MenuItem`) | Type | |
|---|---|---|
| `control` | `'checkbox'` | Makes the item an on/off setting of its own: `menuitemcheckbox` with `aria-checked`, whatever the menu's or its group's `selectionMode`, drawn as the menu's checked item (the check and the selected fill and corners). Left out, the item is as before. |
| `checked` | `boolean` | On (controlled). |
| `defaultChecked` | `boolean` | On at first (uncontrolled). Like a menu's uncontrolled `defaultSelectedKeys`, it lasts while the item shows: a closed menu renders nothing (`MenuOverlay` returns `null` once its presence ends), and a closed submenu, or a submenu page gone back from, unmounts its items too, so their state goes with them (round 2 of the audit: the TSDoc said "while the menu is open", which a submenu's item outlived). An app that keeps the setting passes `checked`; the TSDoc and the Menu page say so. |
| `onCheckedChange` | `(checked: boolean) => void` | Called with the new state on a press, Enter or Space, before the menu's `onAction`. |

- **How it turns on (decision 5):** `control="checkbox"`, as `ListItem`'s `control` does; `checked` alone does nothing, so an item never changes role because a prop happened to be passed.
- **The shape a switch takes later, with no rename:** `control` widens to `'checkbox' | 'switch'`, and the switch brings `selectedWhenChecked` (default `false` for a switch, `true` for a checkbox, as `ListItem`'s) and `switchIcons` (as `ListItem`'s). `checked`, `defaultChecked` and `onCheckedChange` stay as they are; an item with `control="checkbox"` keeps today's look. Neither of the switch's props ships now.
- **Names are the library's:** `control`, `checked` / `defaultChecked` / `onCheckedChange` are `ListItem`'s, so an app learns one set. `public-api-names.test.ts` reads them and passes. (The library's internal `checkable` prop, for `ButtonGroup`'s overflow menu, is unrelated and keeps its name.)
- **Where the state lives (decision 2): item-owned**, as `ListItem`, Compose's `CheckableDropdownMenuItem` and Base UI's `Menu.CheckboxItem` keep `checked` on the item (`useToggleState`). The other shape, a drawing over a `multiple` group's selection, makes one setting a group and a `Set` of keys.
- **`onAction`** on the menu still fires with the item's key on a toggle, after `onCheckedChange`, as it does for selections.
- **Not with:** `href` / `render` (a link leaves the page) and the item of a `SubmenuTrigger` (it opens a page, it doesn't toggle): each throws in development, naming what to use instead. `selectedIcon` and `trailingIcon` work as on any item (`selectedIcon` replaces the check).
- **In a selectable menu or group,** an item with `control` is outside the selection. Its manager selects nothing (a `none` manager whose focus is the menu's, built as a `selectionMode="none"` group's is), so a press never replaces a single-select menu's choice; its key is left out of what the menu reports (`withoutGroupKeys`, which spells out `'all'` without it) and out of a group's `'all'` (`groupItemKeys`); a menu's `'all'` or select-all never turns it on.

## Roles and names

- **`menuitemcheckbox` with `aria-checked`** (WAI-ARIA 1.2: a menu holds only `menuitem`, `menuitemcheckbox` and `menuitemradio`). The item's `none` manager would give `menuitem` and no `aria-checked`, so the item sets both, and `closeOnSelect: false`. The toggle runs from `useMenuItem`'s per-item `onAction`, before the menu's.
- **Named by its content,** label then `description`, as every item (2026-10-16). Nothing inside it is focusable.
- **`data-checked`** on the item when on, beside `data-selected` (the selected look).

## Keyboard and pointer

- **Enter and Space toggle and keep the menu open**, every pointer type too (M3: multi-select menus stay open until dismissed; Base UI's checkbox item closes on click only when asked). The actions beside it still close the menu.
- Arrows, Home / End, typeahead, Escape and Tab are the menu's, unchanged. A disabled item takes focus and does nothing, as every disabled item.
- **`afterSelect="back"`** on a submenu page leaves the item alone (it's a toggle, as Space is).

## Look

M3's selected item, as a `multiple` menu's checked item: the selected container and label colours (`--md-comp-menus-standard-menu-item-selected-*`; `tertiary` in `vibrant`), 12px corners morphing on the fast spatial spring, and the check expanding in when the item has no leading icon (with one, `selectedIcon`, or the check, takes its place while on). Density, RTL, forced colours, reduced motion and the sheet presentation are the item's, unchanged. No new tokens.

## Tests (built)

- **Unit (`menu-checkable-item.test.tsx`):** the role and `aria-checked` beside `menuitem` actions; `data-checked`, `data-selected`, the 12px class and the check when on; press, Enter and Space toggle with the menu open (the trigger's `aria-expanded`), `onCheckedChange` then `onAction` once per toggle, and an action beside it still closes; controlled, controlled without an update, and uncontrolled; a `single` menu's choice and a `single` group's choice survive a toggle with no `onSelectionChange`; a `multiple` group's `'all'`, a `multiple` menu's `'all'` (select-all, then an item unchecked) and a plain group's items in a `multiple` menu never report its key or turn it on; `checked` without `control` leaves an item a plain action; an uncontrolled item starts again from `defaultChecked` when its submenu opens again; disabled; `afterSelect="back"`; named by label then description, nothing focusable inside, label-in-name and axe off and on; development errors for a link and a submenu's item. Each fails without its part of the change.
- **Browser (`apps/docs/e2e/menu.spec.ts`):** the story's screenshot with the setting on, its 12px corners, and a press and Space toggle `aria-checked` with the menu kept open while an action closes it; the same in a bottom sheet (the story's `presentation` arg); the computed-style baseline of the new story.
- **Story:** `Components/Menu` gains "With a setting" (actions beside a checkable item), with `variant`, `layout` and `presentation` args.

## Docs site

- The Menu page: an example ("An on/off setting"), the new props in its API table, and the Accessibility tab's roles (`menuitemcheckbox`) and keys (Enter and Space keep the menu open).
- The catalog's Menu `keywords` gain "toggle", "on/off setting", "checkable item".

## Size

`Menu`'s budget was 46,300 bytes gzipped (`bundle-size.json`; the 44,750 first quoted here was older); measured with this change, `Menu` grows from 46,287 to 46,984 bytes (+0.7 kB), and `FabMenu` and `ButtonGroup`'s overflow menu by the same; their budgets move to 47,000, 57,400 and 42,900. No switch drawing ships, so decision 3 (on demand over 0.5 kB) waits with A.

## Changeset

`Added:`, a **patch** for `@windmorph/react` (new optional props; nothing changes for existing items).

## Later: the switch (option A, needs approval)

Not built. If approved as a flagged extension of M3, `control="switch"` draws the list's switch at the item's end, with no input, focus or handler of its own, and the item stays plain while on (`selectedWhenChecked` default `false`). What it would take, kept from the first draft of this plan:

- **Shared drawing:** `SwitchTrack` (private to `List.tsx`) moves to `switch/switch-track.tsx` beside `switch-thumb.tsx`, imported by `List` and `Menu`; `scripts/check-dist.ts` gains the rule that keeps `Switch.tsx` out of `Menu`.
- **Not with** `trailingIcon` (the switch takes the end) or `selectedIcon` (no check); a type error where the types can say it.
- **Look:** 52 × 32px at the end, after badge and shortcut, 12px from them; the track stays 32px at every density; RTL mirrors the thumb's travel; the thumb on the fast spatial spring, colours on the default effects spring; the switch's forced-colour rules.
- **Decision 3, size:** measured; over 0.5 kB gzipped, the drawing loads on demand (`onDemand`) only in a menu holding a switch item.
- **Decision 4, vibrant menus:** the switch's tracks checked for 3:1 on `tertiary-container` in every theme and contrast; where one fails, vibrant switch colours on the item, or the switch's own, documented.
- **Said "checked":** ARIA allows no `switch` in a menu, so a screen reader says "checked" where the drawing says on; documented.
- **Tests:** screenshots in every theme, mode, contrast, both variants, RTL, density 0 and -3, forced colours and in a sheet; the thumb's motion frame by frame.

## Risks

- **React Aria's closing rule and roles** are read from `useMenuItem`'s source (3.54); the unit tests on `aria-expanded`, the role and `aria-checked` catch a change.
- **The `none` manager** is built with React Stately's unexported `SelectionManager` constructor, as a group's is; the development check that guards a group's manager guards it too.
- **Two ways to make a toggle** (`control` and a `multiple` group). The docs say which to use: a group for choices that belong together, `control` for one setting among actions.

## Sources (read 2026-12-05)

- M3 menus, guidelines and accessibility: https://m3.material.io/components/menus/guidelines, https://m3.material.io/components/menus/accessibility (rendered in a browser; quoted above).
- Compose's `CheckableDropdownMenuItem`: https://developer.android.com/reference/kotlin/androidx/compose/material3/CheckableDropdownMenuItem.composable
- Base UI's menu (`Menu.CheckboxItem`, `closeOnClick` default `false`): https://base-ui.com/react/components/menu
- React Aria 3.54's `useMenuItem` (roles, `aria-checked`, `shouldClose`), read from the installed package.
- WAI-ARIA 1.2: `menu` owns `menuitem`, `menuitemcheckbox` and `menuitemradio` only.
- This repo: `list-selection-items.md` (decision 5), `menu-group-selection.md`, `Menu.tsx` (`MenuItemView`, `MenuOverlay`), `List.tsx` (`ControlItem`, `SwitchTrack`).
