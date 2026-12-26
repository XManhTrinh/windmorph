---
'@windmorph/react': patch
---

Fixed: a date or time typed in `DateField` or `TimeField` just before the field is disabled or made read-only, as by a form that saves by itself, is read once it can be edited again: `onChange` is called with it, or its error shows. It stayed in sight with neither. One that Enter has given to `onChange` isn't given again as the focus leaves, also when the app hasn't answered yet.
