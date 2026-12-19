---
'@windmorph/react': patch
---
Added: `DateField` takes `autoComplete` (`"off"` by default), passed on to its input, so a field for the person's own date of birth can say `"bday"` (WCAG 2.2, 1.3.5 Identify Input Purpose). A date the browser fills in is read at once, through the same checks as a typed one (`min`, `max`, `isDateUnavailable`, a real date), and `onChange` is called with it. A `YYYY-MM-DD` date, as autofill writes it, is read in every locale, typed too.
