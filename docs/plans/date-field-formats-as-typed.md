# Typed dates: formatted as they're typed

Status: **approved 2026-12-19 (the request below), built.**

## The gap

A typed date (`DateField`, and the typed mode of `DatePicker` and `DateRangePicker`, which share `DateInput`) had no input mask, following the M3 date picker accessibility guidance ("Don't automatically format the date … while the user is typing"). On an Android phone, the field's number keypad (`inputMode="decimal"`) had no "/", only a dot and a comma. Eight digits ("27111991") were read as a date, six ("271191") weren't, and the hint (`DD/MM/YYYY`) was gone after the first digit.

Material's own code formats as you type: Compose's `DateInput` takes digits only and shows the separators as they're typed, and Android's `DateFormatTextWatcher` appends them. This replaces the no-mask rule.

## Behaviour

- **Separators** (`date-typing.ts`): the locale's separator (`DateFormat.separators`, the literals between the parts of its numeric format: `/`, `.`, `-`, `. `) follows the day and the month once each has its two digits, in the locale's order (or `dateOrder`'s). The year takes four digits and no more.
- **Typed separators** still work: any character that isn't a digit or a letter (slash, dot, comma, dash, space) ends a part early ("3/" is the 3rd) and becomes the locale's separator. One typed just after a separator the field added is taken in. Letters are dropped.
- **Deleting** goes back over a separator: a Backspace just after one deletes it and the digit before it (Compose's behaviour, where the separators aren't text). Delete just before one deletes it and the digit after. A deletion never adds a separator back.
- **The caret** stays among the same digits after each edit, so a middle part corrected (the month selected and retyped, a digit deleted inside the year) keeps it there; typing a part's last digit moves it past the separator.
- **Paste** is formatted as a whole ("27.11.1991", "27111991").
- **`YYYY-MM-DD`** (autofill, or typed so in a day- or month-first field) is left as typed and still read as that: once a "-" follows four digits that can't be the first two parts ("1990-" in a month-first field).
- **The rest of the format** shows after the typed digits while the field has focus, in the placeholder's colour (`on-surface-variant`): type 27 and see "27/" followed by "MM/YYYY". It comes from the hint, so `labels.dateFormatHint` words it too (a hint not shaped as three parts shows nothing). It's an `aria-hidden` overlay that takes no presses, laid in the input's grid cell over an invisible copy of the typed text, so it starts where the text ends (`TextField`'s internal `InputOverlayContext`, not exported). Screen readers already have the format as the field's description. This goes beyond Material's code.
- **Right to left:** the date is written left to right (`direction: ltr`) and aligned to the field's start (the right); the input keeps the rest's width free after its text (`padding-right`), so both end at the same place. Before, a partial date such as "27/" showed as "/27".
- **IME composition** is formatted once it ends.
- Reformatting in full (leading zeros, the locale's own text) still happens on Enter or blur, and the checks (format, range, unavailable) are unchanged.

## Checks

Vitest: the separators of five locales; typing digits in four orders; the four-digit year; each typed separator; letters; paste; Backspace and Delete over a separator; the caret on middle corrections; `YYYY-MM-DD`; the rest of the hint (the app's own hint too). DateField: the keyboard, a touch tap and a keypad's dot and comma, Backspace, a middle correction with the caret, paste, the rest shown, `aria-hidden` and gone on blur, axe, `de-DE`, right to left, reduced motion, a typed `YYYY-MM-DD`. Playwright (Chromium): a phone's keypad text with no key presses (`insertText`) at 390px with touch, the dot and comma, the keyboard's Backspace and middle correction, the rest's colour and position at the text's end, right to left, reduced motion. The computed-style baselines of the seven stories with a typed date were recorded again for the two new elements; every element's styles are unchanged.
