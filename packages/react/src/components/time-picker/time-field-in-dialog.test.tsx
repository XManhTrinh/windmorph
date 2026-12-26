import { Time } from '@internationalized/date';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../button/Button';
import { PickerDialog } from '../date-picker/PickerDialog';
import { TimeField } from './TimeField';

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
});
