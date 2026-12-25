# @windmorph/react

All notable changes to `@windmorph/react`, newest first. Each version is grouped by kind (Added, Changed, Deprecated, Removed, Fixed, Security), and each entry links to its pull request. The [What's new](https://windmorph.dev/whats-new) page tells the same story in plain words.

## 0.2.38 — 2026-12-25

### Fixed

- Scrolling a `TopAppBar` or a `SearchAppBar` off the screen after pressing one of its buttons no longer drops focus to the page. The hidden bar is skipped by Tab and screen readers once focus leaves it, as a `NavigationBar` is. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- Removing a chosen option's chip in an `Autocomplete` from the keyboard keeps focus in the field: it moves to the next chip, or to the input once none is left, as in a `ChipSet`. It used to drop to the page (WCAG 2.2, 2.4.3). A `ChipSet` keeps it too when its `ref` is a function written in the JSX, a new one on each render. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- An `Autocomplete` with `selectionMode="multiple"` shows the chip of a chosen option as soon as its `items` hold it. When they loaded after `value`, or the `filter` left the option out, the field looked empty until the list was opened (since 0.2.24). ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- A controlled `Autocomplete` with `selectionMode="multiple"` keeps what is typed when the app passes a new `value` array on every render (each letter was removed as it was typed), closes its list on Escape with `maxSelections` and only `inputValue` controlled (it reopened at once), and calls `onChange` only when the choices change (with `inputValue` and `value` both controlled, it was also called with the same choices as focus left the field, so an app that empties its query there now empties it in `onBlur` too). ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- An app's own height on an M, L or XL `Button` (`h-12`, `size-12`) wins again. Since 0.2.34 the size's minimum height kept the button at 56, 96 or 136px. `truncate` on a button's label, and `whitespace-nowrap` on the button, keep the label on one line again too. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- Pressing a button in a `ButtonGroup` never wraps its neighbours' labels: a long label could jump to a second line and back as the neighbour was squeezed (since 0.2.34). In a `connected` group whose label does wrap, at 200% text for example, every button grows with it, icon buttons too, where the others stayed shorter. In a connected group taller than its buttons they keep their height, in the middle, and buttons with `h-full` fill it, as before. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- Back closes only the dialog again after a replace that loads a new page (`location.replace`, or a router's replace that ends as a full page load) was refused while it was open, by the browser's question about unsaved changes answered with Stay or by the app's own navigation guard. The dialog stayed open with no history entry of its own, so the next Back left the page with it. A load the app has already refused is no longer tried a second time, and one the browser wouldn't step back for first is asked for once, where it was asked for again without end. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- After a form's reset, a controlled `Checkbox`, `Switch`, `RadioGroup` or `List` item with a control sends the value it shows, also when the app keeps its own in `onChange`; a Reset button left it sending the first one. A controlled `Autocomplete` shows and sends the text of the choice the app keeps, not that of the first. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- A date in `DateField` and the pickers' typed mode reads "05/03/2030" in Arabic locales once it's entered; its parts were drawn in the wrong order ("052030/03/"), and the text a form sends held invisible direction marks. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- The format shown after a date being typed takes the type an app gives the input through `classNames.input`, so it starts right after the digits, and a narrow left-to-right field keeps its whole width for them; the format stayed in the default type, and its width was kept free. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- `DateField` keeps a date outside `min` and `max`, or one `isDateUnavailable` turns away, when the person only moves through the field or it's read-only; leaving it used to call `onChange` with `null`. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- `DateField`, `DatePicker` and `DateRangePicker` in Kyrgyz write a date as year, month and day, as they read it. The day was shown before the month, and a date typed so was stored with the two swapped, or refused. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- An open month or year list of the date pickers and `DateField` stays where the person is when the app renders again, instead of scrolling back and taking focus to the selected one, and a year list without the date's year opens on the nearest year that can be picked, where focus was lost. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- After a swipe along the month's name in a `DatePicker`, the button's tooltip no longer opens by itself, and a tap right after the swipe opens the year list; the tap was lost. ([#222](https://github.com/XManhTrinh/windmorph/pull/222))
- `DateField`, `DatePicker` and `DateRangePicker` show the Gregorian calendar in every locale, in its own words and digits, as their typed dates already did, and take a `value`, `min` and `max` of any calendar, giving `onChange` Gregorian dates. In Thai, Persian and other locales with a calendar of their own, the range picker drew no months, the year list had no selected year, and Enter on a day of the docked calendar gave a date hundreds of years off. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- Two fingers on the calendar of a date picker or `DateField` zoom the page, where they paged the month and couldn't zoom, and a swipe along the month's name only pages, where it could open the year list too. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- `DateRangePicker` asks `isDateUnavailable` far less often and draws fewer months: scrolling renders them only as others come into view, not on every scroll event, the months between the focused day and the ones in view are left out, and while a range is being picked the days it can take are looked up once, not again for every day the pointer passes. Tab still reaches the calendar's day after the months are scrolled with the mouse. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- In a `DateRangePicker` with `monthLayout="paged"`, a swipe to another month after choosing the start leaves the range open for its end; it ended the range on a day nobody picked. ([#222](https://github.com/XManhTrinh/windmorph/pull/222))
- A range typed in `DateRangePicker` can't go past an unavailable day, as in its calendar: such an end shows "Date not available", and a start before one begins a new range. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- `DateField`, `DatePicker`, `DateRangePicker` and `TimePicker` take the digits of every keyboard (Arabic, Persian, Devanagari, an input method's full-width ones), as `TimeField` does; they disappeared as they were typed. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- After a `<form action>`, or a save after which the app resets the form itself, a `DateField` or `TimeField` with a `defaultValue` shows the one that was saved, as an `<input>` does, also when it comes a moment later; the date or time from before the edit came back, and saving again sent it. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- Resetting a form takes a `DateField` or `TimeField` with a `defaultValue` back to that date or time and clears a refused text and its error, calling `onChange` (and `onInvalidChange`); only the text went back, and the value and the calendar kept the changed date. A controlled one keeps its `value` and shows it, also when React resets a form after its action, and a reset the app cancels in `onReset` changes nothing; the text went back to the first one while the app still held the new date. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- A `ref` callback on `DateField`, `TimeField`, `DatePicker` or `DateRangePicker` runs once when the element is added, and the cleanup it returns runs when it's removed; it ran on every render, and the cleanup never. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- On a phone keyboard that composes digits, Backspace in `DateField` goes back over a separator to the digit before it; the separator came back each time. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- Correcting the day, month or year of a typed date in `DateField`, `DatePicker` and `DateRangePicker` leaves the other parts as they are: with the day deleted, "12/31/2030" reads "12//2030" and asks for a date, where the year's digits moved into the day and another date (12/20/2030) was stored. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- A year-first date copied with its time ("2026-03-05T10:30") and pasted in `DateField`, `DatePicker` or `DateRangePicker` is read, without the time, in every language. In a day- or month-first field it was refused or stored as another date. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- A date with its month as a word ("Mar 5, 2026") pasted in `DateField`, `DatePicker` or `DateRangePicker` stays as pasted and shows the format error, where its numbers were stored as another date (20 May 2026). Numbers with words around them ("Tue, 03/05/2030") or the marks of Chinese, Japanese and Korean ("2030年3月5日") are still read. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- A date typed or pasted in `DateField`, `DatePicker` or `DateRangePicker` that doesn't fit the field's format stays as written and shows the format error, where part of its digits were dropped and another date was stored: 27/11/1991 typed in a year-first field was 19 November 2027, and a date pasted over the day or the year of another one changed only that. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- A year-first date ("2012-05-17", also with slashes or full stops, or as eight digits alone) pasted or typed in `DateField`, `DatePicker` or `DateRangePicker` is read as that in every locale; in day-first ones the years 2001 to 2012 were taken for a day and a month and stored as another date. A typed year before 1000 now shows the format error. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- The focus ring shows on every coloured item and container, at 3:1 or more in every theme, mode and contrast level: it takes the colour of the content there. In the page's `secondary` it was as low as 1:1 on a selected menu item or `Select` option, a vibrant menu, a vibrant toolbar, a selected list item, a selected chip's remove button, the picked AM or PM and the clock dial's picked number. The days of a date range draw it inside the day, clear of the range's band. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- After a `<form action>`, or a save after which the app resets the form itself, a `TextField`, `Checkbox`, `Switch`, `RadioGroup`, `Select`, `Autocomplete`, `Slider` or `List` item with a control shows and sends its `defaultValue` or `defaultChecked` as the save left it, as an `<input>` does, also when it comes a moment later; the text from before the edit came back, and a box or option that had been saved was drawn as chosen while the next save sent the one before. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- A `ref` or `inputRef` that is a new function on each render, as one written in the JSX, no longer makes a component start over. Dialogs, sheets, picker dialogs and persistent rich tooltips took focus back, or took Escape from a menu opened from them, and `Dialog` called `onOpened` again; `SearchBar` sent the caret to the end at each letter; a hidden `TopAppBar` or `NavigationBar` came back; `PullToRefresh` dropped the pull; a pending `Button` announced itself again; and a press in a `ButtonGroup` lost its motion. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- With more options chosen than `maxSelections` allows (saved before the limit was lowered), `Select` and `Autocomplete` let them be removed one at a time. A chip's Remove, Backspace and a press on a chosen option did nothing until the selection was back within the limit. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- A `vibrant` `Menu` in a bottom sheet can be read: it shows the `standard` colours there, submenus included. Its text was made for the vibrant container, which a sheet doesn't draw, and was as low as 1.07:1 on the sheet's own surface. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- A mouse pressed on a `Carousel`, a `BottomSheet`'s handle or a `PullToRefresh` area and let go outside it no longer drags as it comes back with no button held. The carousel scrolled, the sheet moved, and the pull's indicator came out and stayed. A modal `SideSheet` no longer swipes that way with a pen. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- `NavigationRail` hands its `<nav>` element to `ref`, which stayed `null`. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- A chip whose menu is open shades itself once: its remove button no longer paints the open layer a second time. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- Enter in a typed date and the full-screen Save of `PickerDialog` stay on the dialog while `DatePicker` or `DateRangePicker` shows a text it refuses, or one that was cleared, with the error shown and the field focused; they saved the date there was before. In `DateField`'s dialog on compact windows, a cleared date now saves as none. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- Dragging in a dialog opened from a standard `BottomSheet` with `dragHandle={false}`, or with a mouse in one opened from a `Carousel` slide, no longer moves the sheet or scrolls the carousel behind it. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- A dialog, sheet, menu, tooltip or anything else built on `usePresence` that opens again just as its closing animation ends stays open. When a React transition opened it, such as a list the server answers with, it could stay shut for good with `open` still true. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- The reset of a form sets both thumbs of a `RangeSlider` back to its `defaultValue`, and `onChange` hears that range once; each thumb stopped at where the other had been moved to, which left a range nobody chose. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- The package's README asks for Next.js 15.3 or later, as the package does (it said 15), and says which browsers' engines the tests run in today, not in 0.1.0. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- A reordered `List` row (and any list built on `useReorder`) lands where the pointer let go. After a quick last move it landed one place or more short, where it was last drawn, and a very quick drag moved nothing. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- `TopAppBar`, `SearchAppBar`, `NavigationBar`, `useToolbarScrollExpansion` and `useToolbarScrollExit` follow a `scrollRef` whose element mounts later, such as a list that waits for its data, or is replaced by another. They kept the first element they saw, or the window, so the bar no longer moved with the scroll, and a toolbar hidden as its list was replaced stayed hidden. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- A `Select` in a form sends the choice it shows after the form is reset or its action is done, controlled or not, also when nobody touched it; the next save sent an empty value. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- A standard `SideSheet` gives focus back to where it came from as it closes, also after a menu or a dialog was used in it. It went to the control before the sheet. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- A click with Control, Alt, Option or Command held on a `Slider` with stops leaves its value alone, as on one without them. A Control-click for a Mac's context menu moved the thumb. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- In `Tabs` with `swipeable`, a swipe in what is opened from a panel (a calendar, a sheet), or on content that takes sideways drags, such as a `Slider`, no longer changes the tab too. A swipe that starts on a button, a card or a row now changes the tab instead of pressing it. Two fingers zoom the page there and change no tab. An app can still keep a swipe from the tabs with `onPointerDown={(event) => event.stopPropagation()}` around the content, but not one that starts on something pressable there, such as a button: give the content `touch-action: pan-y` for that. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- `TimeField` reads a time as Canadian French ("15 h 30") and Bulgarian on a 12-hour clock ("9:05 ч. am") write it, so a time it wrote itself can be corrected; it refused them. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))
- A tooltip opened by a touch long press stays while the pointer or keyboard focus holds it, where it still closed 1.5s after the finger lifted, taking a focused action of a `RichTooltip` with it; and it closes after a long press the browser ends itself, as for a scroll, where it stayed open. A pointer that passes over a trigger twice waits the whole `openDelay` again, and a trigger that leaves the page during that wait no longer calls `onOpenChange`; and one that leaves with its tooltip open no longer makes the page’s next tooltip open at once. ([#220](https://github.com/XManhTrinh/windmorph/pull/220))

## 0.2.37 — 2026-12-23

### Fixed

- `Select` now honours `autoFocus`: its button takes focus on mount without opening the list, in every `presentation` and with `searchable`, and inside a `Dialog` it takes the dialog's first focus, as `TextField` does. ([#215](https://github.com/XManhTrinh/windmorph/pull/215))

## 0.2.36 — 2026-12-20

### Changed

- A typed date (`DateField`, and the typed mode of `DatePicker` and `DateRangePicker`) adds the locale's separators as it's typed, after the day and the month in the locale's order, so a phone's number keypad with no "/" can type a whole date as digits ("27111991" is 27/11/1991). The rest of the format shows after the digits in the placeholder's colour ("27/" then "MM/YYYY"), hidden from screen readers. Backspace goes back over a separator, a typed or pasted separator (a slash, dot, comma, dash or space) still ends a part, the caret stays in place when a middle part is corrected, and the year stops at four digits. Letters are dropped. The date is now written left to right in right-to-left layouts too. ([#214](https://github.com/XManhTrinh/windmorph/pull/214))

### Fixed

- A horizontal swipe changes the month wherever the calendar shows its days: over the month row, the weekday row and the six weeks, and in the full-screen picker a phone's `DateField` opens, anywhere below the header's divider. A swipe that starts on a day counts too (it was lost there) without picking the day; a tap still picks a day, a vertical drag still scrolls, and the year list still scrolls. ([#212](https://github.com/XManhTrinh/windmorph/pull/212))

## 0.2.35 — 2026-12-19

### Added

- `dateOrder` (`"day-month-year"`, `"month-day-year"` or `"year-month-day"`) sets the order a typed date is written and read in, apart from the locale, on `DateField`, `DatePicker` and `DateRangePicker` (their typed mode), and for the whole app on `LocaleProvider`. The hint, the placeholder, the typed text and what a form submits follow it, with the locale's separators, while the calendar keeps naming its months and weekdays in the locale's language: someone reading a day-first language who writes dates month first can have both. A field's own `dateOrder` wins; left out, the locale's order stays. `DateOrder` is exported. ([#210](https://github.com/XManhTrinh/windmorph/pull/210))

## 0.2.34 — 2026-12-19

### Added

- `DateField` takes `autoComplete` (`"off"` by default), passed on to its input, so a field for the person's own date of birth can say `"bday"` (WCAG 2.2, 1.3.5 Identify Input Purpose). A date the browser fills in is read at once, through the same checks as a typed one (`min`, `max`, `isDateUnavailable`, a real date), and `onChange` is called with it. A `YYYY-MM-DD` date, as autofill writes it, is read in every locale, typed too. ([#204](https://github.com/XManhTrinh/windmorph/pull/204))
- `TooltipProvider` sets `openDelay` and `closeDelay` once for every tooltip below it, the app's own `TooltipTrigger`s and transient `RichTooltipTrigger`s and the tooltips the components show themselves (icon buttons, FABs, the pickers, Windmorph Pro's). A trigger's own value wins; without a provider nothing changes. A pointer leaving a tooltip or its trigger now waits at least 100ms, whatever `closeDelay` says (0 is read as 100), so the pointer can move onto the tooltip and keep it open (WCAG 1.4.13); Escape and focus leaving still close at once. A touch long press keeps its 1.5s after the finger lifts, whatever `closeDelay` says. ([#205](https://github.com/XManhTrinh/windmorph/pull/205))

### Fixed

- A `Button` label too long for its button wraps between words and the button grows taller, so it never crosses the container's edge, such as a full-width button in a narrow column with the text at 200% (WCAG 2.2, 1.4.4). M, L and XL buttons have a minimum height (56, 96, 136px) instead of a fixed one; a label that fits stays on one line at the usual height, and a squeezed button in a group never wraps. ([#208](https://github.com/XManhTrinh/windmorph/pull/208))
- In `DateField`'s docked calendar, a neighbouring month's day past `max`, before `min` or turned away by `isDateUnavailable` looks disabled (38%), as the shown month's do; it took the neighbouring days' colour and looked available. Each day carries `data-unavailable` when it can't be chosen for one of those reasons. ([#206](https://github.com/XManhTrinh/windmorph/pull/206))

## 0.2.33 — 2026-12-17

### Fixed

- The focus ring on a snackbar's action and close button is `inverse-primary`, not `secondary`, so it shows on the snackbar's dark ground (3:1 or more, WCAG 2.2 1.4.11). ([#201](https://github.com/XManhTrinh/windmorph/pull/201))

## 0.2.32 — 2026-12-16

### Fixed

- The calendar that opens under a `DateField` on a computer takes `--md-comp-date-picker-modal-container-color`, as the dialog on a phone does; it painted `bg-surface-container-high` as a class of its own, so the token changed nothing there. Only the container colour is wired up: the docked panel's corners and shadow stay classes. ([#198](https://github.com/XManhTrinh/windmorph/pull/198))

## 0.2.31 — 2026-12-16

### Fixed

- A controlled `DateField` whose app keeps its date when the field refuses typed text (answering `onChange(null)` with no change) empties again on a later reset to `null`. The typed text and its error used to stay, and `onInvalidChange` wasn't told the field was valid again. ([#195](https://github.com/XManhTrinh/windmorph/pull/195))
- `TimeField` tells the app `null` for typed text it refuses (not a time, before `min`, after `max`) when it held a time, as `DateField` does: the field shows its error and holds no time, so a form never sends the earlier one. The text and its error stay for the person to correct, and an app that keeps its time after the refusal still empties the field on a later reset to `null`. ([#195](https://github.com/XManhTrinh/windmorph/pull/195))

## 0.2.30 — 2026-12-14

### Added

- `DateField` takes `onInvalidChange(invalid, reason)`, called when the typed text is refused (`true` with `'format'`, `'outOfRange'` or `'unavailable'`) and when it is valid again (`false` with `null`), also for a field that held no date, where `onChange` isn't called. An optional date with `min` set can now hold a form back while the field shows "Date out of range". `DateInvalidReason` is exported. `onChange(null)` is unchanged: a cleared field, or a refused date that replaces one the field held. ([#191](https://github.com/XManhTrinh/windmorph/pull/191))

### Fixed

- `{hint}` is filled in the words an app supplies, as it is in the defaults. `labels.invalidDate` of a `DateField` and `DatePicker`'s typed field, and `labels.invalidTime` of a `TimeField`, read "Enter a date as {hint}" and "Enter a time such as {hint}" in the types, but a translated label that kept `{hint}` showed the braces. It now shows the format (the field's own `dateFormatHint` or `timeFormatHint` when set). ([#191](https://github.com/XManhTrinh/windmorph/pull/191))

## 0.2.29 — 2026-12-14

### Fixed

- A `DateField` that refuses a typed date now tells the app. A date before `min`, after `max`, turned away by `isDateUnavailable`, or text that isn't a date, shows its error as before and now calls `onChange(null)`, as a cleared field does, so the app (and a form) no longer keeps the earlier date while the screen shows another. The typed text and its error stay for the person to correct. ([#187](https://github.com/XManhTrinh/windmorph/pull/187))
- The keyboard focus ring of a `Radio` or `Checkbox` no longer covers the start of its own label. The ring (3px at a 2px offset) ends 5px past the 40px control, and the label began right at the control's edge; it now has an 8px gap on the control's side, as it already had on the far side, in either direction and with the control at either end. The label moves 8px from the control. ([#188](https://github.com/XManhTrinh/windmorph/pull/188))

## 0.2.28 — 2026-12-12

### Fixed

- Only one state layer is painted at a time, as Material 3 says. A pressed element no longer shows its hover layer under the ripple's pressed layer (about 17%, now 10%), and an open, hovered submenu trigger or chip no longer adds its open layer to the hover layer (about 18%, now 10%): the stronger layer replaces the weaker one. Text on a pressed filled button, a pressed tonal button and a menu item's second line keeps its contrast. ([#184](https://github.com/XManhTrinh/windmorph/pull/184))

## 0.2.27 — 2026-12-12

### Added

- `createTheme` and the CLI take a colour `spec`: `'2025'` (the default, and every built-in theme's, unchanged) or `'2021'`, the earlier M3 mapping that Google's published baseline tokens use (Material Web, Android's `tokens.xml`). With `'2021'` the dark surfaces sit at tones 6, 10, 12, 17 and 22 instead of 4, 6, 9, 12 and 15, so a menu stands further off a card, and the containers are paler. In the CLI: `--spec 2021`. `ThemeDefinition` records the `spec`, and `ColorSpec`, `COLOR_SPECS` and `DEFAULT_COLOR_SPEC` are exported. Each theme carries its own CSS, so themes of both specs can share an app. ([#181](https://github.com/XManhTrinh/windmorph/pull/181))

## 0.2.26 — 2026-12-10

### Fixed

- `List` types `escapeKeyBehavior`, so `<List escapeKeyBehavior="none">` compiles and a list with `selectionMode` inside a `Dialog` can leave Escape to the dialog instead of unchecking every row first. `Autocomplete` types the input's own attributes (`maxLength`, `minLength`, `pattern`, `inputMode`, `autoCorrect`, `enterKeyHint`), as `TextField` does. Both already worked at run time; only the types were missing. ([#178](https://github.com/XManhTrinh/windmorph/pull/178))

## 0.2.25 — 2026-12-09

### Fixed

- Autocomplete, with `selectionMode="multiple"` and both `inputValue` and `value` controlled, Escape now closes the list, and so does Enter with no option highlighted. The list reopened at once, so `aria-expanded` stayed true and the chips and clear button stayed hidden from screen readers. The text and the chosen options are left as they were. ([#176](https://github.com/XManhTrinh/windmorph/pull/176))

## 0.2.24 — 2026-12-09

### Fixed

- Autocomplete, with `selectionMode="multiple"` and options loaded from a server (`items`), a chosen option keeps its chip, with the text it last had, when the next `items` no longer hold it, and Backspace in an empty field removes the last chosen option, shown or not. A chip also shows its option's `leadingIcon` in the input chip's avatar slot. ([#174](https://github.com/XManhTrinh/windmorph/pull/174))

## 0.2.23 — 2026-12-07

### Fixed

- A replace that loads a new document while a modal surface with `closeOnBack` is open (a router's replace that ends as a full page load) no longer leaves the page it left under the new one, where Back stopped at an address that may be gone. Where the browser has the Navigation API, the load is made from the page's own entry. In Firefox and in browsers without the Navigation API the entry still stays: `closeOnBack`'s docs say to turn it off on a dialog whose action may leave by a full page load. ([#170](https://github.com/XManhTrinh/windmorph/pull/170))

## 0.2.22 — 2026-12-07

### Fixed

- `useScrollRestoration` keeps a page's position when the person leaves it by a press made before the page has hydrated (a slow device, a link pressed as soon as it shows): React delivers that press once it has hydrated, before the hook was listening, so Back returned the pane to the page's old position, or its top on a first visit. The hook now also takes the page's position as it starts listening. A reloaded page the person scrolls before it has hydrated now stays where they put it, where the restore used to pull it back to the kept position and hold it there; with a fragment in the address the kept position still wins. A press made before the page's script has run at all is followed by the browser as a new page, and its position is still not kept. ([#167](https://github.com/XManhTrinh/windmorph/pull/167))

## 0.2.21 — 2026-12-06

### Added

- `CheckboxIndicator`, the checkbox's box drawn alone (no input, hidden from assistive tech), for a row or card that is itself the checkbox. ([#164](https://github.com/XManhTrinh/windmorph/pull/164))
- `MenuItem` takes `control="checkbox"` with `checked`, `defaultChecked` and `onCheckedChange` for one on/off setting beside a menu's actions: a checkbox item with a state of its own, drawn as M3's selected item with its check, that keeps the menu open and stays out of the menu's selection. ([#164](https://github.com/XManhTrinh/windmorph/pull/164))
- `SideSheet`'s `closeButton={false}` leaves out the header's close button while the app's header shows a close of its own, such as a contextual bar in selection mode. ([#164](https://github.com/XManhTrinh/windmorph/pull/164))

### Fixed

- When the page replaces its history entry as a dialog, modal sheet, picker dialog, modal navigation rail or full-screen search view closes by its own button, Escape or a press outside, or after it closes (a router's `replace` from the dialog's action, the address changed in place with `history.replaceState`, a close that takes its own query off the address), the surface's leftover history entry is now taken away and the page's address and state move onto the page's own entry, so Back leaves the page as it would have with no dialog, instead of returning to the old address or opening the dialog again. A surface closed with its entry untouched still leaves it, and the next Back steps over it, so a navigation started as it closes ("Save", then a new page) is never cancelled; so does one whose address the page replaced in an earlier press while it stayed open (a draft kept in the address), and the next Back steps over it and the page's old address together. A dialog opened over one whose address the page replaced or pushed while it stayed open (a router's `replace` or `push`) now closes alone on Back, where it used to close both and lose what was typed in the first; after a push, closing the first by its button leaves the page where it is, and a dialog opened there afterwards closes alone on Back too. A Back from a dialog's leftover entry that jumps several entries (the Back button's list), or a Forward from one, onto an entry at the same address now stops there. Needs the Navigation API (current Chromium, Firefox and Safari) for a replace that drops the history state at another address. ([#164](https://github.com/XManhTrinh/windmorph/pull/164))
- A dialog or sheet opened from the keyboard no longer shows its first icon button's tooltip as it takes focus, so the first Escape closes the surface; the button keeps its focus ring, and tabbing back to it shows the tooltip. A dialog or sheet whose focused control leaves (a side sheet's contextual close, an action that ends selection mode, a step's button replaced, a row's menu whose Remove removes its own trigger) moves focus to its first control the same way (a dialog's least destructive action when its actions come first), where a standard sheet dropped it to the page. ([#164](https://github.com/XManhTrinh/windmorph/pull/164))
- In Safari and other WebKit browsers, the arrow keys of Tabs, menus, lists, toolbars, sliders, radio and button groups and the date and time fields in a right-to-left region of a left-to-right page (and `DomDirectionLocale`'s) went the wrong way. WebKit reads a locale's direction from its language, so `localeWithDirection`'s `en-Arab-US` was left to right there; where the engine reads the tag the other way, the tag now drops the language (`en-US` → `und-Arab-US`), which every engine reads right to left. Other browsers keep the tag they had. In WebKit, React Aria's own words in such a region are English and its own formats the browser's default locale's; the components' own dates, times and numbers still follow the page's locale. ([#164](https://github.com/XManhTrinh/windmorph/pull/164))

## 0.2.20 — 2026-12-06

### Added

- Back (the browser's button, Android's back gesture, the iPhone's edge swipe) closes the dialog, modal sheet, picker dialog, modal navigation rail or full-screen search view on top instead of leaving the page, through the same `onOpenChange(false)` as Escape; menus and select lists close on Android's back gesture. `closeOnBack={false}` leaves Back to the page, on the menus, `FabMenu`, `Select`, `Autocomplete`, `DateField` and `TimeField` too. A surface still open after a Back (it asked first) takes the next Back once its history entry comes back, at the next press, or key other than Escape; a Back before that leaves the page. A dialog whose open state follows the route: `closeOnBack={false}`. With `closedBy="none"`, `closeOnBack` keeps Back on the page: the surface stays open and `onOpenChange` isn't called. `useCloseOnBack` and `closeOnBackEnabled` in `@windmorph/react/primitives` give an app's own overlays the same. ([#154](https://github.com/XManhTrinh/windmorph/pull/154))

### Fixed

- A control whose touch target reaches past a basic dialog's content (a 40px icon button at its edge) no longer scrolls the dialog sideways, and its whole target takes a press; the content now holds the dialog's 24px side padding itself, so a height set on `DialogContent` no longer includes its top and bottom padding, while a width still sets the text's, and side padding an app sets with padding classes in the content's `className` or `classNames.panel` (`px-4`, `p-0`) lays out as before; side padding from an inline `style` or the app's own CSS now sets the text's inset directly, where it used to add to the 24px (add 24px to keep the old inset). The scrolling content's focus ring is drawn inside it. A menu embedded in a sheet or shown in place no longer scrolls sideways at its dividers. ([#157](https://github.com/XManhTrinh/windmorph/pull/157))
- A closing `Menu` shows the items it showed when it closed, and a closing menu stays inside the window, so the page never scrolls while it fades. ([#156](https://github.com/XManhTrinh/windmorph/pull/156))
- An open menu, popover or modal dialog no longer hides `SnackbarHost`, or the region that announces a snackbar shown without a host, from screen readers: a snackbar shown meanwhile is announced, F6 reaches its action and pressing it leaves the overlay open. The host is now on the snackbar layer, `z-(--md-sys-z-snackbar)`, above a dialog's scrim (a `z-*` class of yours still replaces it; a host placed `absolute` inside a container now paints above the page's sticky headers too, unless the container has `isolate`). Presses beside a snackbar now go through the host's row to what's under it. When a dialog closes while focus is in a snackbar, Escape or the snackbar leaving now returns focus to the button that opened the dialog, not the page. ([#155](https://github.com/XManhTrinh/windmorph/pull/155))
- A `Dialog` in a `DialogTrigger`, and a modal `BottomSheet` or `SideSheet` in a `SheetTrigger`, calls its own `onOpenChange` as the trigger opens and closes it, so a component built on it hears Cancel, Escape and Back. A handler passed to both the trigger and its `Dialog` or sheet now runs twice for each change. ([#154](https://github.com/XManhTrinh/windmorph/pull/154))

## 0.2.19 — 2026-12-03

### Added

- `useGuardedNavigate` takes `replace` and the router's own options. ([#150](https://github.com/XManhTrinh/windmorph/pull/150))
- `LinkProvider` sets the component that draws every `href`, for React Router, TanStack Router and others. `@windmorph/react/primitives` has `useLinkElement`, `LinkElement`, `isLinkProps` and `linkRel` for components of your own. ([#150](https://github.com/XManhTrinh/windmorph/pull/150))
- `render` takes your router's own link, with all of its options, on every component that takes `href` (`<Button render={<Link href="/trips" replace />}>`), and `Carousel` has `itemRender`. The items of interactive lists take only `href`. ([#150](https://github.com/XManhTrinh/windmorph/pull/150))

### Changed

- In Next.js, library links are drawn by `next/link`, so they prefetch and show a page's loading state at once. Needs Next.js 15.3 or later, and with Windmorph Pro, 0.2.26 or later: update the two together. Before updating: an address that does something when it is asked for (signing out, an export) must be a button, since Next.js may now ask for it when it is on the screen; in the Pages Router pass `link={Link}` to `NextRouterProvider`; a `RouterProvider` of your own inside it stays, and your link goes in `link` too; a test that expects a link to call a mocked `router.push` should look at the link's address instead. A link that becomes disabled, or stops being it, is drawn afresh with its content: for a wait use `pending`. To turn prefetching off, pass a `link` that sets `prefetch={false}`. ([#150](https://github.com/XManhTrinh/windmorph/pull/150))

### Fixed

- Buttons keep the `tabIndex` they are given. A `Button`, `IconButton`, `Fab` or pressable `Card` was always drawn with `tabindex="0"`, so one that a list's arrow keys reach (a row's More button, with its `MenuTrigger`) couldn't be left out of the Tab order. A link's element in `render` keeps its own too. ([#150](https://github.com/XManhTrinh/windmorph/pull/150))
- A `FabMenuItem` with `presentation="menu"` keeps its link's `target`, `rel` and `download`, as in the list. ([#150](https://github.com/XManhTrinh/windmorph/pull/150))
- A disabled link in a `List` is still a link for a screen reader. ([#150](https://github.com/XManhTrinh/windmorph/pull/150))
- Space on a `MenuItem` link opens it once, not twice, and a link closes its menu also where several items can be chosen. ([#150](https://github.com/XManhTrinh/windmorph/pull/150))
- With React Aria 3.54, which new installs get, typing a letter in a `Menu` or `Select` goes to the next item that starts with it again. ([#150](https://github.com/XManhTrinh/windmorph/pull/150))

## 0.2.18 — 2026-12-01

### Added

- `List` puts its items in order with `onReorder(keys, move)`. Each item gets a handle that drags it with a mouse, a finger or a pen (it follows the pointer, the items it passes slide aside, Escape puts it back) and, pressed, opens a menu: Move up, Move down, Move to top, Move to bottom, the way with the keyboard and without a drag. The dragged item takes M3's dragged look (level 4, large corners, the dragged state layer). Every move is said politely, focus stays with the moved item, and a disabled item keeps its place. `reorderHandle` puts the handle at the end (default) or first, `dragHandleIcon` replaces its icon, `labels` (or a `LabelsProvider`'s `List` key) sets its words, and `classNames.handle` and `classNames.reorderMenu` style it. `useListItemReorder()` gives an item's own menu the same moves. A reorderable list is a grid list; it can't hold sections or nested items, or be a radio list. The handle and its menu load only in a list that reorders. ([#147](https://github.com/XManhTrinh/windmorph/pull/147))

## 0.2.17 — 2026-11-30

### Fixed

- `usePresence` keeps an element that opens again while its exit is still finishing. Showing it cancels the exit's running transitions, and their end could arrive before the hook noticed the reopening, so the element went away while open (a media bar's time bubble, hovered again just after it began to fade, never came back). ([#142](https://github.com/XManhTrinh/windmorph/pull/142))

## 0.2.16 — 2026-11-28

### Added

- `useKeyboardInset` reads the on-screen keyboard from the VirtualKeyboard API where the page lays the keyboard over its content (`navigator.virtualKeyboard.overlaysContent`), where the visual viewport doesn't shrink: the inset runs from the keyboard's top edge to the window's bottom, so a floating or split keyboard partway up the screen is counted where it is, and it follows the keyboard's `geometrychange` event and the visual viewport's resizes, so turning `overlaysContent` on or off with the keyboard open reads it again. Elsewhere it reads the visual viewport as before. A bottom sheet now stays above the keyboard on such pages too. ([#135](https://github.com/XManhTrinh/windmorph/pull/135))
- `OptionPopover` takes a `placement` (`bottom`, `bottom-start`, `bottom-end`, `top`, `top-start`, `top-end`; default `bottom-start`, as before), so a field near the bottom of the window can open its list above itself, flipping below when there's no room. Its reveal grows from the edge next to the trigger, and `start` / `end` follow the trigger's laid-out direction. The type is exported as `OptionPopoverPlacement`. ([#135](https://github.com/XManhTrinh/windmorph/pull/135))

## 0.2.15 — 2026-11-28

### Fixed

- A `Select` given both `aria-label` and `aria-labelledby`, or a `label` and `aria-labelledby`, names its searchable list, that list's dialog and its bottom sheet as it names its plain list, so every part reads one name. ([#133](https://github.com/XManhTrinh/windmorph/pull/133))
- A `Select` named by `aria-labelledby` (a heading above it) with no `label` gives that name to its bottom sheet and its searchable list too, as to the field; they had none (an empty `aria-label` on the sheet). A `label` that isn't a string names the sheet the same way, and a searchable list is named by the field's label alone, without the search's "Suggestions". ([#131](https://github.com/XManhTrinh/windmorph/pull/131))
- A `TopAppBar`'s long top-row title and subtitle end in an ellipsis within their column. Start-aligned or centred, they ran past it, over the icons and out of a narrow parent (a two-row bar's collapsed title too, hidden at rest but still widening the page). ([#133](https://github.com/XManhTrinh/windmorph/pull/133))

## 0.2.14 — 2026-11-27

### Fixed

- An open menu, popover, dialog or sheet no longer restyles its whole content on every render: its text direction is written only when it changes. ([#128](https://github.com/XManhTrinh/windmorph/pull/128))
- A closed menu, dialog, sheet, tooltip or other overlay no longer stays in memory when a transition inside it (a reveal outlasting the fade) is still running as it leaves: the overlay now leaves once those transitions have ended too, within the 800ms fallback. ([#128](https://github.com/XManhTrinh/windmorph/pull/128))
- `normalizeSearch` and `matchesSearch` (Select, Autocomplete) fold ø, ł, ß, æ, œ, þ, ð and the dotless ı too, so "lodz" finds "Łódź" and "strasse" finds "Straße". `ß` becomes two letters, so a normalized string can be longer than the text. ([#128](https://github.com/XManhTrinh/windmorph/pull/128))

## 0.2.13 — 2026-11-26

### Added

- `useKeyboardInset` from `@windmorph/react/primitives`, the height the on-screen keyboard covers at the window's bottom, for a panel that takes the keyboard's place. ([#124](https://github.com/XManhTrinh/windmorph/pull/124))

### Fixed

- A shut standard `SideSheet` no longer makes the page scroll sideways: its clipping box now clips positioned content too, such as screen-reader-only text. ([#125](https://github.com/XManhTrinh/windmorph/pull/125))

## 0.2.12 — 2026-11-23

### Fixed

- A full-screen dialog (`fullScreen="always"`, or `"compact"` below 600px) paints `--md-comp-dialog-container-color`, as the basic dialog does, instead of always `surface-container-high`, while it opens too. ([#118](https://github.com/XManhTrinh/windmorph/pull/118))

## 0.2.11 — 2026-11-22

### Added

- `ListItemVideo`'s `duration` takes seconds, shown as a clock in the page's digits ("4:12", "1:02:03") and read in words ("Length 4 minutes, 12 seconds", `labels.duration` or the `LabelsProvider`'s `ListItemVideo` key); a string is still shown and read as written. `formatClock` and `formatDurationWords` in `@windmorph/react/primitives` say a media's length the same way anywhere. ([#105](https://github.com/XManhTrinh/windmorph/pull/105))
- `useReorder` in `@windmorph/react/primitives`, the engine of a list whose rows a person puts in order: a drag from a row's handle that the row follows while the rows it passes slide aside, moves by action (up, down, to the top or the bottom), cancelling, rows that can't move, and scrolling near an edge. The handle's props carry `touch-action: none`, so a finger on it drags instead of scrolling the page. It has no look and no words of its own; the core `List`'s drag-to-reorder will be built on it. ([#105](https://github.com/XManhTrinh/windmorph/pull/105))
- A `MenuGroup` can be a group of choices beside the menu's plain actions: it takes `selectionMode`, `selectedKeys`, `defaultSelectedKeys`, `onSelectionChange` and `deselectable` for its own items, which become radio or checkbox items with a selection of their own, while the menu's other items stay actions that close it. Closing follows the group's mode, as a whole selectable menu's does, and a group with `selectionMode="none"` holds plain actions, in a selectable menu too. ([#99](https://github.com/XManhTrinh/windmorph/pull/99))
- A `Menu` can show its submenus in place and open inside an element, as a video player's settings menu does. `submenuPresentation="replace"` shows a popover's submenu in place of the menu, on the same surface below a back button and the item's label; the surface keeps its corner and its side of the trigger, and its height springs to each page. `submenuTransition` fades the pages (the default) or slides them in M3's forward and backward pattern, in a popover and a bottom sheet alike. `afterSelect="back"` on a submenu's `Menu` makes a choice return to the page that opened it, which shows the new choice, instead of closing the menu. `portalContainer` opens the popover inside an element, kept within what shows of it, moving with it and shown with it in full screen, and placed again when it or the window resizes; an element that draws none of its children (a `<video>`) warns in development, and the page's `body` or `<html>` counts as none. The row above a page takes `classNames.header`, `back` and `title`, and the root menu's `backIcon`. `MenuSubmenuPresentation`, `MenuSubmenuTransition` and `MenuAfterSelect` are exported. Their code, with the bottom sheet's menu, loads when the browser is idle, on the trigger's hover or focus, or when the menu first opens, so a menu whose submenus open beside it doesn't carry it; a menu opened while its code loads closes on Escape, a press outside or focus moving on, a menu closed meanwhile never shows, and a failed load closes the menu and tries again on the next open (or, for a menu its app holds open, after a pause). Closing the whole menu from a page keeps the page, and focus in it, as the menu leaves. ([#102](https://github.com/XManhTrinh/windmorph/pull/102))
- `usePageHeight` in `@windmorph/react/primitives`, the Menu's measure of a page shown in a surface whose pages replace each other, taken in the same commit as the page changes, so a paged surface of an app's own springs its height from the first frame. ([#105](https://github.com/XManhTrinh/windmorph/pull/105))

### Changed

- Under reduced motion `useEntrance` is always entered (the preference is read as the element mounts, so a new setting reaches it on a remount, and an entrance entered under it stays entered), so an entrance no longer waits in its start state (an `AnimatedNumber` at its start, flat bars) until it is scrolled to, only to jump in: it shows its final picture at once. A fade-in that waits for `entered` doesn't play under reduced motion either. ([#100](https://github.com/XManhTrinh/windmorph/pull/100))
- `useLocale().locale` is the page's locale in a toolbar, list, tab or menu laid out in the other direction too (it was React Aria's locale in another script there, `en-Arab-US` on an `en-US` page), while `direction` stays the region's, so the two may not match there: read `direction` rather than working it out from the locale, and don't pass this locale to a provider of your own inside such a region. ([#101](https://github.com/XManhTrinh/windmorph/pull/101))
- A submenu shown in a menu's bottom sheet takes the root menu's `variant`, as a submenu shown in place in a popover does, so all of a menu's pages share one variant and a page never looks different from the one that opened it; it took its own. ([#102](https://github.com/XManhTrinh/windmorph/pull/102))

### Fixed

- The `dark:` variant follows the nearest part with a mode. Inside a light `ThemeScope` on a dark page (or a `system` page on a dark device) it no longer applies, and inside a dark scope within that light one it applies again, for scopes nested up to three deep. Its specificity is still a class's. ([#114](https://github.com/XManhTrinh/windmorph/pull/114))
- `Dialog`, `BottomSheet` and `SideSheet` take their first focus whatever opened them. Opened by a screen reader's click, or by Space on a native input such as a `Switch` or `Checkbox` (a click with no `detail`), they held no focus, which ended on the page. Their first control (or the `autoFocus` one, or a dialog's least destructive action) now takes it at the end of the enter motion, or at once under reduced motion. ([#113](https://github.com/XManhTrinh/windmorph/pull/113))
- `useEntrance` and `AnimatedNumber` show their final picture when the page is printed. A print runs no frames, so content never scrolled to, or mid-entrance, printed in its start state (flat bars, a line not drawn yet, a count at 0). On `beforeprint`, `useEntrance` enters and reports itself out of view until `afterprint`, committed in one render for every entrance on the page before the print is laid out (an entrance mounted during the print, as a print-only section an app renders from its own `beforeprint` handler, starts entered), so what React renders from it prints in its final state (start a print from a press or a `setTimeout`, not from inside an effect, which React can't flush); Motion writes styles bound to a Motion value on its next frame, which a print doesn't run, so a mark drawn from one needs a CSS print value (its resting geometry as a CSS variable, applied under `@media print`). `AnimatedNumber` prints its final value by CSS alone, so it holds even for a print started from an effect, which is laid out before React renders again. ([#100](https://github.com/XManhTrinh/windmorph/pull/100))
- The icon slots (IconButton, Button, FAB and FAB menu, chips, the split button, toolbars, tabs, navigation items, menus, switches, sliders, TextField, the search bar's leading icon, dialogs, list media and selection checks, and the pickers) now also size a single child that holds an `svg` directly, not only a bare `svg`: an icon in a wrapper of its own (an icon with a mark on its corner) shrank to nothing, and only the mark showed. Any other child keeps its own size: a `BadgedBox` keeps its 24px icon and its badge on the icon's corner, a letter or emoji stays centred, and in TextField's icons and the search bar's leading icon an app's own link or button keeps its size. A list item's leading and trailing slots, the search bar's trailing slot and `BadgedBox`'s anchor still size only a bare `svg`, since they hold media, avatars and controls of their own size. ([#103](https://github.com/XManhTrinh/windmorph/pull/103))
- `localeWithDirection` and `DomDirectionLocale` (used by the toolbars, lists, sliders, radio groups, button groups, menus, tabs, and the date and time fields) keep the locale's hour cycle and calendar. Only the script changed before, so `zh-Hant-TW` or `en-GB` regions in the other direction changed their clock; the tag now keeps whichever of these the new script would change (`zh-Hant-TW` → `zh-Arab-TW-u-hc-h12`), and React Aria still reads the requested direction from it. The digits are the new script's in the tag (`ar-EG` → `ar-Latn-EG`), so an app's own React Aria number or date-segment input in a left-to-right region of an Arabic page still takes Latin digits; the components' own numbers there (a calendar's days, the time picker's dial, a progress indicator's value) are written in the page's digits. ([#101](https://github.com/XManhTrinh/windmorph/pull/101))
- Inside a toolbar, list, tab or menu laid out in the other direction, the components write and read their dates, times and numbers in the page's locale. Such a region gives React Aria the locale in another script for its arrow keys, which formats as the language's default, so an `en-GB` `DateField` in a right-to-left region showed MM/DD/YYYY and saved 03/04/2030 as 4 March, and `fr-CA`'s 15 h 05 came out 15:05. The date and time fields, the pickers' headlines, weekdays and days (each day's name included), Slider's value, Badge, Carousel, `AnimatedNumber` and the typeahead of `Menu`, `Select` and `List` now keep the page's locale there; only React Aria's own words, such as "selected" around a day's date or the calendar grid's month name, follow the changed one. ([#101](https://github.com/XManhTrinh/windmorph/pull/101))
- A `Menu` inside a `MenuTrigger` has one name in the popover and the bottom sheet alike. With its own `aria-label` or `aria-labelledby` (`aria-labelledby` when it has both) it's named by it in both; without, it's named after its trigger in both. The popover read the trigger's name ("More options") while the compact window's sheet read the menu's own ("Settings"). ([#99](https://github.com/XManhTrinh/windmorph/pull/99))
- An overlay opened in a container of the caller's (`Overlay`'s `portalContainer`) or of an app's React Aria `UNSAFE_PortalProvider` carries only the theme attributes that differ from what the container inherits, as in the element in full screen, so an app's own `:root` token values reach a menu or dialog there; it wrote every attribute, which declared the theme's values again. In a menu, Home, End, Page Up and Page Down only move focus: their default no longer scrolls an element around the menu. In a bottom sheet, a menu's first page fades in again as it shows after Back, as its other pages do. In a menu's bottom sheet, an action or a choice on a submenu's page keeps focus on the page as the sheet closes, instead of dropping it to the page's `<body>` until the sheet has gone; Escape and Left (Right in right to left) on the back button go back one page instead of closing the sheet; a submenu's own `className` and `style` reach its page; a sheet whose code fails to load closes, rather than leaving its trigger open over nothing, and tries again on the next open; and in a right-to-left region of a left-to-right app, the sheet's arrow keys follow the region (Right opened a page there, and Left did nothing). A `Select` whose bottom sheet fails to load closes the same way, and tries again on its next open, as do a `TimeField` and a `DateField` whose picker fails to load. A menu's bottom sheet, a `Select`'s, a `TimeField`'s dialog or docked list and a `DateField`'s compact dialog, opened while its code loads, close on Escape, a press outside or focus moving on, leave out `aria-controls` until there's something to point at, and no longer open and take focus from wherever it went once the code comes; an arrow key on the trigger keeps such a menu open, a window or tab switch no longer closes it, typing in a field's text box dismisses its full-screen picker, and a press in a context menu's region dismisses its menu, as do typing and ↓ / ↑ there (the arrow keeping its own use), or on the page when the region takes no focus; only a Tab from the trigger counts as moving on when focus then leaves for nothing. `ButtonGroup`'s overflow menu does the same while it loads, and closes when it fails to load. ([#102](https://github.com/XManhTrinh/windmorph/pull/102))
- `ThemeProvider` stores only the person's own selection. A dimension the app controls (a `mode` passed while the page is open) is no longer written to the cookie or localStorage; the value stored for it stays, so the person's choice comes back when the app stops passing it. `serializeThemeState` takes a partial state and leaves out the dimensions not given. ([#108](https://github.com/XManhTrinh/windmorph/pull/108))

## 0.2.10 — 2026-11-18

### Added

- Motion on values in `@windmorph/react/primitives`: `useM3SpringValue` and `useM3SpringValues` spring a number or a list of numbers on the theme's springs, keeping their speed when a new target arrives (`resample` reads a list at another length, and `keys` match a list by name, so a sliding window's kept elements carry on, with `rest` setting where a new one starts); `AnimatedNumber` counts between values; `staggerDelays` and `useEntrance` play an entrance one item after another, once, when it is first seen. ([#96](https://github.com/XManhTrinh/windmorph/pull/96))
- `useNearestReveal` in `@windmorph/react/primitives`, for collections built on React Aria's hooks outside the core: arrow keys bring an item into view without first centring the whole collection, so the page moves only as far as the item needs. ([#96](https://github.com/XManhTrinh/windmorph/pull/96))
- `themeSelector` in `@windmorph/react/primitives`, the selector of one theme, contrast level and mode in the theme CSS, for values of your own that follow the themes as the colour roles do. ([#96](https://github.com/XManhTrinh/windmorph/pull/96))

### Changed

- Needs `motion` 14.12 or later (the peer range is now `^14.12.0`): the motion primitives rely on its `useTransform` catching up with a value set as it subscribes again. ([#96](https://github.com/XManhTrinh/windmorph/pull/96))

### Fixed

- A polite announcement waiting for its live region (a focused button turning pending) writes through the region's own document, so it no longer throws when its page goes away first. ([#96](https://github.com/XManhTrinh/windmorph/pull/96))

## 0.2.9 — 2026-11-16

### Added

- A `Carousel`'s items can be links (`itemHref`, with `itemTarget` and `itemRel`): real links a `RouterProvider` routes, that a modifier or the context menu opens in a new tab, named by their content, with `classNames.link`. Each item now says its size, `data-size` (`large`, `medium` or `small`) and `--m3-carousel-item-openness` (0 to 1), so words over an item can fade as it shrinks to a strip, and `onFocalChange` names the item in the large place once scrolling settles (multi-browse and hero). ([#90](https://github.com/XManhTrinh/windmorph/pull/90))
- The library's consistent names for props that had two: `heroAlign` on `Carousel`, `verticalAlign` on `ListItem`, `itemAlign` on `NavigationRail` (with a `data-item-align` attribute), `current` and `currentIcon` on `NavigationBarItem` and `NavigationRailItem`, and `openDelay` on `TooltipTrigger`, `RichTooltipTrigger` and `SubmenuTrigger`. ([#88](https://github.com/XManhTrinh/windmorph/pull/88))
- `controlPlacement="end"` on `Switch`, `Checkbox`, `Radio` and `RadioGroup` puts the control after its label, which grows to fill the row: a settings row with its words at the start and its switch at the end, the whole row being the label. `start` (before the label) stays the default. The same name as `ListItem`'s; the `ControlPlacement` type is exported, and the `SelectionControl` primitive (`/primitives`) takes it too, for selection controls built outside the core. ([#90](https://github.com/XManhTrinh/windmorph/pull/90))
- `basePath` and `trailingSlash` on `NextRouterProvider`, the app's settings from `next.config`, so library links show the address Next's own `Link` writes (the base path in front, and the trailing slash `trailingSlash` asks for); navigation still goes through the router, which adds the base path itself. ([#92](https://github.com/XManhTrinh/windmorph/pull/92))
- `useSliderTouchTrack` in `@windmorph/react/primitives`, the Slider's touch handling for a slider of your own built on React Aria's `useSlider`: a tap sets the value as the finger lifts, a drag starts after 8px along the track, and a swipe across it scrolls the page. Beside it, `sliderThumbInputProps` makes React Aria's thumb input props right for assistive technology (named by a visible label, no empty descriptions, a screen reader's change committed) and `sliderArrowRaises` tells which arrow keys raise the value, mirrored right to left. ([#90](https://github.com/XManhTrinh/windmorph/pull/90))
- `valueText` on `Slider` and `RangeSlider` puts the value in words for screen readers (each thumb's `aria-valuetext`) where a number format can't, such as a time: "1 minute 25 seconds of 10 minutes". It gets each thumb's index too, so a range can say which end it is. The value indicator keeps `formatOptions`. ([#90](https://github.com/XManhTrinh/windmorph/pull/90))
- `ThemeScope` takes `as="span"`, so a scope can sit in content that takes only phrasing content (a `<button>`, a `<p>`, a `<label>`) without a `div` there. Its `ref` is typed for either element. Everything else works the same, overlays opened inside included. ([#90](https://github.com/XManhTrinh/windmorph/pull/90))

### Changed

- Needs `react-aria` 3.53.1 and `react-stately` 3.51.0 or later (were 3.52.1 and 3.50.0): the modifier-key focus rules follow React Aria 3.53's, which show an invalid field's ring after a failed form check. ([#94](https://github.com/XManhTrinh/windmorph/pull/94))
- `Snackbar`'s `onClose` is its close callback, the name `onDismiss` had (which stays as a deprecated alias): given, the snackbar shows its close (×) button, and the button and Escape call it. It used to reach the root element as a DOM attribute and did nothing, so a snackbar that passed `onClose` now shows the close button. ([#93](https://github.com/XManhTrinh/windmorph/pull/93))
- The recipes (`buttonStyles` and every other `*Styles` export) run on tailwind-variants 4, with the same merger as `cn`, so they produce the same classes as before. An app that imports `tailwind-variants` itself can move to 4 too. ([#92](https://github.com/XManhTrinh/windmorph/pull/92))

### Deprecated

- `classNames.trailing` on `AssistChip`, `SuggestionChip` and `InputChip`. It landed on nothing, since only a filter chip has a trailing icon; `FilterChip` keeps it for its `trailingIcon`. The docs' props tables leave deprecated keys out. ([#86](https://github.com/XManhTrinh/windmorph/pull/86))
- The old names of those props, which still work and go in a later minor release: `heroAlignment`, `verticalAlignment`, `itemAlignment` (and the `data-item-alignment` attribute), the navigation items' `selected` and `selectedIcon` (they mark the current page with `aria-current`, not a selection), `Snackbar`'s `onDismiss`, and the triggers' `delay`. Editors strike them through, naming the replacement; when both are given, the new name wins. ([#88](https://github.com/XManhTrinh/windmorph/pull/88))

### Fixed

- In a multiple `Autocomplete`, rows of input chips are 48px apart, top to top (16px between them), so a chip no longer takes presses meant for the chip above it. Each further row adds 48px to the field instead of 40px. ([#86](https://github.com/XManhTrinh/windmorph/pull/86))
- In a `Carousel`, Enter or Space on an item right after a mouse drag across it activates the item (only the click that ends a drag is ignored), and a mouse drag that starts on a picture scrolls the carousel instead of dragging the picture away. ([#92](https://github.com/XManhTrinh/windmorph/pull/92))
- After a press on a `Carousel` item and then a press elsewhere, Tab back into the carousel brings the focused item into view again; the press's "don't move" flag lasted until a key was pressed inside the carousel. ([#93](https://github.com/XManhTrinh/windmorph/pull/93))
- A focused chip at either end of a scrolling `ChipSet` (`layout="scroll"`) shows its whole focus ring. The row's 4px padding at each end cut 1px off the 5px ring; it now pads by the ring's own size, and a chip that focus scrolls into the row keeps its ring in view. ([#86](https://github.com/XManhTrinh/windmorph/pull/86))
- Links inside a `RouterProvider` with a `useHref` (an app's base path, say) show the router's address, as React Aria's own links do, so opening one in a new tab, copying it or a crawler reaches the right page. `Button`, `IconButton`, `Fab`, `ExtendedFab`, `ToolbarFab`, `Card`, `AssistChip`, `NavigationBarItem`, `NavigationRailItem`, `SplitButton`, `FabMenuItem`, link `ListItem`s and `ButtonBase` showed the raw `href`, though a plain click already went to the right page. A disabled link still has no address.
- A modifier key pressed alone no longer shows the focus ring of a control a pointer focused. On a Mac, Option alone (a shortcut's start, a window switcher) counted as keyboard use and left a ring behind; Caps Lock did everywhere. A key that does something, Escape and Tab included, still shows it, and a screen reader's focus keeps its rings. ([#89](https://github.com/XManhTrinh/windmorph/pull/89))
- Closing a dialog, sheet, menu or other overlay gives focus back to where it was without passing through the page. Focus was on `<body>` for one frame first, which a screen reader can announce as the page. It holds when a menu's action closes the dialog it was opened from too, and an app listening for React Aria's `react-aria-focus-scope-restore` event can still take it over. ([#86](https://github.com/XManhTrinh/windmorph/pull/86))
- An icon button or FAB in a dialog, menu or sheet opened from a button that has an app's tooltip shows its own label tooltip again. The tooltip trigger reached into the overlay, so a full-screen dialog's Close button and a sheet's close and back buttons showed no tooltip. An overlay now leaves behind every trigger it was opened from, so the action of a rich tooltip whose trigger sits inside a menu trigger no longer takes the menu trigger's props. ([#86](https://github.com/XManhTrinh/windmorph/pull/86))
- Tooltips, menus, sheets and dialogs show while an element is in full screen. They were portalled to `body`, which a browser in full screen doesn't draw; an overlay opened in full screen now goes into the element in full screen (unless it is a video or another element that draws no children, or the whole page) and stays there until it closes, so nothing open is rebuilt as full screen starts or ends, and an element inside an open dialog can go full screen. Its theme follows the element it is drawn in, so an app's own colours still reach it. A container given to the overlay, or one an app sets for a subtree with React Aria's `UNSAFE_PortalProvider`, still comes first. ([#89](https://github.com/XManhTrinh/windmorph/pull/89))
- Each option of a `RadioGroup` takes presses over its whole 48px touch target. Rows were 40px apart (34px at density -3), so a press on the bottom 4px of one option's control chose the option below. They are now 48px apart, top to top, at every density (8px between rows at the default density, 20px at -3), as a wrapping `ChipSet`'s rows are, so a radio group is 8px taller per option at the default density (14px at -3). ([#86](https://github.com/XManhTrinh/windmorph/pull/86))
- Escape in an `Autocomplete` with its list open, inside a bottom sheet, closes only the list. It closed a modal sheet along with it, and lowered an expanded standard sheet. A modal bottom sheet now closes on Escape as `Dialog` and `SideSheet` do, only when it is the topmost overlay; a standard sheet leaves an Escape to any control inside it whose popup is open. ([#86](https://github.com/XManhTrinh/windmorph/pull/86))
- A `Slider` or `RangeSlider` moved by a screen reader (VoiceOver's swipe up or down) calls `onChangeEnd`, as a key does. Before, only `onChange` came, so an app that commits on `onChangeEnd` never saw the change. ([#92](https://github.com/XManhTrinh/windmorph/pull/92))
- A touch on a `Slider` reads the slider as it is now rather than as it was when the finger went down, so a range that changes during a drag maps the finger to the new one, and a tap still waiting to tell itself from a drag is dropped once the slider is disabled, so it never sets a value the slider no longer takes. ([#94](https://github.com/XManhTrinh/windmorph/pull/94))

## 0.2.8 — 2026-11-15

### Fixed

- Escape pressed in a dialog or sheet opened from inside a `BottomSheet` no longer closes the bottom sheet behind it (or collapses an expanded standard one). The sheet handles Escape itself, and took the key from an overlay inside it that doesn't close on Escape (`closedBy="none"`, a dialog while it saves): the sheet closed, and the overlay with it. Escape that cancels a text being composed is left to the input method too. ([#84](https://github.com/XManhTrinh/windmorph/pull/84))
- A `Dialog` inside the content of a dialog that a `DialogTrigger` opened keeps its own open state. It took the trigger's instead of its own `open`, so it opened together with the outer dialog; each then made the other inert, and nothing in either could take focus or be pressed. A form's own dialog (an "Add a link", a "Discard changes?") now stays closed until its `open` says so, and closes alone. A modal `BottomSheet` or `SideSheet` inside a sheet that a `SheetTrigger` opened does the same, and so does a `Menu` or `Select` shown as a sheet there: after its first opening it followed the outer sheet, stayed up after a choice, and closing it closed the outer sheet. The outer panel alone now carries the `id` its trigger's `aria-controls` names. ([#82](https://github.com/XManhTrinh/windmorph/pull/82))

## 0.2.7 — 2026-11-14

### Fixed

- In a scrolling `ChipSet`, the arrow keys bring the whole of a chip with a remove button into view, its focus indicator included. Only the button that took focus was revealed, so the chip's other end could stay past the row's edge. ([#77](https://github.com/XManhTrinh/windmorph/pull/77))
- A `ChipSet` with `disabled` disables every chip in it. It reached only the filter chips that take part in a selection, so with the default `selectionMode="none"` the group announced itself disabled (`aria-disabled`) while every chip still worked. In a set with a selection, the assist, suggestion and input chips, and filter chips without a `value`, stayed enabled; they are disabled now too, and a chip cannot opt out, so keep one that must stay usable, such as a chip that clears the filters, outside the set. A set inside a disabled set is disabled as well. A chip's own `disabled` still works in a set that isn't disabled. ([#74](https://github.com/XManhTrinh/windmorph/pull/74))
- `ChipSet` calls `onSelectionChange` only when the selection changes. A press on the last selected chip of a set with `deselectable={false}` reported the selection it already had. ([#76](https://github.com/XManhTrinh/windmorph/pull/76))
- Enter on a day in a date picker dialog saves that day. The day was picked only when the key was let go, after the dialog had already saved, so a `PickerDialog` with `onConfirm` around a `DatePicker` or a `DateRangePicker`, and a `DateField`'s full-screen dialog, closed with the date picked before. The Enter that saves now picks the day as the key goes down. ([#77](https://github.com/XManhTrinh/windmorph/pull/77))
- A `FilterChip` keeps its selection and keyboard focus when `onRemove` is added or taken away, as an app does to show the remove button only on wider windows. The chip is one button without `onRemove` and a container of two with it, so the toggle was built anew: an uncontrolled chip went back to unselected, and focus fell to the page. ([#76](https://github.com/XManhTrinh/windmorph/pull/76))
- Enter or Space held long enough to repeat acts once in three places. On a time picker's dial, picking an hour moves focus to the minutes, where the repeat picked a minute too and moved the time to the nearest five; in a search bar, the repeat of the Enter that opened the view submitted the query as it stood; on a bottom sheet's drag handle, it went on to the next size and closed a modal sheet it had just opened fully. ([#77](https://github.com/XManhTrinh/windmorph/pull/77))
- An `InputChip` with only `onPress` shows its hover, focus and pressed states, darkens its border under keyboard focus, and keeps a pressed layer while a menu opened from it is open. The chip is a container round its action's button, which alone took those states, so the chip showed none of them. ([#77](https://github.com/XManhTrinh/windmorph/pull/77))
- Under reduced motion an outlined field's border changes width at once when the field takes or loses focus, and only its colour fades. The width kept its transition. ([#76](https://github.com/XManhTrinh/windmorph/pull/76))
- An outlined field's floated label sits in the middle of its notch, with 4px of space on each side. The gap in the outline began 1px too far in, and 2px while the field had focus, so the label had 3px before it and 5px after (2px and 6px focused), and the gap moved 1px each time the field took or lost focus. The outline's border now comes out of its padding, so the gap starts 12px from the field's edge at both of the outline's widths (1px, and 2px with focus). It applies to `TextField`, `Select`, `Autocomplete`, `DateField`, `TimeField` and the pickers' text inputs. ([#73](https://github.com/XManhTrinh/windmorph/pull/73))
- Tab inside a dialog opened from a single-select `ButtonGroup` or `ChipSet` stays in the dialog. Focus on a radio button there was taken for focus entering the group, which moved it to the group's selected button, behind the dialog. ([#77](https://github.com/XManhTrinh/windmorph/pull/77))
- Buttons in a dialog, menu or sheet opened from inside a `ButtonGroup`, a toolbar, an app bar or a search bar no longer take that container's button settings (`Overlay` resets `ButtonContext`). A button in a dialog opened from a `ButtonGroup` took the group's size, shape, variant, `disabled` and connected corners, and an icon button in one opened from a toolbar, an app bar or a search bar was `standard` at density 0. They are now as anywhere else on the page: pass `variant="standard"` to an icon button there to keep that look. ([#77](https://github.com/XManhTrinh/windmorph/pull/77))
- Chips and toggle buttons in a dialog, menu or sheet opened from inside a `ChipSet` or a `ButtonGroup` are no longer part of that set. A chip in such a dialog was disabled with the set, and one with a `value` joined the set's selection. ([#76](https://github.com/XManhTrinh/windmorph/pull/76))
- A tooltip in a dialog, menu or sheet opened from an app bar opens above its button again, as anywhere outside a bar. The app bar's setting, tooltips below, reached into the overlay, so the dialog's own close button showed its tooltip below it. ([#77](https://github.com/XManhTrinh/windmorph/pull/77))
- A chip's remove button no longer takes the props of an overlay trigger around the chip. Inside a `MenuTrigger`, a `TooltipTrigger` or a dialog's trigger, a `FilterChip` with `onRemove` and an `InputChip` with `onPress` and `onRemove` gave both their buttons the trigger's `id`, `aria-haspopup` and `aria-expanded`, a press on Remove also opened the overlay, and the overlay was placed against the remove button. The chip's main button alone is the trigger now. An `InputChip` with only `onRemove` has no main button, so a trigger around it no longer opens anything: put the trigger around another element. ([#74](https://github.com/XManhTrinh/windmorph/pull/74))
- A press on the end of the label of a chip with a remove button no longer removes the chip. The remove button's 48px touch target reached 7px over the label of a `FilterChip` with `onRemove` and of an `InputChip` with `onPress` and `onRemove`, and took the presses there from the toggle or the action. In those chips the target now stops where the label ends: it is 41px wide and 48px tall, and still reaches 7px past the chip's end. An `InputChip` with only `onRemove`, whose label takes no presses, keeps its 48px target. ([#74](https://github.com/XManhTrinh/windmorph/pull/74))
- A single-select `ButtonGroup` or `ChipSet` no longer leaves a listener on the document after each press. The listeners kept the group's element in memory after it was gone. ([#77](https://github.com/XManhTrinh/windmorph/pull/77))
- A chip that holds its main button (a `FilterChip` with `onRemove`, an `InputChip` with `onPress`) draws that button's focus indicator round the whole chip, and its remove button's inside the button, so an `overflow-hidden` class on the chip no longer cuts them off. With a remove button, such a chip also keeps its pressed layer while a menu opened from it is open, as a chip that is one button does. ([#76](https://github.com/XManhTrinh/windmorph/pull/76))
- A chip made of two parts puts its props on the right element. A `FilterChip` with `onRemove` sent every `data-*` attribute to its toggle while `className` and `style` went to its container, so a class written for a `data-*` attribute never matched, an app's `data-tokens` was not added to the chip's own, and `hidden`, `inert` or `aria-hidden` left the remove button behind. Those attributes, with `dir`, `lang` and `translate`, and `draggable` with the drag handlers, now go on the container, which also shows the dragged state (`dragged`, or `data-dragged`) that only the toggle carried; `ref`, `id`, the handlers and every other attribute stay on the toggle, which is still the chip's button. An `InputChip` with `onPress` puts the attributes that name or describe a control (`aria-label`, `aria-describedby`, `aria-expanded`, `aria-controls` …) on its action's button instead of its container, which has no role, so they did nothing there; a container given a `role` keeps them. ([#74](https://github.com/XManhTrinh/windmorph/pull/74))

## 0.2.6 — 2026-11-13

### Changed

- A wrapping `ChipSet` puts 16px between its rows instead of 8px (20px and 24px as `density` makes the chips smaller), so rows are 48px apart and every chip takes presses over its full 48px touch target. At 8px the targets of two rows overlapped and the row below took the space between them, which left a chip with another under it 40px. Chips in a row stay 8px apart, and a scrolling set is unchanged. To keep rows closer, pass a `gap-y-*` class in `className`. ([#70](https://github.com/XManhTrinh/windmorph/pull/70))

### Fixed

- Leaving a scrolling `ChipSet` with Tab no longer scrolls its row to the far end. Tab goes on from the set's last chip (its first with Shift), which took focus on the way and was scrolled into view. ([#71](https://github.com/XManhTrinh/windmorph/pull/71))
- TimePicker's dial numbers are named with the number as shown ("05 minutes of 60", "00 hours of 24"), so each name holds its visible text (WCAG 2.5.3). `labels.dialValue` now receives the number as the dial shows it. ([#61](https://github.com/XManhTrinh/windmorph/pull/61))
- `useScrollKeys` and `useScrollRestoration` (`@windmorph/react/primitives`) follow the element behind their ref when it arrives after the first render, is left out on some pages or is replaced, while the component that calls them stays mounted (a frame that lays some pages out without its pane). `useScrollKeys` took the element once, so the scroll keys kept going to an element no longer on the page and the tab stop was watched on it; `useScrollRestoration` didn't note a page shown without the element, so going back from such a page left the pane at its top. ([#69](https://github.com/XManhTrinh/windmorph/pull/69))
- `useScrollKeys` leaves the scroll keys with another scrolling element the person last pressed in, such as a side sheet's content beside the pane. Browsers scroll that element while nothing has focus, and the pane used to take the keys from it. The returned `tabIndex` now counts only what Tab would reach: a hidden input, or a control in an `inert`, `hidden` or disabled part, no longer takes the tab stop away from a page that is otherwise text. ([#71](https://github.com/XManhTrinh/windmorph/pull/71))
- `useScrollRestoration` keeps a page's position through a slow return to it. Going back or forward again, or pressing a link, while the page was still too short to reach its position replaced what was kept with where the page had got to; a key that repeats after the back shortcut ended the hold; and a change of `holdFor` or `storageKey` after the person had scrolled pulled the page back. A reload now restores only the page the document was loaded with, not the first page of a hook that mounts later, and a restored position is held on an element that arrives after the page has changed. ([#71](https://github.com/XManhTrinh/windmorph/pull/71))

## 0.2.5 — 2026-11-12

### Added

- `LocaleProvider`, which sets the locale of every component below it once: how dates, times and numbers are written (the order of a date, the 12- or 24-hour clock, digits, the first day of the week) and the direction the arrow keys follow. Without it the components still use the browser's language (`en-US` on the server), so an English page in a British browser got 24-hour time fields and `DD/MM/YYYY`; an app whose pages have a language of their own had to import React Aria's `I18nProvider` itself. Pass the page's language, the same on the server and in the browser: `<LocaleProvider locale="en-US">`. A provider inside another sets it for its part of the page. `useLocale` returns the locale and its direction, for an app's own formatting. ([#64](https://github.com/XManhTrinh/windmorph/pull/64))

### Fixed

- A `DateField`, and the date pickers' text input, write their text again when the locale changes. Before, the text kept the old locale's format while the field read it in the new one's order. A server-rendered field with a value changes locale by itself without a `LocaleProvider`, from the server's `en-US` to the browser's language, so 5 March, shown as `03/05/2030`, became 3 May when the field lost focus in a day-first browser. ([#64](https://github.com/XManhTrinh/windmorph/pull/64))
- `Dialog` no longer takes `isEntering`, an option React Aria 3.53 added to the type its props extend. The dialog runs its own entrance, so the prop did nothing; apps that install React Aria 3.53 saw it in the editor. ([#63](https://github.com/XManhTrinh/windmorph/pull/63))

## 0.2.4 — 2026-11-12

### Added

- `LabelsProvider`, one place for the words components show or announce by themselves ("Close", "Error", "Character count: 0 of 160"), so an app in another language writes them once instead of passing `labels` to every instance. Its `labels` are keyed by component (the `WindmorphLabels` type, such as `TextField`, `DialogHeader`, `Button`); a component uses its English default, then the provider's word, then its own `labels`, which still wins, and nested providers merge word by word. `useLabels` in `@windmorph/react/primitives` reads the provider from a component of your own. The `CarouselLabels` type is exported too. ([#55](https://github.com/XManhTrinh/windmorph/pull/55))
- `useScrollRestoration` and `useScrollKeys` in `@windmorph/react/primitives`, for a page that is a pane scrolling by itself, as in the app frame block. `useScrollRestoration(ref, { pageKey })` brings the pane's scroll position back on back, forward and reload, which browsers do only for the window, and starts a new page at its top; it works with any router, which passes its path and query as `pageKey`. `useScrollKeys(ref)` sends Page Down, End, Space and the arrows to the pane while nothing has focus, and returns the `tabIndex` for it: a tab stop only on a page with nothing of its own that takes focus. ([#50](https://github.com/XManhTrinh/windmorph/pull/50))
- `TimeField` takes `presentation="docked"`: on windows 600px wide or more, its clock opens a list of times under the field instead of the dialog, for forms with many times. The list holds every `step` minutes (a new prop, 30 by default) within `min` and `max`, opens on the field's time, and a press or Enter picks a time and closes it; any other time can still be typed, and narrower windows keep the dialog. `classNames.list` and `classNames.option` style it. The dialog stays the default. ([#57](https://github.com/XManhTrinh/windmorph/pull/57))

### Fixed

- A selected `Menu` item's tick, leading icon, description and trailing icon follow the selected label's token (`--md-comp-menus-standard-menu-item-selected-label-text-color`), in `Select`'s and `Autocomplete`'s option lists too. They were a fixed colour, so an app that set the selected tokens got its label colour and a tick in the old one, which could be invisible against the new container. ([#52](https://github.com/XManhTrinh/windmorph/pull/52))

## 0.2.3 — 2026-11-11

### Added

- `href`, `target`, `rel` and `download` on `MenuItem`, which make the item a real link with the item's look, role and keys. A press, Enter or Space follows it and closes the menu, a modified click or the browser's link menu opens it in a new tab or copies its address, and inside a `RouterProvider` a plain click goes through the app's router. A disabled item, or one that opens a submenu, isn't a link. ([#41](https://github.com/XManhTrinh/windmorph/pull/41))

### Fixed

- Pressing an `IconButton`, `Button` or any other pressable component no longer upsets a transition the app adds through `className`, such as a width that grows. While the press's ripple ran, that transition took the ripple's 150ms spring instead of its own duration and easing, and a press while it was still running made it jump to its end. ([#40](https://github.com/XManhTrinh/windmorph/pull/40))
- Content in a `NavigationRail`'s `header` keeps its own size. An image avatar, or any box showing an image at its full size, grew to the image's natural width (a 512px logo covered the whole rail), since the header gave every child `min-width: max-content`. An extended FAB, or an app's name, there still keeps its full width on one line. ([#40](https://github.com/XManhTrinh/windmorph/pull/40))
- A `SearchField` or `SearchBar` hint longer than the field, or a query while the field isn't focused, ends in an ellipsis instead of being cut off mid-letter, as a text field's label does. A searchable `Select`'s search, which draws the same pill, does too. ([#40](https://github.com/XManhTrinh/windmorph/pull/40))
- A `Slider` or `RangeSlider` named with `aria-labelledby` names each thumb by that label, as it names the slider. Its thumb used to be read as its value ("0%"), or a range's thumbs by each other's names, so a screen reader never said the label and `getByRole('slider', { name })` couldn't find it. ([#40](https://github.com/XManhTrinh/windmorph/pull/40))
- A `TextField` or `Autocomplete` hint longer than the field, or a value while the field isn't focused, ends in an ellipsis instead of being cut off mid-letter, as the label, `Select`'s value and the search fields do. ([#44](https://github.com/XManhTrinh/windmorph/pull/44))

## 0.2.2 — 2026-11-10

### Added

- `SearchField`, a search box that filters content in place (a settings page, a table, a list pane), drawn as the search bar's 56px pill and filling its container. It never opens a search view: Escape clears the query, Enter calls `onSubmit`, and a clear button (`labels.clear`, `clearIcon`) shows while there's text. It takes `density` like the other fields (56px down to 44px), and reads the search bar's tokens, so a theme or scoped override restyles both. `SearchBar` and a searchable `Select` now draw the same pill, with no visual change. ([#34](https://github.com/XManhTrinh/windmorph/pull/34))

### Fixed

- A carousel item's focus ring is drawn inside the item, as on a full-bleed carousel, so the first and last items' rings are no longer cut off by the carousel's edges. ([#35](https://github.com/XManhTrinh/windmorph/pull/35))
- A switch `ListItem` that's on no longer fills with the selected colours: it stays plain, as a settings row, with only its switch showing the state, and the whole row is still the control. Checkbox and radio items keep the fill. `selectedWhenChecked` picks either look per item, and the selected item's text and icon colours are now tokens (`--md-comp-list-list-item-selected-*-color`). ([#37](https://github.com/XManhTrinh/windmorph/pull/37))
- A growing `TextField` (`multiline` with `autoGrow`) first rendered out of sight, as in a closed tab or panel, keeps its height once it shows instead of collapsing to 0px, and a `DateRangePicker` rendered out of sight opens on the range's month once it shows instead of the first month of its year range. ([#35](https://github.com/XManhTrinh/windmorph/pull/35))
- An expanded `NavigationRail` sizes itself to its labels exactly. A label that only just fit no longer wraps, the rail measures again once the page's fonts load and once a rail hidden by CSS (shown only on wider windows) comes into sight, and a rail that starts expanded is at its width from the first paint instead of springing open. ([#35](https://github.com/XManhTrinh/windmorph/pull/35))
- A collapsed `FloatingToolbar` or `DockedToolbar` by the window's edge no longer scrolls the page sideways: its hidden leading or trailing content is clipped on the toolbar's axis instead of only hidden. ([#35](https://github.com/XManhTrinh/windmorph/pull/35))

## 0.2.1 — 2026-11-10

### Added

- `closeIcon` on `DialogHeader`, to replace the full-screen close button's icon, as `SideSheet` and `BottomSheet` take. ([#31](https://github.com/XManhTrinh/windmorph/pull/31))
- `classNames.frame` on a standard `SideSheet`, the box that holds a detached sheet's margins, so an app can change the gap on one side. ([#28](https://github.com/XManhTrinh/windmorph/pull/28))

### Fixed

- A disabled `Button` or `IconButton` link keeps `role="link"` once its `href` is gone, so assistive technology can still read its name. ([#28](https://github.com/XManhTrinh/windmorph/pull/28))
- A current `NavigationRail` or `NavigationBar` label keeps its regular weight, as M3 Expressive specifies, and only its colour changes. ([#28](https://github.com/XManhTrinh/windmorph/pull/28))
- Changing the theme, mode or contrast through `ThemeProvider` updates every control at once, where buttons and other controls used to fade behind the page. ([#30](https://github.com/XManhTrinh/windmorph/pull/30))

## 0.2.0 — 2026-11-09

### Added

- `fullWidth` on `ButtonGroup`. A connected group still spans its container by default; `fullWidth={false}` sizes it to its buttons. ([#24](https://github.com/XManhTrinh/windmorph/pull/24))
- `hideOnCollapse="compact"` on `NavigationRail`, so one rail serves as the rail on larger windows and the drawer on a phone, and `useNavigationRail()` for custom destinations. ([#24](https://github.com/XManhTrinh/windmorph/pull/24))
- `TimeField`, the time sibling of `DateField`, which reads forgiving typing and paste and opens the `TimePicker` in a dialog. `Time` and `parseTime` are now exported, so an app needs no date library of its own. ([#24](https://github.com/XManhTrinh/windmorph/pull/24))
- `useRevealEntering`, `toAriaPlacement` and `closedByOverlayOptions` in `@windmorph/react/primitives`, for building anchored overlays that behave as `Menu` does. ([#24](https://github.com/XManhTrinh/windmorph/pull/24))

### Fixed

- `DialogContent` no longer clips the floated label of an outlined field placed first in a dialog. ([#24](https://github.com/XManhTrinh/windmorph/pull/24))
- A selected `NavigationRailItem` or `NavigationBarItem` keeps an explicit `aria-current`, for a destination that shows as current without being the page. ([#24](https://github.com/XManhTrinh/windmorph/pull/24))
- A searchable `Select`'s sheet keeps its search at the top while the options scroll under it. ([#24](https://github.com/XManhTrinh/windmorph/pull/24))
- A `TextField` with `type` `date`, `time`, `datetime-local`, `month` or `week` floats its label while empty, so it no longer covers the format the browser draws. ([#24](https://github.com/XManhTrinh/windmorph/pull/24))

## 0.1.2 — 2026-11-07

### Added

- In development, `ThemeProvider` warns when it hydrates with the server's theme while streamed content is still arriving, then applies a different saved selection, which makes React render that content on the client. The warning names the values and the fix: read the cookie with `getThemeFromCookies` and pass every value as a `default*` prop. ([#18](https://github.com/XManhTrinh/windmorph/pull/18))

### Fixed

- `ThemeProvider` no longer makes React discard server HTML streamed behind a Suspense boundary (a Next.js `loading.tsx`) on a dark device with `mode="system"`; `useTheme()` now resolves `resolvedMode` itself, and the API is unchanged. ([#12](https://github.com/XManhTrinh/windmorph/pull/12))
- Date pickers: a selected day that is also today shows the selected day's on-primary text instead of today's primary text, which couldn't be read on the primary fill (modal and docked); the same for the current year and the ends of a range. ([#14](https://github.com/XManhTrinh/windmorph/pull/14))
- Bottom sheets stay above an on-screen keyboard and within what it leaves showing, and a searchable `Select`'s sheet keeps its full height as the search filters, so its results are never hidden behind the keyboard. ([#16](https://github.com/XManhTrinh/windmorph/pull/16))

## 0.1.1 — 2026-10-28

### Changed

- Published from GitHub Actions with npm provenance, so the package on npm links to the commit and build it came from. No code changes from 0.1.0. ([#10](https://github.com/XManhTrinh/windmorph/pull/10))

## 0.1.0 — 2026-10-27

### Added

- The first release: Material 3 Expressive components for React, with themes, component tokens, the Expressive motion system and shapes, and Next.js support. See [What's new in 0.1.0](https://windmorph.dev/whats-new#v0-1-0) for everything it includes.
