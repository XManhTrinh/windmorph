import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DateInput } from '../../examples/date-picker/date-input';
import { DatePickerModal } from '../../examples/date-picker/date-picker-modal';
import { DateRangeModal } from '../../examples/date-picker/date-range-modal';
import { PickerDialogDate } from '../../examples/picker-dialog/picker-dialog-date';
import { PickerDialogTime } from '../../examples/picker-dialog/picker-dialog-time';
import { TimePickerModal } from '../../examples/time-picker/time-picker-modal';

/*
 * The dialogs people copy: their own OK never closes on a typed date or time the picker refuses, and
 * works again in the next dialog once that one was cancelled.
 */
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));
const box = (name: string) => screen.getByRole('textbox', { name });
// Longer than the dialog's exit, which keeps it in the page.
const exited = () => act(() => new Promise((resolve) => setTimeout(resolve, 1000)));
const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));

async function typeDate(field: string, text: string) {
  const toggle = screen.queryByRole('button', { name: 'Switch to text input mode' });
  if (toggle) await userEvent.click(toggle);
  await userEvent.clear(box(field));
  await userEvent.type(box(field), text);
}

describe('the examples of a date dialog', () => {
  it.each([
    ['date-picker-modal', DatePickerModal, 'Choose a delivery date', 'Date', '2030-04-20'],
    ['date-range-modal', DateRangeModal, 'Choose your trip dates', 'End date', '2030-07-20'],
    ['picker-dialog-date', PickerDialogDate, 'Pick a date', 'Date', '2030-04-20'],
    ['date-input, one date', DateInput, 'Enter your date of birth', 'Date', null],
    ['date-input, a range', DateInput, 'Enter a date range', 'End date', null],
  ])('%s: OK waits for a date', async (_, Example, open, field, saved) => {
    const { container } = render(<Example />);
    await press(open);
    await typeDate(field, '02302031');
    await press('OK');
    await exited();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(box(field)).toHaveValue('02/30/2031');
    expect(box(field)).toBeInvalid();
    await press('Cancel');
    await closed();
    await press(open);
    await typeDate(field, field === 'Date' ? '04202030' : '07202030');
    await press('OK');
    await closed();
    if (saved) expect(container).toHaveTextContent(saved);
  });

  // As a screen reader presses it: the focus stays in the field, its date not read yet.
  it.each([
    ['date-picker-modal', DatePickerModal, 'Choose a delivery date', 'Date', '2030-04-20'],
    ['date-range-modal', DateRangeModal, 'Choose your trip dates', 'End date', '2030-07-20'],
    ['picker-dialog-date', PickerDialogDate, 'Pick a date', 'Date', '2030-04-20'],
  ])('%s: OK pressed without focus saves what is typed', async (_, Example, open, field, saved) => {
    const { container } = render(<Example />);
    await press(open);
    await typeDate(field, saved.slice(5).replace('-', '') + '2030');
    expect(box(field)).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'OK' }));
    await closed();
    expect(container).toHaveTextContent(saved);
  });
});

describe('the examples of a time dialog', () => {
  it.each([
    ['time-picker-modal', TimePickerModal, 'Set an alarm', '11:30:00'],
    ['picker-dialog-time', PickerDialogTime, 'Pick a time', null],
  ])('%s: OK waits for a time', async (_, Example, open, saved) => {
    const { container } = render(<Example />);
    await press(open);
    await userEvent.clear(box('Hour'));
    await userEvent.type(box('Hour'), '25');
    await press('OK');
    await exited();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(box('Hour')).toHaveValue('25');
    expect(box('Hour')).toBeInvalid();
    await press('Cancel');
    await closed();
    await press(open);
    await userEvent.clear(box('Hour'));
    await userEvent.type(box('Hour'), '11');
    await press('OK');
    await closed();
    if (saved) expect(container).toHaveTextContent(saved);
  });
});
