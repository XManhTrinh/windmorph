---
'@windmorph/react': patch
---

Fixed: in a modal dialog or sheet, Tab from a persistent rich tooltip goes to the control after its trigger, round to the first when the trigger is the last. It skipped a control, or left the dialog for the page.
