---
'@windmorph/react': patch
---

Added: `PickerDialogConfirmButton`, the OK for a `PickerDialog`'s `confirmButton`. It reads what is typed first, as Enter and the full-screen Save do, then calls `onConfirm` and closes; while the picker refuses the text, the dialog stays open with the field focused. An OK of your own, pressed with the focus still in the field as a screen reader does, saves the date from before: replace `<Button onPress={save}>` with it, and save in `onConfirm`.
