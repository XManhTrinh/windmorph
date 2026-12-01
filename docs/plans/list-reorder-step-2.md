# Plan: reordering the core `List` (step 2)

Status: **approved 2026-11-30, with the recommendation on each open decision; built 2026-11-30** (see "As built"). Step 2 of `list-reorder.md`: the core `List` puts its rows in order on the `useReorder` engine that step 1 built and released (0.2.11). Decisions 5, 7 and 9 were open and are settled as recommended.

## Goal

An app passes `onReorder` to a `List`, and its rows can be put in order three ways: dragging a row's handle with a mouse, a finger or a pen; a menu on the handle (Move up, Move down, Move to top, Move to bottom), which is also the keyboard's way and the way without a drag (WCAG 2.5.7); and the same actions from an app's own row menu. While a row is dragged it follows the pointer and the rows it passes slide out of its way. A list without `onReorder` is unchanged.

## What M3 and Compose say (read 2026-11-30)

- **m3.material.io, Lists:** a list item has a **Dragged** state among its states (Hovered, Focused, Pressed, Dragged); nothing on handles, drop zones or keys.
- **Compose `ListTokens`** (androidx-main, token version 41.1.19): `ItemDraggedContainerElevation` level 4, `ItemDraggedContainerExpressiveShape` large (16dp), `ItemDraggedLabelTextColor` `on-surface`, `ItemDraggedLeadingIconIconColor` and `ItemDraggedTrailingIconIconColor` `on-surface-variant`; a selected item dragged keeps `on-secondary-container` text with `on-surface` icons, large corners. The dragged state layer is the system's 16%.
- **Compose `ReorderListTokens`:** a reorder item in `tertiary-container` with `on-tertiary-container` content and a drop zone in `surface-container-low`. Windmorph Pro's `ReorderList` uses these.

## Decisions

| # | Decision | Value |
|---|---|---|
| 1 | ✅ Turning it on | `onReorder(keys, move)` on `List`. The order stays the app's: it renders its items in the new order. No `onReorder`, no handles, no change |
| 2 | ✅ The engine | `useReorder` from `/primitives` (step 1), as Pro's `ReorderList` uses it: its own pointer drag past 4px, cancels, walls, edge scroll, FLIP slides |
| 3 | ✅ The form | A reorderable list is a **grid list** (React Aria's `useGridList`), the form the core already uses for rows with controls: one Tab stop, ↑ / ↓ between rows, ← / → into the row's controls, the handle among them. Selection (`selectionMode`), `onAction` and links work in it as they do now. A list box can't hold the handle (options can't contain controls), so `selectionMode` alone becomes a grid list with selection, as a multi-action list is today |
| 4 | ✅ Not with | `childItems` (a tree) and radio lists: an error that names the alternative, as sections in those lists do |
| 5 | ✅ Sections | **Not in this step** (the same error). Within-section reorder needs one engine per section and a rule for moving across them; it can follow on its own |
| 6 | ✅ The handle | The core's `IconButton` (standard), 48px target, in a cell of its own; a still press opens the move menu, a pointer moved past 4px drags (as Pro's handle: `onPointerDown` from the engine on the same element) |
| 7 | ✅ Where the handle sits | **`trailing`**, after the item's trailing content, with `reorderHandle="leading"` to put it first. A trailing handle keeps the leading avatar, icon or image where M3 puts it |
| 8 | ✅ The keyboard | Enter or Space on the handle opens the move menu; ↑ / ↓ stay the grid's (row to row), so the arrows never do two things. Escape cancels a pointer drag. Each action keeps focus on the moved row's handle |
| 9 | ✅ The dragged look | **`ListTokens`' dragged state**, the List's own token set and the spec's state: elevation level 4, large corners, the 16% dragged state layer, the dragged content colours; where it will land shows as the gap the rows slide apart to, with no fill. The alternative is `ReorderListTokens`' `tertiary-container` and drop zone, as Pro's `ReorderList` |
| 10 | ✅ Rows that can't move | A disabled item (`disabledKeys`) is a wall: its handle is disabled and no row passes it (`isMovable`) |
| 11 | ✅ Segmented lists | The dragged row takes large corners while it moves; the first and last rows' outer corners and the gaps follow the new order on the drop |
| 12 | ✅ Words | `labels` and the `List` key of `LabelsProvider`, as Pro's `ReorderList`: `handle(name)` "Reorder {name}", `handleTip` "Drag to reorder", `moveUp`, `moveDown`, `moveToTop`, `moveToBottom`, `moved(name, position, count)`, `cancelled(name)`. The name is the item's `textValue`, else its headline's text |
| 13 | ✅ Saying it | Every move, by drag or action, and a cancel, is said politely through the library's announcement; nothing on mount or for the app's own changes |
| 14 | ✅ Motion | The rows slide on the default spatial spring; the lift's elevation and corners on the fast spatial spring and its colours on the default effects spring. Under reduced motion the rows change place at once and only the colours fade |

