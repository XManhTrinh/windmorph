---
'@windmorph/react': patch
---

Fixed: a dialog, sheet or menu open over the page keeps its place in history in more cases. An app that answers a replace itself, with `intercept()` in a `navigate` listener, no longer loses the open dialog's entry, so the next Back closes the dialog instead of leaving the page. A replace that loads a new page from a dialog opened over a link's page, or after a link to a fragment inside the dialog, leaves no old page behind. History state that is a string, a number or an array is no longer turned into an object.
