import type { ComponentAccessibility } from './types';

export const datePicker: ComponentAccessibility = {
  keyboard: [
    {
      keys: ['Arrow Left', 'Arrow Right'],
      action: 'Moves to the previous or next day.',
      where: 'In the calendar grid',
    },
    {
      keys: ['Arrow Up', 'Arrow Down'],
      action: 'Moves to the same day of the previous or next week.',
      where: 'In the calendar grid',
    },
    {
      keys: ['Page Up', 'Page Down'],
      action: 'Moves to the same date in the previous or next month.',
      where: 'In the calendar grid',
    },
    {
      keys: ['Shift + Page Up', 'Shift + Page Down'],
      action: 'Moves to the same date in the previous or next year.',
      where: 'In the calendar grid',
    },
    {
      keys: ['Home', 'End'],
      action: 'Moves to the first or last day of the month.',
      where: 'In the calendar grid',
    },
    {
      keys: ['Space'],
      action:
        'Selects the focused day. In a range picker the first day picks the start and the second the end.',
      where: 'In the calendar grid',
    },
    {
      keys: ['Enter'],
      action:
        'Selects the focused day, then closes the calendar and saves it: in the docked calendar always, and in a {@link PickerDialog} given `onConfirm`. A range saves once both ends are picked; otherwise Enter only selects.',
      where: 'In the calendar grid',
    },
    {
      keys: ['Shift + M'],
      action:
        'Moves to the month menu: the docked calendar opens its month list on the current month; the modal picker focuses its month and year button.',
      where: 'In the calendar',
    },
    {
      keys: ['Shift + Y'],
      action:
        "Opens the year list with focus on the calendar's year, or on the nearest one that can be picked when the list doesn't hold it.",
      where: 'In the calendar',
    },
    {
      keys: ['Escape'],
      action:
        'In a range picker, first drops a half-picked range. Otherwise it closes the docked calendar or the dialog without saving.',
      where: 'In the calendar',
    },
    {
      keys: ['Arrow Up', 'Arrow Down', 'Arrow Left', 'Arrow Right'],
      action:
        "Moves between years (three to a row in the modal picker's list) or, in the docked calendar's lists, up and down between months or years. Options outside `min` / `max` are skipped.",
      where: 'In the year and month lists',
    },
    {
      keys: ['Enter', 'Space'],
      action:
        'Chooses the year or month and goes back to the days: the modal picker returns focus to the same day of the chosen year, the docked one to the menu button.',
      where: 'In the year and month lists',
    },
    {
      keys: ['Enter'],
      action:
        'Reads and reformats the typed date. In a {@link PickerDialog} given `onConfirm` it also closes the dialog and saves a usable date (for a range, from the end date field). A date it refuses, or a field cleared while the picker still has one, keeps the dialog open with the error shown and the field focused.',
      where: 'In a typed date',
    },
  ],
  keyboardNotes: [
    'Left and right are mirrored in right-to-left layouts, in the grid and in the year list.',
    'The previous and next buttons\' tooltips name their shortcuts ("Previous month (Page Up)", "Next year (Shift+Page Down)"), and so do the month and year buttons\' ("Choose a year (Shift+Y)"). A tooltip describes its button (`aria-describedby`).',
    'The scrolling range picker (`monthLayout="scroll"`) has no month or year menu, so Shift+M and Shift+Y do nothing there.',
    "The typed date adds the locale's separators as you type the day and the month, so digits alone make a date on a phone's number keypad. A slash, dot, comma, dash or space typed between the parts still works, Backspace goes back over a separator, a part corrected in the middle leaves the others as they are, and the date is written in full (leading zeros) on Enter or when you leave the field. It is written left to right on a right-to-left page too.",
  ],
  screenReader: {
    role: 'The month is a `grid` (React Aria `useCalendarGrid`) of day buttons under `columnheader` weekdays. The year and month lists are `radiogroup`s of `radio`s. The docked calendar is a `dialog`, opened from an icon button at the end of a text field.',
    name: 'Each day is named by its full date, and each weekday header by its full name (`abbr`, also shown on hover). The grid is named by the month it shows. The lists are named `labels.yearList` ("Year") and `labels.monthList` ("Month"), the docked calendar `labels.calendar` ("Choose a date"), and the field by its `label`.',
    states:
      'Selected and unavailable days. Years and months are checked or not (`aria-checked`); those outside `min` / `max` are disabled (`aria-disabled`) but stay focusable. The calendar button has `aria-haspopup="dialog"` and `aria-expanded`, and the month and year buttons have `aria-expanded`. A typed date that can\'t be used makes the field invalid, with the reason as its error text, and so does emptying a picker\'s typed field while the picker keeps its date.',
    notes: [
      "In a `PickerDialog`, Back (the browser's Back button, Android's back gesture, the iPhone's edge swipe) closes the dialog instead of leaving the page, as Escape does. A docked picker's popup closes on Android's back gesture, while the browser's Back button still goes back. `DateField`'s `closeOnBack={false}` leaves both to the page.",
      'The headline and the month label are `aria-live="polite"`, so a new selection and a new month are announced.',
      'The locale\'s format ("MM/DD/YYYY") is the field\'s placeholder and helper text. While you type, the rest of it shows after the digits ("27/" then "MM/YYYY"); that copy is hidden from screen readers, which read the format in the field\'s description. The locale is the nearest {@link LocaleProvider}\'s, or the browser\'s language without one.',
      '`DateField`\'s input has `autocomplete="off"` by default. For the person\'s own date of birth, `autoComplete="bday"` lets the browser fill it in and identifies its purpose (WCAG 1.3.5, Identify Input Purpose); the filled-in date, `YYYY-MM-DD` in any locale, is checked and committed as a typed one.',
      '`DateField`\'s `aria-describedby` and `aria-details` describe its input after the helper or error text, for a hint such as "After the start date". An `aria-invalid`, `aria-required` or `aria-readonly` a form library sets is read as `invalid`, `required` or `readOnly` when those are left out.',
      'The drop-down arrows are decorative (`aria-hidden`), and so are the empty cells around each month in the scrolling range picker.',
    ],
  },
  focus: [
    'The docked calendar opens with focus on the selected day (or today), keeps focus inside while open, and returns it to the calendar button when it closes.',
    'In a {@link PickerDialog}, focus is contained in the dialog and returned to what opened it on close.',
    'The grid is one Tab stop: focus moves between days with the keys above. Each year or month list is one Tab stop, on the checked option (or the nearest year that can be picked when none is), with a roving `tabIndex`.',
    "Days, years and months show M3's focus indicator on keyboard focus only: a 3px `secondary` outline 2px outside. A day of a chosen range draws it inside, in its number's colour, so it shows on the range's fill (WCAG 1.4.11).",
  ],
  touchTarget: [
    "Days are 40px circles with a 48 × 48px target filling their cell. Years are 72 × 36px pills whose target is 48px tall. The docked calendar's months and years are 48px rows.",
    'The previous, next, mode and calendar buttons are icon buttons with 48 × 48px targets.',
    'A horizontal swipe pages months, mirrored right to left: over the month and weekday rows and the six weeks, and in the full-screen picker anywhere below the header. It starts on a day too without picking it, and never on the year list, which scrolls. The previous and next buttons and Page Up / Page Down do the same without a gesture. Two fingers zoom the page instead.',
  ],
  motion: [
    'Under reduced motion a new month fades in without sliding, the calendar and text input modes swap with a fade only (the height of the picker changes at once instead of on a spring), and the year list fades in without expanding.',
    'A {@link PickerDialog} keeps only its fades under reduced motion.',
  ],
  consumer: [
    'Give the field (`label`) or the dialog (`aria-label`) a name that says what the date is for ("Date of birth", "Check-in").',
    "Keep the format as helper text, or replace `supportingText` with text that still gives the format. Put your own rule's message in `errorMessage` with `invalid`.",
    'Translate every built-in word through `labels`, including the shortcut tooltips, so the keys they name stay right.',
  ],
};
