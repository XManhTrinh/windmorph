---
'@windmorph/react': patch
---

Fixed: on a phone keyboard that composes digits, Backspace in `DateField` goes back over a separator to the digit before it; the separator came back each time.
