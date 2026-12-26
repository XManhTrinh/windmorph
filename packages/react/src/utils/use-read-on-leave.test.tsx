import { CalendarDate, Time } from '@internationalized/date';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { flushSync } from 'react-dom';
import { describe, expect, it, vi } from 'vitest';
import { DateField, type DateFieldProps } from '../components/date-picker/DateField';
import { TimeField, type TimeFieldProps } from '../components/time-picker/TimeField';

const day = (month: number, date: number, year = 2030) => new CalendarDate(year, month, date);
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const box = (name: string) => screen.getByRole('textbox', { name });

const FIELDS = {
  DateField: {
    good: ['03102030', '03/10/2030', '2030-03-10'],
    bad: ['99992030', '99/99/2030'],
    other: '06/01/2030',
    Field: (props: { off: object; given?: boolean; heard: Heard }) => (
      <DateField
        label="At"
        onChange={(value) => props.heard.onChange(value && String(value))}
        onInvalidChange={props.heard.onInvalidChange}
        {...(props.given && { value: day(6, 1) })}
        {...(props.off as Partial<DateFieldProps>)}
      />
    ),
  },
  TimeField: {
    good: ['8:00', '8:00 AM', '08:00:00'],
    bad: ['99:99', '99:99'],
    other: '6:15 PM',
    Field: (props: { off: object; given?: boolean; heard: Heard }) => (
      <TimeField
        label="At"
        onChange={(value) => props.heard.onChange(value && String(value))}
        onInvalidChange={props.heard.onInvalidChange}
        {...(props.given && { value: new Time(18, 15) })}
        {...(props.off as Partial<TimeFieldProps>)}
      />
    ),
  },
};
interface Heard {
  onChange: (value: string | null) => void;
  onInvalidChange: (invalid: boolean, reason: string | null) => void;
}

describe.each(Object.keys(FIELDS) as (keyof typeof FIELDS)[])('%s, typed in', (name) => {
  const { good, bad, other, Field } = FIELDS[name];

  describe.each([
    ['disabled', { disabled: true }],
    ['read-only', { readOnly: true }],
  ])('just before it is %s', (_, off) => {
    function open() {
      const heard = { onChange: vi.fn(), onInvalidChange: vi.fn() };
      const page = (state: object, given = false) => (
        <form>
          <Field off={state} given={given} heard={heard} />
          <button type="button">Elsewhere</button>
          <button type="reset">Reset</button>
        </form>
      );
      const { rerender } = render(page({}));
      /** The person moves on while it can't be edited. */
      const leave = () => act(() => button('Elsewhere').focus());
      return {
        ...heard,
        leave,
        show: (state: object, given?: boolean) => rerender(page(state, given)),
      };
    }

    it('is read once it can be edited again', async () => {
      const { onChange, onInvalidChange, show, leave } = open();
      await userEvent.type(box('At'), good[0]!);
      show(off);
      leave();
      expect(onChange).not.toHaveBeenCalled();
      show({});
      expect(onChange).toHaveBeenCalledExactlyOnceWith(good[2]);
      expect(box('At')).toHaveValue(good[1]);
      show(off);
      show({});
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onInvalidChange).not.toHaveBeenCalled();
    });

    it('is refused then, if it is no date or time', async () => {
      const { onChange, onInvalidChange, show, leave } = open();
      await userEvent.type(box('At'), bad[0]!);
      show(off);
      leave();
      expect(box('At')).not.toBeInvalid();
      show({});
      expect(box('At')).toBeInvalid();
      expect(box('At')).toHaveValue(bad[1]);
      expect(onInvalidChange).toHaveBeenCalledExactlyOnceWith(true, 'format');
      expect(onChange).not.toHaveBeenCalled();
    });

    it('is no refusal any more once a refused text was put right', async () => {
      const { onChange, onInvalidChange, show, leave } = open();
      await userEvent.type(box('At'), `${bad[0]}{Enter}`);
      await userEvent.clear(box('At'));
      await userEvent.type(box('At'), good[0]!);
      show(off);
      leave();
      show({});
      expect(onInvalidChange.mock.calls).toEqual([
        [true, 'format'],
        [false, null],
      ]);
      expect(onChange).toHaveBeenLastCalledWith(good[2]);
      expect(box('At')).not.toBeInvalid();
    });

    it('is left alone while the person is still in it', async () => {
      const { onChange, onInvalidChange, show } = open();
      await userEvent.type(box('At'), good[0]!.slice(0, 1));
      show({ readOnly: true });
      show({});
      expect(box('At')).toHaveFocus();
      expect(box('At')).not.toBeInvalid();
      expect(onInvalidChange).not.toHaveBeenCalled();
      await userEvent.clear(box('At'));
      await userEvent.type(box('At'), good[0]!);
      await userEvent.tab();
      expect(onChange).toHaveBeenCalledExactlyOnceWith(good[2]);
    });

    it('is left alone once the person is back in it', async () => {
      const { onChange, onInvalidChange, show, leave } = open();
      await userEvent.type(box('At'), bad[0]!);
      show({ readOnly: true });
      leave();
      act(() => box('At').focus());
      show({});
      expect(box('At')).not.toBeInvalid();
      expect(onInvalidChange).not.toHaveBeenCalled();
      await userEvent.clear(box('At'));
      await userEvent.type(box('At'), good[0]!);
      await userEvent.tab();
      expect(onChange).toHaveBeenCalledExactlyOnceWith(good[2]);
    });

    it('gives way to a new value from the app', async () => {
      const { onChange, show, leave } = open();
      await userEvent.type(box('At'), good[0]!);
      show(off);
      leave();
      show(off, true);
      show({}, true);
      expect(box('At')).toHaveValue(other);
      expect(onChange).not.toHaveBeenCalled();
    });

    it('gives way to a reset of the form', async () => {
      const { onChange, show, leave } = open();
      await userEvent.type(box('At'), good[0]!);
      show(off);
      leave();
      fireEvent.click(button('Reset'));
      show({});
      expect(box('At')).toHaveValue('');
      expect(onChange).not.toHaveBeenCalled();
    });

    it('gives way to a reset that makes it editable in the same go', async () => {
      const onChange = vi.fn();
      function Page() {
        const [isOff, setOff] = useState(false);
        return (
          <form onReset={() => flushSync(() => setOff(false))}>
            <Field off={isOff ? off : {}} heard={{ onChange, onInvalidChange: () => {} }} />
            <button type="button" onClick={() => setOff(true)}>
              Lock
            </button>
            <button type="reset">Reset</button>
          </form>
        );
      }
      render(<Page />);
      await userEvent.type(box('At'), good[0]!);
      fireEvent.click(button('Lock'));
      act(() => button('Lock').focus());
      fireEvent.click(button('Reset'));
      await waitFor(() => expect(box('At')).toHaveValue(''));
      expect(onChange).not.toHaveBeenCalled();
    });
  });
});
