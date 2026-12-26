---
'@windmorph/react': patch
---

Fixed: a dialog, sheet or menu open inside another one stays usable when the outer one opens again as it closes, or when React's `<Activity>` hides and shows the page they are in. Both could stop answering presses and Escape. The inner one keeps its text and focus, and Escape and Back close it first. When Back returns to a kept page with dialogs open, one Back closes each, the one opened last first, with no press needed in between: before, Back could do nothing once or leave the page. The same holds for dialogs open side by side, when one is closed and opened again under another. In browsers with the Navigation API, a dialog that stays open over the app's links no longer closes on a Back between those pages or on Forward.
