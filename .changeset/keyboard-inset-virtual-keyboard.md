---
'@windmorph/react': patch
---

Added: `useKeyboardInset` reads the on-screen keyboard's height from the VirtualKeyboard API where the page lays the keyboard over its content (`navigator.virtualKeyboard.overlaysContent`), where the visual viewport doesn't shrink, and follows its `geometrychange` event; elsewhere it reads the visual viewport as before. A bottom sheet now stays above the keyboard on such pages too.
