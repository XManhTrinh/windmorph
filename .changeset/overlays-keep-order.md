---
'@windmorph/react': patch
---

Fixed: a dialog, sheet or menu open inside another one stays usable when the outer one opens again as it closes, or when React's `<Activity>` hides and shows the page they are in. Both could stop answering presses and Escape. The inner one keeps its text and focus, and Escape and Back close it first. When Back returns to a kept page with dialogs open, each closes with one Back, with no press needed in between: before, Back could do nothing once or leave the page. Of two dialogs open side by side, the one opened again last closes first.
