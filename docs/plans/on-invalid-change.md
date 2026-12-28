# `onInvalidChange` on DatePicker, DateRangePicker, TimeField and TimePicker

Status: **built 2026-12-26** (approved the same day with 1A and 2A; widened the same day to `TimePicker`).

## The gap

`DateField` tells the app when it refuses the typed text: `onInvalidChange(invalid, reason)`. Three others refuse typed text and say nothing:

- **`TimeField`** calls `onChange(null)`, the same call as for a cleared field, and no call at all when it held no time. An optional time typed wrongly can't hold a form back.
- **`DatePicker`** and **`DateRangePicker`** in input mode show the error and keep the date there was. In a `PickerDialog` its own OK asks the field first. On a page, beside the app's own Save, the app saves a date the field doesn't show.

`TimePicker` (the dial's typed hour and minute) also marks a number it can't use, but drops it on leaving the box and keeps its time, so nothing it shows differs from what the app has. It isn't part of this. *Widened 2026-12-26: `TimePicker` takes it too, so one pattern covers every picker. Pressing OK is what leaves the box, so the time from before was saved with the dialog closed. The number now stays, refused, as the focus leaves the picker, and gives way only to something else done in the picker, another mode or clock, or a new time from the app. It has no commit, so it's told live, as `onChange` is, always with `format`.*

## Decision 1: the range picker's two fields

| | What | For | Against |
|---|---|---|---|
| **A (proposed)** | The same call as `DateField`: `invalid` while either field refuses its text, `reason` the start's, else the end's | One signature on all four; each field already shows its own error | The app can't tell which field it is |
| B | A third argument, `'start'` or `'end'` | Says which | A call per field, so the app has to add the two up itself |

## Decision 2: a date cleared in a picker

A picker without a Clear button keeps its date when its field is emptied, and shows no error.

| | What |
|---|---|
| **A (proposed)** | It counts as refused, with the reason `format`, and shows the format error, as a dialog's OK already does. With a Clear button, emptying the field clears the date, as today |
| B | Nothing changes: the app isn't told |

## API (with 1A and 2A)

```tsx
<TimeField label="Reminder" onChange={setTime} onInvalidChange={(invalid) => setBlocked(invalid)} />
<DatePicker defaultMode="input" onInvalidChange={(invalid, reason) => …} />
```

- **`TimeField`:** `reason` is `'format' | 'outOfRange'`, exported as `TimeInvalidReason`. The pickers use `DateInvalidReason`.
- **When it's called:** as `DateField` does. `true` when Enter or leaving the field commits text it refuses, again when the reason changes, and `false` with `null` when a commit, a picked value, a new value from the app or the form's reset leaves it valid. Typing alone calls nothing, though the error goes.
- **Switching to the calendar** drops the refused text, so the picker calls `false`. A picker that leaves the page calls nothing. *Changed 2026-12-26: a refused field that goes (unmounted, a new `key`, hidden by an `Activity`) calls `false`, and `true` again if it shows again still refused. An app's OK held by `onInvalidChange` stayed held for good once a refused picker was cancelled with its dialog, since the next one starts valid and has nothing to say.*
- **What stays:** `onChange`, the messages, the look, and a `PickerDialog`'s own check.

- **A range's other end** (2026-12-26): typing one end keeps the text the other refuses, and the range refused, though the other's date may move under it.
- **New limits** (2026-12-26): when `min`, `max` or `isDateUnavailable` changes, a text they refused is read again. If they now let it, `onChange` is called with it, then `false`: the person typed it and sees it with no error, so the app has to hold what the field shows. A text still refused changes nothing.
- **A field nobody can edit** (2026-12-26): made `disabled` or `readOnly` with a refused text, a field calls `false` and shows no error, and `true` again once it can be edited, still refused. It held its dialog, and the app's Save, for good. A text typed just before that and not read yet is read once it can be edited again.
- **A dialog's own OK** (approved and built 2026-12-26): `onInvalidChange` can't hold an OK of the app's that is pressed without taking the focus from the field, as a screen reader presses it: the text isn't read yet, and the date from before was saved. The library's own OK is now exported as `PickerDialogConfirmButton`, for `PickerDialog`'s `confirmButton`. It asks the typed fields first, as Enter and the full-screen Save do, then calls `onConfirm` and closes; it works without `onConfirm` too. `onInvalidChange` is for a Save outside a `PickerDialog`.

## Building it

`DateInput` already has the prop, so the pickers pass it on; the range picker joins its two fields' answers, and the frame reports `false` as input mode ends. `TimeField` keeps the reason beside its message, as `DateInput` does.

## Checks

Vitest, for each component: refused with and without a value before, each reason, one reason after another, valid again by typing, picking, a new value and a reset, no call at first render or in Strict Mode, and the switch to the calendar. For the range: both fields refused, then one put right. The date and time picker pages, `architecture.md` and a changeset (`Added:`).
