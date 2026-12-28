# What is open over the page: `useModalOpen` and `useOpenPopupBoxes`

Status: **built 2026-12-27**.

## The gap

Something of an app's that floats over the page for good (a small video that follows as the page scrolls, a call, a chat window) has to know what else is open. A browser draws the top layer (`popover`, a native `<dialog>`) over every `z-index`, so such a box covers a dialog, or the menu a person has just opened, and neither knows of the other. An app can follow its own dialogs, but not the menus, lists and sheets the components open by themselves.

## The API

From `@windmorph/react/primitives`:

```tsx
const covered = useModalOpen(rootRef);
const boxes = useOpenPopupBoxes(floating, rootRef);
```

- **`useModalOpen(around?)`** is `true` while a modal is open: a dialog, a modal sheet, a picker's dialog, the expanded modal rail, the full-screen search, or a native `<dialog>` opened with `showModal()`. With `around`, a ref to an element, only a modal over that element counts: not the one that holds it, nor those under that one, nor one drawn inside the element itself. It is `false` while the ref is empty.
- **`useOpenPopupBoxes(enabled = true, around?)`** gives the box in the window of each menu, submenu, list of options, docked picker or search, FAB menu list and persistent rich tooltip that is open, and follows them as they move or change size. With `enabled` off it watches nothing; with `around`, it leaves out the popups drawn inside that element.
- **`useOpenSurface(kind, ref, open = true)`** is what every one of them calls, and an overlay of an app's own can: `'modal'` for one that holds the page until it is closed, `'popup'` for one that lies over a part of it. The ref may be another object in every render, and its element may come late or be replaced.

- **`PopupContainer`** draws the popups opened from inside it into an element of yours, so a menu of the floating thing's own lies over it, where one drawn in the page would be under it. A dialog or a modal sheet opened from inside still goes over the page, with what opens from it: `<PopupContainer element={floating ? box : null}>`.

## How

- **One store in the module,** with no provider: a surface adds itself in a layout effect and leaves as it unmounts, once its exit has played, so nothing comes back over a dialog that is still fading. An `<Activity>` that hides a surface takes it out too, and it has its place again when it is shown.
- **What lies over what:** the library's modals in the order they opened, then the native dialogs in the order they opened, each followed by the library's modals drawn inside it. A native dialog is in the browser's top layer, so it is over the library's whichever opened first. Those that were open before a component asked are taken in the order of the page. A modal whose element isn't there yet counts as over the page.
- **The first answer is right:** refs are filled, and surfaces add themselves, as the page commits, so the hooks read again in a layout effect after each commit of their component, before the page paints. A component that only gets the ref from the one that draws the element may read it before it is filled, so the hook belongs in the latter.
- **A native dialog** is found by `dialog:modal`. One observer of the `open` attribute runs while a component asks, and watches for removed elements only while such a dialog is open; what else comes and goes then asks for nothing.
- **Boxes are read in every frame,** in one loop for all who ask, which runs only while a popup is open and a component asks for the boxes. No event tells of every move: a container moved by script, a spring by `transform`, an animation, content above a menu in the page's flow. The list stays the same one until a box has moved by half a pixel, so nothing renders again.
- **A FAB menu's box** is that of its list, which scrolls: with 16px of room round the items for their shadows, and the button they scroll behind. No element holds the items alone.
- **Not counted:** plain tooltips and snackbars, which lie over everything by design, a standard (non-modal) sheet, an app's native popovers, a native dialog in a shadow root, and overlays in another document (an iframe's).
- **Two copies of the package** on a page have a store each, and don't see each other's surfaces.
- **On the server** nothing is open.

## Checks

Vitest: each component that opens a modal or a popup is counted until its exit has played (by name, so a new one that uses React Aria's `useModalOverlay` or `usePopover` and forgets fails), `around`, the order of nested, native and reopened ones, the first paint, a native dialog closed and removed, Strict Mode, an `<Activity>`, another document, and no listener, observer or frame left. In the browser: the boxes against what is drawn, as the page scrolls, the window changes, script moves an overlay and in every frame of an animation, and a real `<dialog>`.
