---
'@windmorph/react': patch
---

Fixed: A controlled `Autocomplete` with `selectionMode="multiple"` keeps what is typed when the app passes a new `value` array on every render (each letter was removed as it was typed), closes its list on Escape with `maxSelections` and only `inputValue` controlled (it reopened at once), and calls `onChange` only when the choices change (with `inputValue` and `value` both controlled, it was also called with the same choices as focus left the field, so an app that empties its query there now empties it in `onBlur` too).
