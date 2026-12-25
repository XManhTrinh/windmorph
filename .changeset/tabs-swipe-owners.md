---
'@windmorph/react': patch
---

Fixed: In `Tabs` with `swipeable`, a swipe in what is opened from a panel (a calendar, a sheet), or on content that takes sideways drags, such as a `Slider`, no longer changes the tab too. A swipe that starts on a button, a card or a row now changes the tab instead of pressing it. Two fingers zoom the page there and change no tab. An app can still keep a swipe from the tabs with `onPointerDown={(event) => event.stopPropagation()}` around the content, but not one that starts on something pressable there, such as a button: give the content `touch-action: pan-y` for that.
