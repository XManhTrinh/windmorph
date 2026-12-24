---
'@windmorph/react': patch
---

Fixed: In `Tabs` with `swipeable`, a swipe in what is opened from a panel (a calendar, a sheet), or on a `Slider`, a `TimePicker` dial or a `DatePicker` in it, no longer changes the tab too. A swipe that starts on a button, a card or a row now changes the tab instead of pressing it. Two fingers zoom the page there and change no tab.
