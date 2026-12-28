import { Time } from '@internationalized/date';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../button/Button';
import { DateField } from '../date-picker/DateField';
import { DateRangePicker } from '../date-picker/DatePicker';
import { PickerDialog } from '../date-picker/PickerDialog';
import { TimeField } from './TimeField';
import { TimePicker } from './TimePicker';

const button = (name: string) => screen.getByRole('button', { name });
const box = (name: string) => screen.getByRole('textbox', { name });
const wait = (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));

describe('a TimeField in a dialog', () => {
  function open(initial: Time | null, readOnly = false) {
    const saved = vi.fn();
    function Reminder() {
      const [time, setTime] = useState(initial);
      return (
        <PickerDialog
          aria-label="Reminder"
          defaultOpen
          fullScreen="always"
          onConfirm={() => saved(time?.toString() ?? null)}
          confirmButton={<Button variant="text">OK</Button>}
        >
          <TimeField label="At" value={time} onChange={setTime} readOnly={readOnly} />
        </PickerDialog>
      );
    }
    render(<Reminder />);
    return saved;
  }

  it.each([
    ['a time before', new Time(9, 30)],
    ['none before', null],
  ])('holds Save on a text that is no time, %s', async (_, initial) => {
    const saved = open(initial);
    await userEvent.clear(box('At'));
    await userEvent.type(box('At'), 'soon');
    for (let presses = 0; presses < 2; presses += 1) {
      await userEvent.click(button('Save'));
      await wait(30);
      expect(saved).not.toHaveBeenCalled();
      expect(box('At')).toHaveFocus();
      expect(box('At')).toBeInvalid();
      expect(box('At')).toHaveValue('soon');
    }
    await userEvent.clear(box('At'));
    await userEvent.type(box('At'), '11:15');
    // As a screen reader presses it: the field keeps the focus, its text not read yet.
    fireEvent.click(button('Save'));
    await waitFor(() => expect(saved).toHaveBeenCalledExactlyOnceWith('11:15:00'));
  });

  it('saves a cleared one', async () => {
    const saved = open(new Time(9, 30));
    await userEvent.clear(box('At'));
    fireEvent.click(button('Save'));
    await waitFor(() => expect(saved).toHaveBeenCalledExactlyOnceWith(null));
  });

  it('saves one that is read-only', async () => {
    const saved = open(new Time(9, 30), true);
    await userEvent.click(button('Save'));
    await waitFor(() => expect(saved).toHaveBeenCalledExactlyOnceWith('09:30:00'));
  });

  // Typed wrongly, then taken out of the person's hands ("All day"): there's nothing to correct.
  it.each<[string, (off: boolean) => ReactElement]>([
    ['disabled', (off) => <TimeField label="At" disabled={off} />],
    ['read-only', (off) => <TimeField label="At" readOnly={off} />],
    [
      'in a disabled fieldset',
      (off) => (
        <fieldset disabled={off}>
          <TimeField label="At" />
        </fieldset>
      ),
    ],
    ['a disabled date', (off) => <DateField label="At" disabled={off} />],
    ['a read-only date', (off) => <DateField label="At" readOnly={off} />],
    [
      'a date in a disabled fieldset',
      (off) => (
        <fieldset disabled={off}>
          <DateField label="At" />
        </fieldset>
      ),
    ],
    [
      'a range’s end in a disabled fieldset',
      (off) => (
        <fieldset disabled={off}>
          <DateRangePicker defaultMode="input" labels={{ endDateLabel: 'At' }} />
        </fieldset>
      ),
    ],
    [
      'an hour in a disabled fieldset',
      (off) => (
        <fieldset disabled={off}>
          <TimePicker mode="input" hourCycle={24} labels={{ hour: 'At' }} />
        </fieldset>
      ),
    ],
  ])('holds Save for a refused text until it is %s', async (_, field) => {
    const saved = vi.fn();
    const page = (off: boolean) => (
      <PickerDialog
        aria-label="Reminder"
        open
        fullScreen="always"
        onConfirm={saved}
        confirmButton={<Button variant="text">OK</Button>}
      >
        {field(off)}
      </PickerDialog>
    );
    const { rerender } = render(page(false));
    await userEvent.clear(box('At'));
    await userEvent.type(box('At'), '25');
    fireEvent.click(button('Save'));
    await wait(30);
    expect(saved).not.toHaveBeenCalled();
    const refused = (box('At') as HTMLInputElement).value;
    rerender(page(true));
    fireEvent.click(button('Save'));
    await wait(30);
    expect(saved).toHaveBeenCalledTimes(1);
    expect(box('At')).toHaveValue(refused);
  });
});
