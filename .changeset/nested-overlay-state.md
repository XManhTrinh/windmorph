---
'@windmorph/react': patch
---

Added: `useNestedOverlayState` in `@windmorph/react/primitives`, for an overlay of your own built on `Overlay` with React Aria's `useModalOverlay` or `usePopover`. Pass the hook its state through it, and Escape closes the overlay before the dialog around it, also after React's `<Activity>` hides and shows both.
