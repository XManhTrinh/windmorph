---
'@windmorph/react': patch
---

Fixed: a `Select` in a form sends the choice it shows after the form is reset or its action is done, controlled or not, also when nobody touched it; the next save sent an empty value.
