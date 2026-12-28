---
'@windmorph/react': patch
---

Fixed: a typed date or time refused for being out of range (or unavailable) is taken once new limits let it, in `TimeField`, `DateField`, `DatePicker` and `DateRangePicker`: the error goes, `onChange` is called with it, and `onInvalidChange(false, null)`. A "closes at" typed before "opens at" was put right stayed refused until the person went back to it.
