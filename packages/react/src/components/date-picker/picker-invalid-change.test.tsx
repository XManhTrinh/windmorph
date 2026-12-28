import { CalendarDate } from '@internationalized/date';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../button/Button';
import { DatePicker, DateRangePicker, type DateRange } from './DatePicker';
import { PickerDialog } from './PickerDialog';

/*
 * The pickers' `onChange` only gives dates: `onInvalidChange` tells an app with a Save of its own
 * that a typed field shows a text the picker's value isn't.
 */
const march = new CalendarDate(2030, 3, 10);
const box = (name: string) => screen.getByRole('textbox', { name });
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));

/** Replaces a field's text and commits it with Enter. */
async function type(name: string, text: string) {
  await userEvent.clear(box(name));
  await userEvent.type(box(name), `${text}{Enter}`);
}

describe('DatePicker onInvalidChange', () => {
  it('tells the app each reason, and when a typed date is valid again', async () => {
    const onChange = vi.fn();
    const onInvalidChange = vi.fn();
    render(
      <StrictMode>
        <DatePicker
          defaultMode="input"
          min={new CalendarDate(2030, 1, 1)}
          isDateUnavailable={(date) => date.day === 15}
          onChange={onChange}
          onInvalidChange={onInvalidChange}
        />
      </StrictMode>,
    );
    await userEvent.type(box('Date'), '13452030');
    // Neither the first render nor typing is a commit.
    expect(onInvalidChange).not.toHaveBeenCalled();
    await userEvent.tab();
    expect(onInvalidChange).toHaveBeenCalledExactlyOnceWith(true, 'format');
    // The same reason again is no news.
    await type('Date', '14452030');
    expect(onInvalidChange).toHaveBeenCalledTimes(1);
    await type('Date', '01012020');
    await type('Date', '03152030');
    expect(onChange).not.toHaveBeenCalled();
    await type('Date', '03142030');
    expect(onInvalidChange.mock.calls).toEqual([
      [true, 'format'],
      [true, 'outOfRange'],
      [true, 'unavailable'],
      [false, null],
    ]);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(new CalendarDate(2030, 3, 14));
  });

  // The picker keeps its date, which the empty field doesn't show.
  it('counts a cleared date as refused, until one is typed again', async () => {
    const onChange = vi.fn();
    const onInvalidChange = vi.fn();
    render(
      <DatePicker
        defaultMode="input"
        defaultValue={march}
        onChange={onChange}
        onInvalidChange={onInvalidChange}
      />,
    );
    await userEvent.clear(box('Date'));
    await userEvent.tab();
    expect(onInvalidChange).toHaveBeenCalledExactlyOnceWith(true, 'format');
    expect(box('Date')).toHaveValue('');
    expect(box('Date')).toBeInvalid();
    expect(box('Date')).toHaveAccessibleDescription(/Enter a date as MM\/DD\/YYYY/);
    // The very date it kept.
    await type('Date', '03102030');
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
    expect(box('Date')).not.toBeInvalid();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('takes an empty field for valid while the picker has no date', async () => {
    const onInvalidChange = vi.fn();
    render(<DatePicker defaultMode="input" onInvalidChange={onInvalidChange} />);
    await userEvent.click(box('Date'));
    await userEvent.tab();
    expect(onInvalidChange).not.toHaveBeenCalled();
    expect(box('Date')).not.toBeInvalid();
    await type('Date', '13452030');
    await userEvent.clear(box('Date'));
    await userEvent.tab();
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
  });

  it('tells the app a new date, and its form’s reset, leave it valid again', async () => {
    const onInvalidChange = vi.fn();
    function Booking() {
      const [date, setDate] = useState(march);
      return (
        <form>
          <DatePicker
            defaultMode="input"
            value={date}
            onChange={setDate}
            onInvalidChange={onInvalidChange}
          />
          <button type="button" onClick={() => setDate(new CalendarDate(2030, 3, 12))}>
            Later
          </button>
          <button type="reset">Reset</button>
        </form>
      );
    }
    render(<Booking />);
    await type('Date', '13452030');
    await press('Later');
    expect(box('Date')).toHaveValue('03/12/2030');
    await type('Date', '13452030');
    await press('Reset');
    expect(box('Date')).toHaveValue('03/12/2030');
    expect(onInvalidChange.mock.calls).toEqual([
      [true, 'format'],
      [false, null],
      [true, 'format'],
      [false, null],
    ]);
  });

  // The calendar shows the date the picker has, and the refused text is gone.
  it('tells the app the switch to the calendar leaves it valid, once', async () => {
    const onInvalidChange = vi.fn();
    render(
      <DatePicker defaultMode="input" defaultValue={march} onInvalidChange={onInvalidChange} />,
    );
    await type('Date', '13452030');
    await press('Switch to calendar input mode');
    expect(onInvalidChange).toHaveBeenCalledTimes(2);
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
    // Nothing refused: the switches say nothing.
    await press('Switch to text input mode');
    await press('Switch to calendar input mode');
    expect(onInvalidChange).toHaveBeenCalledTimes(2);
  });

  it('reads a text not committed yet as the switch is pressed, then drops it', async () => {
    const onInvalidChange = vi.fn();
    render(
      <DatePicker defaultMode="input" defaultValue={march} onInvalidChange={onInvalidChange} />,
    );
    await userEvent.clear(box('Date'));
    await userEvent.type(box('Date'), '13452030');
    await press('Switch to calendar input mode');
    expect(onInvalidChange.mock.calls).toEqual([
      [true, 'format'],
      [false, null],
    ]);
  });

  it('tells the app it is valid as the picker leaves the page', async () => {
    const onInvalidChange = vi.fn();
    const { unmount } = render(
      <DatePicker defaultMode="input" onInvalidChange={onInvalidChange} />,
    );
    await type('Date', '13452030');
    unmount();
    expect(onInvalidChange.mock.calls).toEqual([
      [true, 'format'],
      [false, null],
    ]);
  });

  it('is told of a cleared date a dialog’s Save holds, too', async () => {
    const onConfirm = vi.fn();
    const onInvalidChange = vi.fn();
    render(
      <PickerDialog
        aria-label="Select date"
        defaultOpen
        fullScreen="always"
        onConfirm={onConfirm}
        confirmButton={<Button variant="text">OK</Button>}
      >
        <DatePicker defaultMode="input" defaultValue={march} onInvalidChange={onInvalidChange} />
      </PickerDialog>,
    );
    await userEvent.clear(box('Date'));
    await press('Save');
    await vi.waitFor(() => expect(box('Date')).toHaveFocus());
    expect(onInvalidChange).toHaveBeenCalledExactlyOnceWith(true, 'format');
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

describe('DateRangePicker onInvalidChange', () => {
  const range = { start: march, end: new CalendarDate(2030, 3, 13) };

  it('is invalid while either field refuses its text, with the start’s reason first', async () => {
    const onInvalidChange = vi.fn();
    render(
      <StrictMode>
        <DateRangePicker
          defaultMode="input"
          defaultValue={range}
          min={new CalendarDate(2030, 1, 1)}
          onInvalidChange={onInvalidChange}
        />
      </StrictMode>,
    );
    expect(onInvalidChange).not.toHaveBeenCalled();
    await type('End date', '01012020');
    expect(onInvalidChange).toHaveBeenLastCalledWith(true, 'outOfRange');
    await type('Start date', '13452030');
    expect(onInvalidChange).toHaveBeenLastCalledWith(true, 'format');
    // The start put right leaves the end's.
    await type('Start date', '03112030');
    expect(onInvalidChange).toHaveBeenLastCalledWith(true, 'outOfRange');
    expect(box('End date')).toHaveValue('01/01/2020');
    await type('End date', '03202030');
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
    expect(onInvalidChange).toHaveBeenCalledTimes(4);
  });

  // Typing one end can move the other; the picker's range then holds a day the refused field
  // doesn't show, and never says the range is right.
  describe.each(['scroll', 'paged'] as const)('with monthLayout="%s"', (monthLayout) => {
    const shown = ({ start, end }: DateRange) => `${start.toString()}/${end.toString()}`;
    const open = (defaultValue: DateRange | null) => {
      const onChange = vi.fn();
      const onInvalidChange = vi.fn();
      render(
        <DateRangePicker
          defaultMode="input"
          monthLayout={monthLayout}
          defaultValue={defaultValue}
          onChange={(value) => onChange(shown(value))}
          onInvalidChange={onInvalidChange}
        />,
      );
      return { onChange, onInvalidChange };
    };

    it.each([
      ['no range', null, '03202030', '2030-03-20/2030-03-20'],
      ['an end after the start', range, '03202030', '2030-03-10/2030-03-20'],
      ['an end before the start', range, '03052030', '2030-03-05/2030-03-05'],
    ])('keeps a refused start as the end is typed: %s', async (_, value, end, told) => {
      const { onChange, onInvalidChange } = open(value);
      await type('Start date', '02302030');
      await type('End date', end);
      expect(onChange).toHaveBeenCalledExactlyOnceWith(told);
      expect(box('Start date')).toHaveValue('02/30/2030');
      expect(box('Start date')).toBeInvalid();
      expect(box('End date')).not.toBeInvalid();
      expect(onInvalidChange).toHaveBeenCalledExactlyOnceWith(true, 'format');
      await type('Start date', '03012030');
      expect(box('Start date')).toHaveValue('03/01/2030');
      expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
      expect(onChange).toHaveBeenLastCalledWith(`2030-03-01/${told.split('/')[1]!}`);
    });

    it.each([
      ['no range', null, '03202030', '2030-03-20/2030-03-20'],
      ['a start before the end', range, '03012030', '2030-03-01/2030-03-13'],
      ['a start after the end', range, '03202030', '2030-03-20/2030-03-20'],
    ])('keeps a refused end as the start is typed: %s', async (_, value, start, told) => {
      const { onChange, onInvalidChange } = open(value);
      await type('End date', '04312030');
      await type('Start date', start);
      expect(onChange).toHaveBeenCalledExactlyOnceWith(told);
      expect(box('End date')).toHaveValue('04/31/2030');
      expect(box('End date')).toBeInvalid();
      expect(box('Start date')).not.toBeInvalid();
      expect(onInvalidChange).toHaveBeenCalledExactlyOnceWith(true, 'format');
      await type('End date', '04302030');
      expect(box('End date')).toHaveValue('04/30/2030');
      expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
      expect(onChange).toHaveBeenLastCalledWith(`${told.split('/')[0]!}/2030-04-30`);
    });

    // The kept text is only kept for the person: a reset or the app's own range replaces it.
    it.each([
      ['start', 'Start date', '02302030', 'End date', '03202030', 'reset'],
      ['end', 'End date', '04312030', 'Start date', '03012030', 'reset'],
      ['start', 'Start date', '02302030', 'End date', '03202030', 'new range'],
      ['end', 'End date', '04312030', 'Start date', '03012030', 'new range'],
    ])(
      'replaces a kept %s: %s "%s", then %s "%s", then a %s',
      async (_, refused, text, other, date, how) => {
        const onInvalidChange = vi.fn();
        const next = { start: new CalendarDate(2030, 5, 1), end: new CalendarDate(2030, 5, 9) };
        function Page() {
          const [value, setValue] = useState<DateRange | null>(range);
          return (
            <form>
              <DateRangePicker
                defaultMode="input"
                monthLayout={monthLayout}
                value={value}
                onChange={setValue}
                onInvalidChange={onInvalidChange}
              />
              <button type="reset">reset</button>
              <button type="button" onClick={() => setValue(next)}>
                new range
              </button>
            </form>
          );
        }
        render(<Page />);
        await type(refused, text);
        await type(other, date);
        expect(box(refused)).toBeInvalid();
        await userEvent.click(screen.getByRole('button', { name: how }));
        await waitFor(() => expect(box(refused)).not.toBeInvalid());
        const kept = refused === 'Start date' ? '03/10/2030' : '03/13/2030';
        const given = refused === 'Start date' ? '05/01/2030' : '05/09/2030';
        expect(box(refused)).toHaveValue(how === 'reset' ? kept : given);
        expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
      },
    );

    // The answer comes in a render of its own, after others that still have the range before.
    it.each([
      ['start', 'Start date', '02302030', 'End date', '03052030', '03/05/2030'],
      ['end', 'End date', '04312030', 'Start date', '03202030', '03/20/2030'],
    ])(
      'keeps a refused %s when the app answers later',
      async (_, refused, text, other, date, shown) => {
        const onInvalidChange = vi.fn();
        const app = { answer: () => {} };
        function Page() {
          const [value, setValue] = useState<DateRange | null>(range);
          const [, rerender] = useState(0);
          return (
            <form>
              <DateRangePicker
                defaultMode="input"
                monthLayout={monthLayout}
                value={value}
                onChange={(next) => {
                  app.answer = () => setValue(next);
                }}
                onInvalidChange={onInvalidChange}
              />
              <button type="button" onClick={() => rerender((count) => count + 1)}>
                Render
              </button>
              <button type="reset">Reset</button>
            </form>
          );
        }
        render(<Page />);
        await type(refused, text);
        await type(other, date);
        await press('Render');
        act(() => app.answer());
        expect(box(other)).toHaveValue(shown);
        const kept = box(refused) as HTMLInputElement;
        expect(kept.value.replace(/\D/g, '')).toBe(text);
        expect(kept).toBeInvalid();
        expect(onInvalidChange).toHaveBeenCalledExactlyOnceWith(true, 'format');
        // Kept for the person only: a reset still writes the date there is.
        await press('Reset');
        await waitFor(() => expect(kept).not.toBeInvalid());
        expect(kept).toHaveValue(shown);
      },
    );

    // The first end typed was declined: the next is put with the range there is, not with that.
    it('takes each end with the range the app has', async () => {
      const onChange = vi.fn();
      render(
        <DateRangePicker
          defaultMode="input"
          monthLayout={monthLayout}
          value={range}
          onChange={(next) => onChange(shown(next))}
        />,
      );
      await type('Start date', '03112030');
      expect(onChange).toHaveBeenLastCalledWith('2030-03-11/2030-03-13');
      await type('End date', '03202030');
      expect(onChange).toHaveBeenLastCalledWith('2030-03-10/2030-03-20');
    });

    it('moves an end that isn’t refused along with a later start', async () => {
      open(range);
      await type('Start date', '03202030');
      expect(box('End date')).toHaveValue('03/20/2030');
      await type('End date', '03052030');
      expect(box('Start date')).toHaveValue('03/05/2030');
    });
  });

  it('counts a cleared end as refused while the picker has a range', async () => {
    const onChange = vi.fn();
    const onInvalidChange = vi.fn();
    render(
      <DateRangePicker
        defaultMode="input"
        defaultValue={range}
        onChange={onChange}
        onInvalidChange={onInvalidChange}
      />,
    );
    await userEvent.clear(box('End date'));
    await userEvent.tab();
    expect(onInvalidChange).toHaveBeenCalledExactlyOnceWith(true, 'format');
    expect(box('End date')).toBeInvalid();
    expect(onChange).not.toHaveBeenCalled();
  });

  // One field's answer after the other would say the range is still refused in between.
  it.each(['Later', 'Reset', 'Switch to calendar input mode'])(
    'tells the app once when both fields are valid again (%s)',
    async (button) => {
      const onInvalidChange = vi.fn();
      function Booking() {
        const [dates, setDates] = useState<DateRange>(range);
        return (
          <form>
            <DateRangePicker
              defaultMode="input"
              value={dates}
              min={new CalendarDate(2030, 1, 1)}
              onChange={setDates}
              onInvalidChange={onInvalidChange}
            />
            <button
              type="button"
              onClick={() =>
                setDates({ start: new CalendarDate(2030, 4, 1), end: new CalendarDate(2030, 4, 3) })
              }
            >
              Later
            </button>
            <button type="reset">Reset</button>
          </form>
        );
      }
      render(<Booking />);
      await type('Start date', '13452030');
      await type('End date', '01012020');
      expect(onInvalidChange).toHaveBeenCalledExactlyOnceWith(true, 'format');
      await press(button);
      expect(onInvalidChange.mock.calls).toEqual([
        [true, 'format'],
        [false, null],
      ]);
    },
  );
});