## API

```tsx
<List
  aria-label="Playlist"
  onReorder={(keys) => setTracks(keys.map((key) => byKey[key]))}
  reorderHandle="trailing" // or "leading"
  labels={{ handle: (name) => `Move ${name}` }}
>
  {tracks.map((track) => (
    <ListItem key={track.id} supportingText={track.artist}>
      {track.title}
    </ListItem>
  ))}
</List>
```

- `onReorder?: (keys: Key[], move: ReorderMove) => void` (`ReorderMove` from `/primitives`).
- `reorderHandle?: 'leading' | 'trailing'` (default `trailing`), `dragHandleIcon?: ReactElement`.
- `useListItemReorder()` inside an item's content: `{ move(where), canMove(where) }`, for an app's own row menu.
- `classNames.handle`; `data-dragged` on the dragged item, `data-reorderable` on the root.

## Tokens

Added to `list-tokens.ts` (`--md-comp-list-list-item-*`): `dragged-container-elevation` (level 4), `dragged-container-shape` (large), `dragged-label-text-color`, `dragged-leading-icon-color`, `dragged-trailing-icon-color`, `drag-handle-icon-color` (`on-surface-variant`). The handle's button keeps the icon button's own tokens.

## Accessibility

- The handle is a button named "Reorder {name}", with `aria-haspopup="menu"`; no `aria-grabbed`, `aria-dropeffect` or `aria-roledescription` (deprecated or unsupported).
- Focus never falls to the page and stays on the moved row's handle; the moved row stays in view.
- Forced colours: the dragged row takes a `CanvasText` border.
- WCAG 2.5.7 through the menu; 2.4.11: the lifted row must not cover a focused ring that matters.

## Checks

- Unit: the handle and the menu on every form decision 3 allows and the error for decision 4; each action, its focus and announcement; a wall; a cancel; `onReorder` once per move with the right keys; no handles without `onReorder`; labels through the provider; axe on every state.
- Playwright: a drag frame by frame (the row follows, the others slide, the drop settles); a drag near the window's edge scrolls; segmented corners after a drop; right to left; reduced motion; forced colours; the layout-safety matrix; screenshots of a lifted row in every theme and mode.
- Docs: the List page's reorder section (example, playground switch, keyboard table, What's new), a changeset (`Added:`), the architecture's "Not in v1" line replaced.

## As built (2026-11-30)

- **No new tokens.** A dragged item is a state, which the list keeps in classes as it keeps hover, press and the shapes: level 4, large corners, the 16% dragged state layer, and `surface` behind a standard item (`ItemContainerColor`) so the rows below don't show through it. `ListTokens`' dragged content colours are the resting ones, so the existing tokens already paint them. The handle keeps the icon button's own tokens.
- **No `handleTip`.** The handle is an icon button, whose built-in tooltip shows its name ("Reorder Overture"), as M3 asks of icon buttons on the web.
- **The handle is extra small** (`xs`: a 32px container, its 20px icon, the 48px target), so a one-line item keeps its 56px.
- **Focus after a menu move** comes back to the moved row as the menu closes, not to its handle: React Aria refocuses the grid's focused row as focus re-enters the grid. The row is the grid list's tab stop, and → reaches the handle again. After a drop, focus is on the handle.
- **Loaded on demand:** the handle (with `IconButton`) and its menu load only in a list with `onReorder`, with the handle's icon in its place until then, on the server too. `List` carries the engine, the words and the announcer: its budget goes from 35050 to 45300 B.
- **A list of one item has no handle;** a disabled item's handle is disabled.
