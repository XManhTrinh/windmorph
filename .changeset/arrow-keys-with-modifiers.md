---
'@windmorph/react': patch
---

Fixed: arrow keys pressed with Alt, Control or Command are the browser's (Back and Forward, say) in `Carousel`, `FabMenu`, `TimePicker`, the year and month lists of the date pickers, the back button of a menu's page and `SearchBar`. They moved focus or changed the time. A `Menu` also leaves Home, End and Page Up / Down with Alt or Command to the browser.
