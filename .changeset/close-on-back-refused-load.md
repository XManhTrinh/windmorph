---
'@windmorph/react': patch
---

Fixed: Back closes only the dialog again after a full page load from it was refused (the browser's question about unsaved changes answered with Stay, or the app's own navigation guard). The dialog stayed open with no history entry of its own, so the next Back left the page with it. A load the app has already refused is no longer tried a second time.
