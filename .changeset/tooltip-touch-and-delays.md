---
'@windmorph/react': patch
---

Fixed: A tooltip opened by a touch long press stays while the pointer or keyboard focus holds it, where it still closed 1.5s after the finger lifted, taking a focused action of a `RichTooltip` with it; and it closes after a long press the browser ends itself, as for a scroll, where it stayed open. A pointer that passes over a trigger twice waits the whole `openDelay` again, and a trigger that leaves the page during that wait no longer calls `onOpenChange`; and one that leaves with its tooltip open no longer makes the page’s next tooltip open at once.
