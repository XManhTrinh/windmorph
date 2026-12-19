---
'@windmorph/react': patch
---

Changed: A typed date (`DateField`, and the typed mode of `DatePicker` and `DateRangePicker`) adds the locale's separators as it's typed, after the day and the month in the locale's order, so a phone's number keypad with no "/" can type a whole date as digits ("27111991" is 27/11/1991). The rest of the format shows after the digits in the placeholder's colour ("27/" then "MM/YYYY"), hidden from screen readers. Backspace goes back over a separator, a typed or pasted separator (a slash, dot, comma, dash or space) still ends a part, the caret stays in place when a middle part is corrected, and the year stops at four digits. Letters are dropped. The date is now written left to right in right-to-left layouts too.
