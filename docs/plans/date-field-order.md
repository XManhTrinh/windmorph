# Typed dates: an order of their own, apart from the locale

Status: **proposed 2026-12-19, waiting for approval.** Nothing is built.

## The gap

A typed date (`DateField`, and the typed mode of `DatePicker` and `DateRangePicker`, which share `DateInput`) takes its order, its separators and its hint from the locale's numeric date format (`date-format.ts`, `Intl.DateTimeFormat` with `2-digit` parts). The same locale names the months and weekdays of the calendar and the dates screen readers hear.

So the order can only change with the language. A person reading French (`fr-FR`, day first) who writes dates month first can't have it: `en-US` would turn the calendar's month names, weekdays and day names into English.

## Decision 1: the option's shape

| | What | For | Against |
|---|---|---|---|
| **A (proposed)** | `dateOrder`: `"day-month-year"`, `"month-day-year"` or `"year-month-day"`; left out, the locale's | The three orders numeric dates are written in; the library's hyphenated multi-word values (`"bottom-start"`); nothing else changes | An order no locale uses (year, day, month) can't be asked for, which no one writes |
| B | `dateFormatLocale="en-US"`: the order and separators of another locale | Any locale's look | Brings another locale's separators and widths too (`en-US` slashes on a page with dots); a second locale to explain |
| C | A pattern, `"MM/DD/YYYY"` | Full control | A small format language to parse and document; the parser accepts any separator anyway |

## Decision 2: the separators

| | What |
|---|---|
| **A (proposed)** | The locale's separators and leading zeros, with the parts in the chosen order: `fr-FR` month first is `MM/DD/YYYY` (its slashes), `de-DE` year first `YYYY.MM.DD` (its dots) |
| B | A fixed set per order: `/` for day or month first, `-` for year first (ISO 8601's look) |

## API (with 1A and 2A)

```tsx
<LocaleProvider locale="fr-FR" dateOrder="month-day-year">
  <DateField label="Date de naissance" />
</LocaleProvider>

<DateField label="Date" dateOrder="year-month-day" />
```

- `DateField`, `DatePicker` and `DateRangePicker` take `dateOrder?: DateOrder`; `LocaleProvider` takes it for every typed date below it. The component's own prop wins, then the nearest provider that sets it, then the locale's order. `DateOrder` is exported.
- **What follows it:** the placeholder and helper hint (`MM/DD/YYYY`), the text a date is written as, how typed text is read (`3 14 2030`, `03142030`), and the text a form submits. A `YYYY-MM-DD` date is still read as that in every order, as autofill writes it.
- **What stays the locale's:** the calendar's month and weekday names, each day's name, the headline, the year and month menus, the words (`labels`) and the digits of everything but the typed text, which keeps Latin digits as today.
- **`TimeField`** is not part of it (its hour cycle is a separate question).

## Checks

Vitest: each order's hint, text and reading (three locales), the provider and the prop (the prop wins, nesting), the calendar's words staying in the locale with a different order, the `YYYY-MM-DD` read in every order, a typed date committed in the chosen order and `onChange`. Playwright: an `fr-FR` field month first, its hint and typed date, and its calendar in French. Docs: the date picker page, the locale guide, `architecture.md`, a changeset (`Added:`).
