---
'@windmorph/react': patch
---

Added: `OptionPopover` takes a `placement` (`bottom`, `bottom-start`, `bottom-end`, `top`, `top-start`, `top-end`; default `bottom-start`, as before), so a field near the bottom of the window can open its list above itself, flipping below when there's no room. Its reveal grows from the edge next to the trigger, and `start` / `end` follow the trigger's laid-out direction. The type is exported as `OptionPopoverPlacement`.
