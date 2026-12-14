---
'@windmorph/react': patch
---

Fixed: `{hint}` is filled in the words an app supplies, as it is in the defaults. `labels.invalidDate` of a `DateField` and `DatePicker`'s typed field, and `labels.invalidTime` of a `TimeField`, read "Enter a date as {hint}" and "Enter a time such as {hint}" in the types, but a translated label that kept `{hint}` showed the braces. It now shows the format (the field's own `dateFormatHint` or `timeFormatHint` when set).
