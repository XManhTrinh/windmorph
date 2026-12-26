import { CalendarDate, Time } from '@internationalized/date';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity, StrictMode, useState, type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { DateField } from '../components/date-picker/DateField';
import { DatePicker, DateRangePicker, type DateRange } from '../components/date-picker/DatePicker';
import { TimeField } from '../components/time-picker/TimeField';

/*
 * An app's own Save, beside a typed field: it saves what the app holds, unless `onInvalidChange`
 * said the field's text is refused.
 */
const march = new CalendarDate(2030, 3, 10);

interface FieldProps {
  value: unknown;
  onChange: (value: unknown) => void;
  onInvalidChange: (invalid: boolean) => void;
}

const FIELDS: Record<string, { label: string; initial: unknown; Field: React.FC<FieldProps> }> = {
  DateField: {
    label: 'Date',
    initial: march,
    Field: ({ value, ...props }) => (
      <DateField label="Date" value={value as CalendarDate | null} {...props} />
    ),
  },
  TimeField: {
    label: 'Time',
    initial: new Time(9),
    Field: ({ value, ...props }) => (
      <TimeField label="Time" value={value as Time | null} {...props} />
    ),
  },
  DatePicker: {
    label: 'Date',
    initial: march,
    Field: ({ value, ...props }) => (
      <DatePicker defaultMode="input" value={value as CalendarDate} {...props} />
    ),
  },
  DateRangePicker: {
    label: 'End date',
    initial: { start: march, end: march },
    Field: ({ value, ...props }) => (
      <DateRangePicker defaultMode="input" value={value as DateRange} {...props} />
    ),
  },
};

function open(name: string) {
  const { label, initial, Field } = FIELDS[name]!;
  const saved = vi.fn();
  function Page() {
    const [value, setValue] = useState(initial);
    const [invalid, setInvalid] = useState(false);
    return (
      <>
        <Field value={value} onChange={setValue} onInvalidChange={setInvalid} />
        <button type="button" onClick={() => !invalid && saved(value)}>
          Save
        </button>
      </>
    );
  }
  render(<Page />);
  return { saved, input: screen.getByRole('textbox', { name: label }) };
}

/**
 * Taps Save as a touch screen does: the press that takes the focus from the field and the click
 * come one after the other, with only microtasks between. `act` would render everything first.
 */
async function tapSave() {
  const react = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
  const button = screen.getByRole('button', { name: 'Save' });
  const microtasks = async () => {
    for (let i = 0; i < 20; i += 1) await Promise.resolve();
  };
  react.IS_REACT_ACT_ENVIRONMENT = false;
  try {
    button.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    // The browser's own answer to it.
    button.focus();
    await microtasks();
    button.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
    await microtasks();
    button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await new Promise((resolve) => setTimeout(resolve, 20));
  } finally {
    react.IS_REACT_ACT_ENVIRONMENT = true;
  }
  await act(async () => {});
}

describe('a tap on the app’s Save', () => {
  it.each([
    ['DateField', '13452030'],
    ['TimeField', 'soon'],
    ['DatePicker', '13452030'],
    ['DatePicker', ''],
    ['DateRangePicker', '13452030'],
    ['DateRangePicker', ''],
  ])('knows that %s refuses "%s", the moment it is read', async (name, text) => {
    const { saved, input } = open(name);
    await userEvent.clear(input);
    if (text) await userEvent.type(input, text);
    await tapSave();
    expect(input).toBeInvalid();
    expect(saved).not.toHaveBeenCalled();
  });

  it.each([
    ['DateField', '03142030', new CalendarDate(2030, 3, 14)],
    ['DatePicker', '03142030', new CalendarDate(2030, 3, 14)],
    ['DateRangePicker', '03142030', { start: march, end: new CalendarDate(2030, 3, 14) }],
  ])('saves the text corrected in %s, with one tap', async (name, text, value) => {
    const { saved, input } = open(name);
    await userEvent.clear(input);
    await userEvent.type(input, '13452030{Enter}');
    expect(input).toBeInvalid();
    await userEvent.clear(input);
    await userEvent.type(input, text);
    await tapSave();
    expect(saved).toHaveBeenCalledExactlyOnceWith(value);
  });
});

