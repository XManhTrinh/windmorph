---
'@windmorph/react': patch
---

Fixed: the format shown after a date being typed takes the type an app gives the input through `classNames.input`, so it starts right after the digits, and a narrow left-to-right field keeps its whole width for them; the format stayed in the default type, and its width was kept free.
