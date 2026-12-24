---
'@windmorph/react': patch
---

Fixed: a date with its month as a word ("Mar 5, 2026") pasted in `DateField`, `DatePicker` or `DateRangePicker` stays as pasted and shows the format error, where its numbers were stored as another date (20 May 2026). Numbers with words around them ("Tue, 03/05/2030") or the marks of Chinese, Japanese and Korean ("2030年3月5日") are still read.
