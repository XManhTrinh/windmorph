---
'@windmorph/react': patch
---

Added: `useKeyboardInset` reads the on-screen keyboard from the VirtualKeyboard API where the page lays the keyboard over its content (`navigator.virtualKeyboard.overlaysContent`), where the visual viewport doesn't shrink: the inset runs from the keyboard's top edge to the window's bottom, so a floating or split keyboard partway up the screen is counted where it is, and it follows the keyboard's `geometrychange` event and the visual viewport's resizes, so turning `overlaysContent` on or off with the keyboard open reads it again. Elsewhere it reads the visual viewport as before. A bottom sheet now stays above the keyboard on such pages too.
