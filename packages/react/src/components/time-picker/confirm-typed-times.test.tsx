import { Time } from '@internationalized/date';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity, StrictMode, useState } from 'react';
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

/** A picker beside the app's own OK, as in a dialog's actions on a wide window. */
function openOwn({ mode: initialMode = 'input' as TimePickerMode, strict = false } = {}) {
  const saved = vi.fn();
  const onInvalidChange = vi.fn();
  function Page() {
    const [time, setTime] = useState(new Time(9, 30));
    const [mode, setMode] = useState(initialMode);
    const [invalid, setInvalid] = useState(false);
    const [shown, setShown] = useState<'picker' | 'hidden' | 'gone'>('picker');
    const [cycle, setCycle] = useState<12 | 24>(24);
    return (
      <>
        <Activity mode={shown === 'hidden' ? 'hidden' : 'visible'}>
          {shown !== 'gone' && (
            <TimePicker
              value={time}
              onChange={setTime}
              onInvalidChange={(next, reason) => {
                onInvalidChange(next, reason);
                setInvalid(next);
              }}
              mode={mode}
              hourCycle={cycle}
            />
          )}
        </Activity>
        <TimePickerModeToggle mode={mode} onModeChange={setMode} />
        <button type="button" onClick={() => !invalid && saved(time.toString())}>
          OK
        </button>
        <button type="button" onClick={() => setTime(new Time(20, 15))}>
          Evening
        </button>
        <button type="button" onClick={() => setCycle(cycle === 24 ? 12 : 24)}>
          Clock
        </button>
        <button type="button" onClick={() => setShown('hidden')}>
          Hide
        </button>
        <button type="button" onClick={() => setShown('gone')}>
          Remove
        </button>
      </>
    );
  }
  render(strict ? <StrictMode children={<Page />} /> : <Page />);
  return { saved, onInvalidChange };
}

describe('onInvalidChange', () => {
  it.each([
    ['Hour', '25', 'input', false],
    ['Hour', '25', 'input', true],
    ['Hour', '', 'input', false],
    ['Minute', '75', 'input', false],
    ['Hour', '25', 'dial', false],
  ] as const)(
    'holds the app’s own OK on %s "%s" (%s, strict %s)',
    async (name, text, mode, strict) => {
      const { saved, onInvalidChange } = openOwn({ mode, strict });
      expect(onInvalidChange).not.toHaveBeenCalled();
      await type(name, text);
      expect(onInvalidChange).toHaveBeenLastCalledWith(true, 'format');
      const calls = onInvalidChange.mock.calls.length;
      for (let presses = 0; presses < 2; presses += 1) await press('OK');
      expect(saved).not.toHaveBeenCalled();
      // It stays in sight, and refused, once it's left.
      expect(box(name)).toHaveValue(text);
      expect(box(name)).toBeInvalid();
      expect(onInvalidChange).toHaveBeenCalledTimes(calls);
      await type(name, '12');
      expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
      await press('OK');
      expect(saved).toHaveBeenCalledExactlyOnceWith(name === 'Hour' ? '12:30:00' : '09:12:00');
    },
  );

  it('says nothing of a time typed as it should be', async () => {
    const { onInvalidChange } = openOwn();
    await userEvent.click(box('Hour'));
    await userEvent.keyboard('1245');
    expect(box('Minute')).toHaveValue('45');
    expect(onInvalidChange).not.toHaveBeenCalled();
  });

  it.each([
    ['the other field is entered', 'input', () => userEvent.click(box('Minute')), '02'],
    ['an arrow key steps it', 'input', () => userEvent.type(box('Hour'), '{ArrowUp}'), '03'],
    ['the dial is switched to', 'input', () => press('Toggle dial picker'), '02'],
    ['the input is switched to', 'dial', () => press('Toggle input picker'), '02'],
    ['the app gives a time', 'input', () => press('Evening'), '20'],
    ['the clock changes', 'input', () => press('Clock'), '02'],
    [
      'the dial gives an hour',
      'dial',
      () =>
        fireEvent.keyDown(screen.getByRole('button', { name: '08 hours of 24' }), { key: 'Enter' }),
      '08',
    ],
  ] as const)('is told once more as %s', async (_, mode, act, hour) => {
    const { onInvalidChange } = openOwn({ mode });
    await type('Hour', '25');
    expect(onInvalidChange).toHaveBeenLastCalledWith(true, 'format');
    await act();
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
    await waitFor(() => expect(box('Hour')).toHaveValue(hour));
    expect(box('Hour')).not.toBeInvalid();
  });

  // The field is still focused: the app's time came by itself (a preset's key, another person's).
  it('gives way to a new time from the app while it has the focus', async () => {
    const onInvalidChange = vi.fn();
    const picker = (time: Time) => (
      <TimePicker value={time} hourCycle={24} mode="input" onInvalidChange={onInvalidChange} />
    );
    const { rerender } = render(picker(new Time(9, 30)));
    await type('Hour', '25');
    rerender(picker(new Time(9, 30)));
    expect(box('Hour')).toHaveValue('25');
    rerender(picker(new Time(20, 15)));
    expect(box('Hour')).toHaveFocus();
    expect(box('Hour')).toHaveValue('20');
    expect(box('Hour')).not.toBeInvalid();
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
  });

  // "2" was a time, given to the app; its answer to that is no new time of its own.
  it('stays through a late answer to what was typed on the way', async () => {
    const app = { answer: () => {} };
    function Late() {
      const [time, setTime] = useState(new Time(9, 30));
      return (
        <TimePicker
          value={time}
          onChange={(next) => {
            app.answer = () => setTime(next);
          }}
          hourCycle={24}
          mode="input"
        />
      );
    }
    render(<Late />);
    await type('Hour', '25');
    act(() => app.answer());
    expect(box('Hour')).toHaveValue('25');
    expect(box('Hour')).toBeInvalid();
  });

  it('is told once more as AM or PM is pressed, also the one there is', async () => {
    const onInvalidChange = vi.fn();
    render(
      <TimePicker
        defaultValue={new Time(9, 30)}
        hourCycle={12}
        mode="input"
        onInvalidChange={onInvalidChange}
      />,
    );
    await type('Hour', '13');
    expect(onInvalidChange).toHaveBeenLastCalledWith(true, 'format');
    // Safari gives a pressed button no focus, so only the press says the person moved on.
    fireEvent.click(screen.getByRole('radio', { name: 'AM' }));
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
    expect(box('Hour')).toHaveValue('01');
  });

  it.each(['Hide', 'Remove'])('never holds an OK for a picker that goes (%s)', async (how) => {
    const { onInvalidChange } = openOwn();
    await type('Hour', '25');
    await press(how);
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
  });
});
