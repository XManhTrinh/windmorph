---
'@windmorph/react': patch
---

Added: `softDisabled` on `Button` and `IconButton`, for an action people should still find while it isn't available. The button looks disabled and does nothing when pressed, but keeps its tab stop, focus ring, tooltip (through a click too) and description, and is announced as unavailable. It submits no form, a link goes nowhere and a toggle keeps its selection. `disabled` wins when both are set. `ButtonBase` takes it too.
