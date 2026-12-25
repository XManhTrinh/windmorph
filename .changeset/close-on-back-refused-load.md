---
'@windmorph/react': patch
---

Fixed: Back closes only the dialog again after a replace that loads a new page (`location.replace`, or a router's replace that ends as a full page load) was refused while it was open, by the browser's question about unsaved changes answered with Stay or by the app's own navigation guard. The dialog stayed open with no history entry of its own, so the next Back left the page with it. A load the app has already refused is no longer tried a second time, and one the browser wouldn't step back for first is asked for once, where it was asked for again without end.
