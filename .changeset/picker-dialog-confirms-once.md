---
'@windmorph/react': patch
---

Fixed: a `PickerDialog`'s `onConfirm` runs once for each opening. A double press on Save, or two quick Enters, called it twice. In a dialog you keep open it can run again half a second later, and an async one, which the type now allows, once it's done. It no longer runs after your app has taken the dialog off the page.
