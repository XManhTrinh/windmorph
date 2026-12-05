---
'@windmorph/react': patch
---

Fixed: a `Dialog` in a `DialogTrigger`, and a modal `BottomSheet` or `SideSheet` in a `SheetTrigger`, calls its own `onOpenChange` as the trigger opens and closes it, so a component built on it hears Cancel, Escape and Back.
