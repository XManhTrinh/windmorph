---
'@windmorph/react': patch
---

Fixed: a controlled `DateField` whose app keeps its date when the field refuses typed text (answering `onChange(null)` with no change) empties again on a later reset to `null`. The typed text and its error used to stay, and `onInvalidChange` wasn't told the field was valid again.
