---
'@windmorph/react': patch
---

Fixed: Enter in a typed date and the full-screen Save of `PickerDialog` stay on the dialog while `DatePicker` or `DateRangePicker` shows a text it refuses, or one that was cleared, with the error shown and the field focused; they saved the date there was before. In `DateField`'s dialog on compact windows, a cleared date now saves as none.
