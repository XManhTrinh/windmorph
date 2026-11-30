---
'@windmorph/react': patch
---

Fixed: `usePresence` keeps an element that opens again while its exit is still finishing. Showing it cancels the exit's running transitions, and their end could arrive before the hook noticed the reopening, so the element went away while open (a media bar's time bubble, hovered again just after it began to fade, never came back).
