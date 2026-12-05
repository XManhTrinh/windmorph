---
'@windmorph/react': patch
---

Fixed: An open menu, popover or modal dialog no longer hides `SnackbarHost`, or the region that announces a snackbar shown without a host, from screen readers: a snackbar shown meanwhile is announced, F6 reaches its action and pressing it leaves the overlay open. Give the host `z-(--md-sys-z-snackbar)` to keep it above a dialog's scrim. Presses beside a snackbar now go through the host's row to what's under it.
