---
'@windmorph/react': patch
---

Fixed: when the page replaces its history entry while a dialog, modal sheet, picker dialog, modal navigation rail or full-screen search view is open, or after one closes by its own button, Escape or a press outside (a router's `replace` from the dialog's action, the address changed in place with `history.replaceState`, a close that takes its own query off the address), the surface's leftover history entry is now taken away and the page's address and state move onto the page's own entry, so Back leaves the page as it would have with no dialog, instead of returning to the old address or opening the dialog again. A surface closed with its entry untouched still leaves it, and the next Back steps over it, so a navigation started as it closes ("Save", then a new page) is never cancelled. Needs the Navigation API (current Chromium, Firefox and Safari) for a replace that drops the history state at another address.
