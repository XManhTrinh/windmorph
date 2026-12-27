# What is open over the page: `useModalOpen` and `useOpenPopupBoxes`

Status: **built 2026-12-27**.

## The gap

Something of an app's that floats over the page for good (a small video that follows as the page scrolls, a call, a chat window) has to know what else is open. A browser draws the top layer (`popover`, a native `<dialog>`) over every `z-index`, so such a box covers a dialog, or the menu a person has just opened, and neither knows of the other. An app can follow its own dialogs, but not the menus, lists and sheets the components open by themselves.

## The API

From `@windmorph/react/primitives`:

```tsx
const covered = useModalOpen(rootRef);
const boxes = useOpenPopupBoxes(floating);
```

- **`useModalOpen(around?)`** is `true` while a modal is open: a dialog, a modal sheet, a picker's dialog, the expanded modal rail, the full-screen search, or a native `<dialog>` opened with `showModal()`. With `around`, a ref to an element, a modal that holds that element doesn't count: what is inside a dialog isn't covered by it.
- **`useOpenPopupBoxes(enabled = true)`** gives the box in the window of each menu, submenu, list of options, docked picker or search, FAB menu list and persistent rich tooltip that is open, and follows them as they move or change size. With `enabled` off it watches nothing.
- **`useOpenSurface(kind, ref, open = true)`** is what every one of them calls, and an overlay of an app's own can: `'modal'` for one that holds the page until it is closed, `'popup'` for one that lies over a part of it.

## How

- **One store in the module,** with no provider: a surface adds itself in a layout effect and leaves as it unmounts, once its exit has played, so nothing comes back over a dialog that is still fading. An `<Activity>` that hides a surface takes it out too.
- **A native dialog** is found by `dialog:modal`. One observer of the `open` attribute runs while a component asks, and watches for removed elements only while such a dialog is open.
- **Boxes are read once a frame at most,** after a popup is placed, and only while one is open: its size and style, a scroll, a resize and the end of a transition ask for another reading. The same boxes give the same list, so nothing draws again.
- **Not counted:** plain tooltips and snackbars, which lie over everything by design, a standard (non-modal) sheet, an app's native popovers, and overlays in another document.
- **On the server** nothing is open.

## Checks

Vitest: each component that opens a modal or a popup is counted and leaves (by name, so a new one that uses React Aria's `useModalOverlay` or `usePopover` and forgets fails), `around`, nested ones, a native dialog closed and removed, Strict Mode, an `<Activity>`, and no listener left. In the browser: the boxes against what is drawn, as the page scrolls and the window changes, and a real `<dialog>`.
