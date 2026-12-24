---
'@windmorph/react': patch
---

Fixed: a `Select` with a `defaultValue` sends the choice it shows after its form is reset or the form's action is done, also when nobody touched it; the next save sent an empty value.
