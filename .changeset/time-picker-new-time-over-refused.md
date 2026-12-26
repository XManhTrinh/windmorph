---
'@windmorph/react': patch
---

Fixed: a new time given to `TimePicker` while an hour or minute that isn't one, such as 25, is being typed takes its place. The number stayed, over a time it didn't show.
