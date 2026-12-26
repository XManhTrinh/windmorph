import { Time } from '@internationalized/date';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../button/Button';
import { PickerDialog } from '../date-picker/PickerDialog';
import { TimeField } from './TimeField';
import { TimePicker, TimePickerModeToggle, type TimePickerMode } from './TimePicker';

/*
 * A dialog's own Save never saves a time the person didn't type: "25" for the hour used to give
 * way to the hour before it as Save was pressed, and that one was saved, the dialog closed.
 */
const box = (name: string) => screen.getByRole('textbox', { name });
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 30)));

function open(initialMode: TimePickerMode = 'input') {
  const saved = vi.fn();
  function TimeDialog() {
    const [time, setTime] = useState(new Time(9, 30));
    const [mode, setMode] = useState(initialMode);
    return (
      <PickerDialog
        aria-label="Select time"
        variant="time"
        defaultOpen
        fullScreen="always"
        onConfirm={() => saved(time.toString())}
        modeToggleButton={<TimePickerModeToggle mode={mode} onModeChange={setMode} />}
        confirmButton={<Button variant="text">OK</Button>}
      >
        <TimePicker value={time} onChange={setTime} mode={mode} hourCycle={24} />
      </PickerDialog>
    );
  }
  render(<TimeDialog />);
  return saved;
}

async function type(name: string, text: string) {
  await userEvent.clear(box(name));
  if (text) await userEvent.type(box(name), text);
}

describe('confirming a typed time', () => {
  // Its picker is a dialog on a wide window too, with an OK of the library's.
  it('holds a TimeField’s OK', async () => {
    const onChange = vi.fn();
    render(
      <TimeField label="Opens" defaultValue={new Time(9, 30)} hourCycle={24} onChange={onChange} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Open time picker' }));
    await screen.findByRole('dialog');
    await type('Hour', '25');
    await press('OK');
    await waitFor(() => expect(box('Hour')).toHaveFocus());
    expect(box('Hour')).toHaveValue('25');
    expect(onChange).not.toHaveBeenCalled();
    await type('Hour', '12');
    await press('OK');
    await waitFor(() => expect(onChange).toHaveBeenCalledExactlyOnceWith(new Time(12, 30)));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
  });

  it.each([
    ['Hour', '25', 'input'],
    ['Hour', '', 'input'],
    ['Minute', '75', 'input'],
    ['Hour', '25', 'dial'],
  ] as const)('holds the dialog on %s "%s" (%s)', async (name, text, mode) => {
    const saved = open(mode);
    await type(name, text);
    // Held as often as it's pressed.
    for (let presses = 0; presses < 2; presses += 1) {
      await press('Save');
      await waitFor(() => expect(box(name)).toHaveFocus());
      expect(box(name)).toHaveValue(text);
      expect(box(name)).toBeInvalid();
    }
    expect(saved).not.toHaveBeenCalled();
    await type(name, '12');
    await press('Save');
    await waitFor(() =>
      expect(saved).toHaveBeenCalledExactlyOnceWith(name === 'Hour' ? '12:30:00' : '09:12:00'),
    );
  });

  // A screen reader presses Save with a click alone, which takes no focus from the field.
  it('holds it when the field keeps its focus', async () => {
    const saved = open();
    await type('Hour', '25');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await settle();
    expect(saved).not.toHaveBeenCalled();
    expect(box('Hour')).toHaveValue('25');
  });

  it('saves the time the picker shows once the person has moved on in it', async () => {
    const saved = open();
    await type('Hour', '25');
    // The hour is back to the last one read ("2", on the way), in sight.
    await userEvent.click(box('Minute'));
    expect(box('Hour')).toHaveValue('02');
    await press('Save');
    await waitFor(() => expect(saved).toHaveBeenCalledExactlyOnceWith('02:30:00'));
  });

  it('saves the time the dial shows once the person has switched to it', async () => {
    const saved = open();
    await type('Hour', '25');
    await press('Toggle dial picker');
    await press('Save');
    await waitFor(() => expect(saved).toHaveBeenCalledExactlyOnceWith('02:30:00'));
  });
});
