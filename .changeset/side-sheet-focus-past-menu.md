---
'@windmorph/react': patch
---

Fixed: A standard `SideSheet` gives focus back to where it came from as it closes, also after a menu or a dialog was used in it. It went to the control before the sheet.
