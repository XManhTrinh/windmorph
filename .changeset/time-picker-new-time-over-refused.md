---
'@windmorph/react': patch
---

Fixed: a new time given to `TimePicker` while an hour or minute that isn't one, such as 25, is being typed takes its place. The number stayed, over a time it didn't show. So does one given while the box still shows a number that is an hour or a minute, such as the 2 of a time not typed to its end.
