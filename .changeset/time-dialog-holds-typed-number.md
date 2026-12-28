---
'@windmorph/react': patch
---

Fixed: a `TimeField`'s picker, and a `PickerDialog`'s own Save around a `TimePicker`, stay open on a typed hour or minute that isn't one, such as 25, or an emptied one, with the field focused. They saved the time from before and closed.
