---
'@windmorph/react': patch
---

Added: Back (the browser's button, Android's back gesture, the iPhone's edge swipe) closes the dialog, modal sheet, picker dialog, modal navigation rail or full-screen search view on top instead of leaving the page, through the same `onOpenChange(false)` as Escape; menus and select lists close on Android's back gesture. `closeOnBack={false}` leaves Back to the page, on the menus, `Select` and `Autocomplete` too. A dialog whose open state follows the route: `closeOnBack={false}`. With `closedBy="none"`, `closeOnBack` keeps Back on the page: the surface stays open and `onOpenChange` isn't called. `useCloseOnBack` and `closeOnBackEnabled` in `@windmorph/react/primitives` give an app's own overlays the same.
