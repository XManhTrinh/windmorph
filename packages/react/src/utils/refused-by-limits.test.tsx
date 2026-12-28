import { CalendarDate, Time } from '@internationalized/date';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { describe, expect, it, vi } from 'vitest';
import { DateField, type DateFieldProps } from '../components/date-picker/DateField';
import { DatePicker, DateRangePicker, type DateRange } from '../components/date-picker/DatePicker';
import { TimeField, type TimeFieldProps } from '../components/time-picker/TimeField';

/*
 * A text the limits refused, once they change: "closes at" typed before "opens at" is put right.
 * The field then shows it with no error, so the app holds it.
 */
const day = (month: number, date: number) => new CalendarDate(2030, month, date);
const box = (name: string) => screen.getByRole('textbox', { name });
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));

async function type(name: string, text: string) {
  await userEvent.clear(box(name));
  await userEvent.type(box(name), `${text}{Enter}`);
}

interface LimitedProps {
  limit: 'high' | 'low' | 'none';
  onChange?: ((value: unknown) => void) | undefined;
  onInvalidChange?: (invalid: boolean, reason: string | null) => void;
  held?: unknown;
}

/** Each field, refused by its `min` while that is high; the text typed, and what it gives. */
const FIELDS: Record<
  string,
  { label: string; text: string; shown: string; given: string; Field: React.FC<LimitedProps> }
> = {
  DateField: {
    label: 'Date',
    text: '03102030',
    shown: '03/10/2030',
    given: '2030-03-10',
    Field: ({ limit, held, ...props }) => (
      <DateField
        label="Date"
        {...(held !== undefined && { value: held as CalendarDate | null })}
        {...(limit !== 'none' && { min: day(limit === 'high' ? 6 : 1, 1) })}
        {...props}
      />
    ),
  },
  TimeField: {
    label: 'Time',
    text: '8:00',
    shown: '8:00 AM',
    given: '08:00:00',
    Field: ({ limit, held, ...props }) => (
      <TimeField
        label="Time"
        {...(held !== undefined && { value: held as Time | null })}
        {...(limit !== 'none' && { min: new Time(limit === 'high' ? 9 : 7) })}
        {...props}
      />
    ),
  },
  DatePicker: {
    label: 'Date',
    text: '03102030',
    shown: '03/10/2030',
    given: '2030-03-10',
    Field: ({ limit, held, ...props }) => (
      <DatePicker
        defaultMode="input"
        {...(held !== undefined && { value: held as CalendarDate | null })}
        {...(limit !== 'none' && { min: day(limit === 'high' ? 6 : 1, 1) })}
        {...props}
      />
    ),
  },
};

