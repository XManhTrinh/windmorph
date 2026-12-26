---
'@windmorph/react': patch
---

Fixed: a dialog, sheet or menu open inside another one stays usable when the outer one opens again as it closes, or when React's `<Activity>` hides and shows the page they are in. Both could stop answering presses and Escape. The inner one keeps its text and focus, and Escape and Back close it first. A dialog a kept page comes back to with Back no longer needs one Back more to close.
