import { CalendarDate, Time } from '@internationalized/date';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { setMediaQueries } from '../../../test/setup';
import { TimeField } from '../time-picker/TimeField';
import { TimePicker } from '../time-picker/TimePicker';
import { DateField } from './DateField';
import { COMPACT_WINDOW } from './use-media-query';

const day = (month: number, date: number, year = 2030) => new CalendarDate(year, month, date);
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const box = (name: string) => screen.getByRole('textbox', { name });

describe('a number typed in a TimePicker', () => {
  const picker = (value: Time) => <TimePicker value={value} hourCycle={24} mode="input" />;

  it('gives way to a new time from the app, though it is an hour', async () => {
    function Page() {
      const [time, setTime] = useState(new Time(9, 30));
      return (
        <>
          <button onClick={() => setTime(new Time(20, 15))}>Preset</button>
          <TimePicker value={time} onChange={setTime} hourCycle={24} mode="input" />
        </>
      );
    }
    render(<Page />);
    await userEvent.clear(box('Hour'));
    await userEvent.type(box('Hour'), '2');
    expect(box('Hour')).toHaveValue('2');
    fireEvent.click(button('Preset'));
    expect(box('Hour')).toHaveFocus();
    expect(box('Hour')).toHaveValue('20');
  });

  it('stays through the app’s own reading of it', async () => {
    function Page() {
      const [time, setTime] = useState(new Time(9, 30));
      // To five minutes.
      const snap = (next: Time) => setTime(next.set({ minute: Math.ceil(next.minute / 5) * 5 }));
      return <TimePicker value={time} onChange={snap} hourCycle={24} mode="input" />;
    }
    render(<Page />);
    await userEvent.clear(box('Minute'));
    await userEvent.type(box('Minute'), '37');
    expect(box('Minute')).toHaveValue('37');
    await userEvent.tab();
    expect(box('Minute')).toHaveValue('40');
  });

  it('stays while the app keeps its time', async () => {
    render(picker(new Time(9, 30)));
    await userEvent.clear(box('Hour'));
    await userEvent.type(box('Hour'), '2');
    expect(box('Hour')).toHaveValue('2');
  });
});

// OK would save the value there was over the app's new one.
describe('a field’s own picker, open as the app gives another value', () => {
  it('takes it into the docked calendar, and stays through the same date', async () => {
    const onChange = vi.fn();
    const field = (value: CalendarDate) => (
      <DateField label="Date" value={value} onChange={(date) => onChange(String(date))} />
    );
    const { rerender } = render(field(day(3, 10)));
    await userEvent.click(button('Open calendar'));
    const calendar = await screen.findByRole('dialog');
    await userEvent.click(within(calendar).getByRole('button', { name: /March 20, 2030/ }));
    rerender(field(day(3, 10)));
    expect(within(calendar).getByRole('button', { name: /March 20, 2030/ })).toHaveAttribute(
      'data-selected',
      'true',
    );
    rerender(field(day(3, 12)));
    fireEvent.click(within(calendar).getByRole('button', { name: 'OK' }));
    expect(onChange).not.toHaveBeenCalledWith('2030-03-20');
    expect(box('Date')).toHaveValue('03/12/2030');
  });

  it('takes a typed date the field reads late into the docked calendar, over one picked', async () => {
    const onChange = vi.fn();
    const field = (max: CalendarDate) => (
      <DateField label="Date" defaultValue={day(3, 10)} max={max} onChange={onChange} />
    );
    const { rerender } = render(field(day(12, 31)));
    await userEvent.clear(box('Date'));
    await userEvent.type(box('Date'), '10/09/2031{Enter}');
    await userEvent.click(button('Open calendar'));
    const calendar = await screen.findByRole('dialog');
    // The page is out of reach meanwhile, the text box too: only the app can let the date in.
    expect(screen.queryByRole('textbox', { name: 'Date' })).toBe(null);
    const [free] = within(calendar).getAllByRole('button', { name: / 15, / });
    await userEvent.click(free!);
    rerender(field(day(12, 31, 2032)));
    const typed = within(calendar).getByRole('button', { name: /October 9, 2031/ });
    expect(typed).toHaveAttribute('data-selected', 'true');
    expect(typed).toHaveAttribute('tabindex', '0');
    fireEvent.click(within(calendar).getByRole('button', { name: 'OK' }));
    expect(String(onChange.mock.lastCall![0])).toBe('2031-10-09');
  });

  it('takes it into the full-screen calendar', async () => {
    setMediaQueries({ [COMPACT_WINDOW]: true });
    const onChange = vi.fn();
    const field = (value: CalendarDate) => (
      <DateField label="Date" value={value} onChange={(date) => onChange(String(date))} />
    );
    const { rerender } = render(field(day(3, 10)));
    await userEvent.click(button('Open calendar'));
    await userEvent.click(await screen.findByRole('button', { name: /March 20, 2030/ }));
    rerender(field(day(3, 12)));
    fireEvent.click(button('Save'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
    expect(onChange).not.toHaveBeenCalledWith('2030-03-20');
  });

  it('takes it into the time dialog', async () => {
    const onChange = vi.fn();
    const field = (value: Time) => (
      <TimeField
        label="Time"
        value={value}
        hourCycle={24}
        onChange={(time) => onChange(String(time))}
      />
    );
    const { rerender } = render(field(new Time(9, 30)));
    await userEvent.click(button(/picker|time/i));
    await userEvent.clear(await screen.findByRole('textbox', { name: 'Hour' }));
    await userEvent.type(box('Hour'), '11');
    rerender(field(new Time(20, 15)));
    expect(box('Hour')).toHaveValue('20');
    fireEvent.click(button('OK'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
    expect(onChange).not.toHaveBeenCalledWith('11:30:00');
  });
});