describe.each(Object.keys(FIELDS))('%s refused by its limits', (name) => {
  const { label, text, shown, given, Field } = FIELDS[name]!;

  function open(strict = false, resetNow = false) {
    const onChange = vi.fn();
    const onInvalidChange = vi.fn();
    function Page() {
      const [limit, setLimit] = useState<LimitedProps['limit']>('high');
      return (
        <form onReset={() => (resetNow ? flushSync(() => setLimit('low')) : setLimit('low'))}>
          <Field
            limit={limit}
            onChange={(value) => onChange(String(value))}
            onInvalidChange={onInvalidChange}
          />
          <button type="button" onClick={() => setLimit('low')}>
            Lower
          </button>
          <button type="button" onClick={() => setLimit('none')}>
            Lift
          </button>
          <button type="reset">Reset</button>
        </form>
      );
    }
    render(strict ? <StrictMode children={<Page />} /> : <Page />);
    return { onChange, onInvalidChange };
  }

  it.each([
    ['Lower', false],
    ['Lift', false],
    ['Lower', true],
  ])(
    'takes the text once they let it (%s, strict %s), and tells the app once',
    async (how, strict) => {
      const { onChange, onInvalidChange } = open(strict);
      await type(label, text);
      expect(onInvalidChange).toHaveBeenCalledExactlyOnceWith(true, 'outOfRange');
      expect(onChange).not.toHaveBeenCalled();
      await press(how);
      expect(box(label)).toHaveValue(shown);
      expect(box(label)).not.toBeInvalid();
      expect(onInvalidChange.mock.calls).toEqual([
        [true, 'outOfRange'],
        [false, null],
      ]);
      expect(onChange).toHaveBeenCalledExactlyOnceWith(given);
    },
  );

  it('keeps a text that is no better for it, and says nothing', async () => {
    const { onChange, onInvalidChange } = open();
    await type(label, name === 'TimeField' ? '6:00' : '03102020');
    await press('Lower');
    expect(box(label)).toBeInvalid();
    await type(label, name === 'TimeField' ? 'soon' : '13452030');
    await press('Lift');
    expect(box(label)).toBeInvalid();
    expect(onChange).not.toHaveBeenCalled();
    expect(onInvalidChange.mock.calls).toEqual([
      [true, 'outOfRange'],
      [true, 'format'],
    ]);
  });

  it('leaves a text the person is on to until it is left', async () => {
    const lift = { now: () => {} };
    const onChange = vi.fn();
    function Page() {
      const [limit, setLimit] = useState<LimitedProps['limit']>('high');
      lift.now = () => setLimit('none');
      return <Field limit={limit} onChange={onChange} />;
    }
    render(<Page />);
    await type(label, text);
    await userEvent.type(box(label), '{Backspace}');
    const typed = (box(label) as HTMLInputElement).value;
    act(() => lift.now());
    expect(box(label)).toHaveValue(typed);
    expect(onChange).not.toHaveBeenCalled();
  });

  // The reset takes the text away: the limits it changes too never take it first.
  // A browser renders what the form's `onReset` changed before the reset is over; `act` after.
  it.each([false, true])(
    'is reset with its limits, and the app hears of no text (at once: %s)',
    async (now) => {
      const { onChange, onInvalidChange } = open(false, now);
      await type(label, text);
      await press('Reset');
      // A picker's date isn't its form's: the text it shows is put back all the same.
      expect(box(label)).not.toBeInvalid();
      if (name !== 'DatePicker') {
        expect(box(label)).toHaveValue('');
        expect(onChange).not.toHaveBeenCalled();
      }
      expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
    },
  );

  it('gives the date an app that kept its own refuses again, once', async () => {
    const onChange = vi.fn();
    const held = name === 'TimeField' ? new Time(10) : day(7, 1);
    const { rerender } = render(<Field limit="high" held={held} onChange={onChange} />);
    await type(label, text);
    onChange.mockClear();
    rerender(<Field limit="low" held={held} onChange={onChange} />);
    rerender(<Field limit="none" held={held} onChange={onChange} />);
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

it('takes a "closes at" typed before "opens at" is put right', async () => {
  const saved = vi.fn();
  function Hours() {
    const [opens, setOpens] = useState<Time | null>(new Time(9));
    const [closes, setCloses] = useState<Time | null>(null);
    const [invalid, setInvalid] = useState(false);
    return (
      <>
        <TimeField label="Opens" value={opens} onChange={setOpens} />
        <TimeField
          label="Closes"
          value={closes}
          onChange={setCloses}
          onInvalidChange={setInvalid}
          {...(opens && { min: opens })}
        />
        <button type="button" onClick={() => !invalid && saved(String(closes))}>
          Save
        </button>
      </>
    );
  }
  render(<Hours />);
  await type('Closes', '8:00');
  await userEvent.clear(box('Opens'));
  await userEvent.type(box('Opens'), '7:00');
  // One press: it reads "Opens", which lets "Closes" be.
  await press('Save');
  expect(saved).toHaveBeenCalledExactlyOnceWith('08:00:00');
});

it.each(['DateField', 'DatePicker'])('%s takes a day that is available after all', async (name) => {
  const onChange = vi.fn();
  const onInvalidChange = vi.fn();
  const field = (taken: number) => {
    const props = {
      isDateUnavailable: (date: { day: number }) => date.day === taken,
      onChange: (date: CalendarDate | null) => onChange(String(date)),
      onInvalidChange,
    };
    return name === 'DateField' ? (
      <DateField label="Date" {...props} />
    ) : (
      <DatePicker defaultMode="input" {...props} />
    );
  };
  const { rerender } = render(field(10));
  await type('Date', '03102030');
  rerender(field(10));
  expect(onInvalidChange).toHaveBeenCalledExactlyOnceWith(true, 'unavailable');
  rerender(field(11));
  expect(onChange).toHaveBeenCalledExactlyOnceWith('2030-03-10');
  expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
});

describe('DateRangePicker refused by its limits', () => {
  const told = ({ start, end }: DateRange) => `${start.toString()}/${end.toString()}`;

  it.each([
    ['in order', '03052030', '03082030', '2030-03-05/2030-03-08', '03/05/2030', '03/08/2030'],
    ['swapped', '03082030', '03052030', '2030-03-05/2030-03-05', '03/05/2030', '03/05/2030'],
  ])('takes both ends once they let them, %s', async (_, start, end, value, from, to) => {
    const onChange = vi.fn();
    const onInvalidChange = vi.fn();
    const picker = (min: CalendarDate) => (
      <DateRangePicker
        defaultMode="input"
        defaultValue={{ start: day(6, 10), end: day(6, 12) }}
        min={min}
        onChange={(range) => onChange(told(range))}
        onInvalidChange={onInvalidChange}
      />
    );
    const { rerender } = render(picker(day(6, 1)));
    await type('Start date', start);
    await type('End date', end);
    expect(onChange).not.toHaveBeenCalled();
    rerender(picker(day(1, 1)));
    expect(onChange).toHaveBeenLastCalledWith(value);
    // What the fields show is what the app has.
    expect(box('Start date')).toHaveValue(from);
    expect(box('End date')).toHaveValue(to);
    expect(onInvalidChange.mock.calls).toEqual([
      [true, 'outOfRange'],
      [false, null],
    ]);
  });

  it('takes an end its start’s unavailable days refused, as the start moves past them', async () => {
    const onChange = vi.fn();
    const onInvalidChange = vi.fn();
    render(
      <DateRangePicker
        defaultMode="input"
        defaultValue={{ start: day(3, 1), end: day(3, 2) }}
        isDateUnavailable={(date) => date.day === 10}
        onChange={(range) => onChange(told(range))}
        onInvalidChange={onInvalidChange}
      />,
    );
    await type('End date', '03122030');
    expect(onInvalidChange).toHaveBeenLastCalledWith(true, 'unavailable');
    await type('Start date', '03112030');
    expect(box('Start date')).toHaveValue('03/11/2030');
    expect(box('End date')).toHaveValue('03/12/2030');
    expect(onChange).toHaveBeenLastCalledWith('2030-03-11/2030-03-12');
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
  });

  // Both are let at once, and the end is asked about with the start just taken.
  it('refuses an end past an unavailable day after the start it takes', async () => {
    const onChange = vi.fn();
    const onInvalidChange = vi.fn();
    const picker = (min: CalendarDate) => (
      <DateRangePicker
        defaultMode="input"
        defaultValue={{ start: day(6, 11), end: day(6, 12) }}
        min={min}
        isDateUnavailable={(date) => date.day === 10}
        onChange={(range) => onChange(told(range))}
        onInvalidChange={onInvalidChange}
      />
    );
    const { rerender } = render(picker(day(6, 1)));
    await type('Start date', '03052030');
    await type('End date', '03122030');
    rerender(picker(day(1, 1)));
    expect(onChange).toHaveBeenCalledExactlyOnceWith('2030-03-05/2030-03-05');
    expect(box('End date')).toHaveValue('03/12/2030');
    expect(box('End date')).toHaveAccessibleDescription(/Date not available/);
    expect(onInvalidChange).toHaveBeenLastCalledWith(true, 'unavailable');
  });
});

// The app's Save may come in the same task as what changed the limits: it finds the value given.
it.each(Object.keys(FIELDS))('%s gives its text as the limits are rendered', async (name) => {
  const { label, text, given, Field } = FIELDS[name]!;
  const onChange = vi.fn();
  const heard: unknown[] = [];
  function Page({ limit }: { limit: LimitedProps['limit'] }) {
    // After the field's own layout effects, before any passive effect.
    useLayoutEffect(() => {
      heard.push(onChange.mock.lastCall?.[0]);
    }, [limit]);
    return <Field limit={limit} onChange={(value) => onChange(String(value))} />;
  }
  const { rerender } = render(<Page limit="high" />);
  await type(label, text);
  rerender(<Page limit="low" />);
  expect(heard).toEqual([undefined, given]);
});

describe.each([
  ['read-only', { readOnly: true }],
  ['disabled', { disabled: true }],
] as const)('a refused text in a field made %s', (_, off) => {
  it('is no refusal in a DateField until it can be edited', async () => {
    const onChange = vi.fn();
    const onInvalidChange = vi.fn();
    const field = (props: Partial<DateFieldProps>) => (
      <DateField label="Date" onChange={onChange} onInvalidChange={onInvalidChange} {...props} />
    );
    const { rerender } = render(field({ min: day(6, 1) }));
    await type('Date', '03102030');
    expect(onInvalidChange).toHaveBeenCalledExactlyOnceWith(true, 'outOfRange');
    rerender(field({ ...off, isDateUnavailable: () => true }));
    rerender(field({ ...off }));
    expect(box('Date')).toHaveValue('03/10/2030');
    expect(box('Date')).not.toBeInvalid();
    expect(screen.queryByText('Date out of range')).toBe(null);
    expect(onInvalidChange).toHaveBeenCalledTimes(2);
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
    // Nor as the focus passes through it.
    await userEvent.click(box('Date'));
    await userEvent.tab();
    expect(onChange).not.toHaveBeenCalled();
    rerender(field({ min: day(6, 1) }));
    expect(box('Date')).toBeInvalid();
    expect(onInvalidChange).toHaveBeenLastCalledWith(true, 'outOfRange');
    // Editable again, it's read again.
    rerender(field({ ...off }));
    rerender(field({}));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(day(3, 10));
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
  });

  it('is no refusal in a TimeField until it can be edited', async () => {
    const onChange = vi.fn();
    const onInvalidChange = vi.fn();
    const field = (props: Partial<TimeFieldProps>) => (
      <TimeField label="Time" onChange={onChange} onInvalidChange={onInvalidChange} {...props} />
    );
    const { rerender } = render(field({ min: new Time(9) }));
    await type('Time', '8:00');
    rerender(field({ ...off }));
    expect(box('Time')).toHaveValue('8:00 AM');
    expect(box('Time')).not.toBeInvalid();
    expect(screen.queryByText('Time out of range')).toBe(null);
    expect(onInvalidChange).toHaveBeenCalledTimes(2);
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
    await userEvent.click(box('Time'));
    await userEvent.tab();
    expect(onChange).not.toHaveBeenCalled();
    rerender(field({ min: new Time(9) }));
    expect(box('Time')).toBeInvalid();
    expect(onInvalidChange).toHaveBeenLastCalledWith(true, 'outOfRange');
    rerender(field({ ...off }));
    rerender(field({}));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(new Time(8));
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
  });
});
