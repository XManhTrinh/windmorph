---
'@windmorph/react': patch
---

Fixed: the calendar that opens under a `DateField` on a computer takes `--md-comp-date-picker-modal-container-color`, as the dialog on a phone does; it painted `bg-surface-container-high` as a class of its own, so the token changed nothing there. Only the container colour is wired up: the docked panel's corners and shadow stay classes.