it.each(Object.keys(FIELDS))('%s renders on the server with no warning', (name) => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  onTestFinished(() => error.mockRestore());
  const { initial, Field } = FIELDS[name]!;
  const onInvalidChange = vi.fn();
  renderToString(<Field value={initial} onChange={vi.fn()} onInvalidChange={onInvalidChange} />);
  expect(error).not.toHaveBeenCalled();
  expect(onInvalidChange).not.toHaveBeenCalled();
});

/** Types a text the field refuses, and leaves it. */
async function refuse(name: string) {
  const input = screen.getByRole('textbox', { name: FIELDS[name]!.label });
  await userEvent.clear(input);
  await userEvent.type(input, name === 'TimeField' ? 'soon{Enter}' : '13452030{Enter}');
  return input;
}

describe.each(Object.keys(FIELDS))('a refused %s that goes', (name) => {
  const { initial, Field } = FIELDS[name]!;

  /** A page that takes the field away, gives it a new `key` or hides it. */
  function Page({ told, wrap }: { told: (invalid: boolean) => void; wrap?: 'Activity' }) {
    const [value, setValue] = useState(initial);
    const [shown, setShown] = useState(true);
    const [round, setRound] = useState(0);
    const field = <Field key={round} value={value} onChange={setValue} onInvalidChange={told} />;
    return (
      <>
        {wrap ? <Activity mode={shown ? 'visible' : 'hidden'}>{field}</Activity> : shown && field}
        <button type="button" onClick={() => setShown(!shown)}>
          Toggle
        </button>
        <button type="button" onClick={() => setRound(round + 1)}>
          New key
        </button>
      </>
    );
  }
  const press = (button: string) => userEvent.click(screen.getByRole('button', { name: button }));
  const open = (page: ReactNode, strict: boolean) =>
    render(strict ? <StrictMode>{page}</StrictMode> : page);

  it.each([
    ['Toggle', false],
    ['Toggle', true],
    ['New key', false],
    ['New key', true],
  ])('is valid for the app again: %s, strict %s', async (button, strict) => {
    const told = vi.fn();
    open(<Page told={told} />, strict);
    await refuse(name);
    expect(told.mock.calls).toEqual([[true, 'format']]);
    await press(button);
    expect(told.mock.calls).toEqual([
      [true, 'format'],
      [false, null],
    ]);
  });

  it.each([false, true])('is refused again as it shows again, strict %s', async (strict) => {
    const told = vi.fn();
    open(<Page told={told} wrap="Activity" />, strict);
    const input = await refuse(name);
    await press('Toggle');
    expect(told.mock.calls).toEqual([
      [true, 'format'],
      [false, null],
    ]);
    await press('Toggle');
    expect(input).toBeInvalid();
    expect(told).toHaveBeenLastCalledWith(true, 'format');
    // In development, Strict Mode hides and shows once more what comes back.
    expect(told).toHaveBeenCalledTimes(strict ? 5 : 3);
  });

  it('says nothing of a field that wasn’t refused', async () => {
    const told = vi.fn();
    open(<Page told={told} wrap="Activity" />, true);
    await press('Toggle');
    await press('Toggle');
    await press('New key');
    expect(told).not.toHaveBeenCalled();
  });

  it.each([false, true])('warns nothing as the app goes with it, strict %s', async (strict) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    onTestFinished(() => error.mockRestore());
    function Form() {
      const [invalid, setInvalid] = useState(false);
      const [value, setValue] = useState(initial);
      return (
        <div data-invalid={invalid}>
          <Field value={value} onChange={setValue} onInvalidChange={setInvalid} />
        </div>
      );
    }
    function App() {
      const [shown, setShown] = useState(true);
      return (
        <>
          {shown && <Form />}
          <button type="button" onClick={() => setShown(false)}>
            Leave
          </button>
        </>
      );
    }
    const { unmount } = open(<App />, strict);
    await refuse(name);
    await press('Leave');
    unmount();
    expect(error).not.toHaveBeenCalled();
  });
});
