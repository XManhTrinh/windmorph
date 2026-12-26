---
'@windmorph/react': patch
---

Fixed: a `DateRangePicker` with a new start picked and no end yet saves that day when a screen reader presses Save or `PickerDialogConfirmButton`, as it does for a mouse or a tap. It saved the range from before. Switching to the input mode keeps the new start too. A new range from the app, or `null` (its own preset or Clear), and limits that no longer let the start, take its place.
