---
'@windmorph/react': patch
---

Fixed: an open menu, popover or modal dialog no longer hides `SnackbarHost`, or the region that announces a snackbar shown without a host, from screen readers: a snackbar shown meanwhile is announced, F6 reaches its action and pressing it leaves the overlay open. The host is now on the snackbar layer, `z-(--md-sys-z-snackbar)`, above a dialog's scrim (a `z-*` class of yours still replaces it; a host placed `absolute` inside a container now paints above the page's sticky headers too, unless the container has `isolate`). Presses beside a snackbar now go through the host's row to what's under it. When a dialog closes while focus is in a snackbar, Escape or the snackbar leaving now returns focus to the button that opened the dialog, not the page.
