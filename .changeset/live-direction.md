---
'@windmorph/react': patch
---

Fixed: when a page turns from left to right to right to left (or back) while it's open, the arrow keys of `Tabs`, `RadioGroup`, `ButtonGroup`, `List`, `Slider`, the toolbars, the pickers and the AM / PM selector follow at once, as do the swipe and the indicator of `Tabs`. They kept the direction the page opened with. `DomDirectionLocale` does the same for components of your own.
