---
'@windmorph/react': patch
---

Fixed: in forced colours the focus ring is `CanvasText`, and `HighlightText` inside a selected part, whatever colour the theme or `--md-sys-focus-indicator-color` gives it. On a selected toggle, switch, date or hour it could be as faint as 1.05:1 on the page.
