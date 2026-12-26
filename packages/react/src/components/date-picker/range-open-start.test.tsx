import { CalendarDate } from '@internationalized/date';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { startTransition, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DateRangePicker, type DateRange, type DateRangePickerProps } from './DatePicker';
import { PickerDialog } from './PickerDialog';
import { PickerDialogConfirmButton } from './PickerDialogConfirmButton';

const day = (month: number, date: number, year = 2030) => new CalendarDate(year, month, date);
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const box = (name: string) => screen.getByRole('textbox', { name });
const told = (range: DateRange | null) => (range ? `${range.start}/${range.end}` : null);
const range = { start: day(3, 10), end: day(3, 13) };

// What ends a start whose end is still open, besides the person picking the end.
describe.each(['scroll', 'paged'] as const)('an open start, monthLayout="%s"', (monthLayout) => {
  /** A dialog with the app's own buttons beside the picker, pressed by a click alone. */
  function open(props: Partial<DateRangePickerProps> = {}, initial: DateRange | null = range) {
    const saved = vi.fn();
    const onChange = vi.fn();
    const app = { answer: () => {} };
    function Page() {
      const [draft, setDraft] = useState<DateRange | null>(initial);
      const [min, setMin] = useState<CalendarDate>();
      const [max, setMax] = useState<CalendarDate>();
      const [taken, setTaken] = useState<number>();
      return (
        <PickerDialog
          aria-label="Dates"
          defaultOpen
          onConfirm={() => saved(told(draft))}
          confirmButton={<PickerDialogConfirmButton>OK</PickerDialogConfirmButton>}
        >
          <button onClick={() => setDraft(null)}>Clear</button>
          <button onClick={() => setDraft({ start: day(6, 1), end: day(6, 5) })}>Preset</button>
          <button onClick={() => setDraft({ start: day(3, 10), end: day(3, 13) })}>Same</button>
          <button onClick={() => setMin(day(3, 25))}>From the 25th</button>
          <button onClick={() => setMax(day(3, 15))}>Until the 15th</button>
          <button onClick={() => setTaken(20)}>The 20th is taken</button>
          <DateRangePicker
            monthLayout={monthLayout}
            value={draft}
            {...(min && { min })}
            {...(max && { max })}
            {...(taken && { isDateUnavailable: (date) => date.day === taken })}
            onChange={(next) => {
              onChange(told(next));
              app.answer = () => setDraft(next);
              if (!props.onChange) setDraft(next);
            }}
          />
        </PickerDialog>
      );
    }
    render(<Page />);
    return { saved, onChange, app };
  }

  it.each([
    ['Clear', null, ['', '']],
    ['Preset', '2030-06-01/2030-06-05', ['06/01/2030', '06/05/2030']],
  ])('gives way to the app’s own %s', async (name, expected, fields) => {
    const { saved, onChange } = open();
    await userEvent.click(button(/March 20, 2030/));
    expect(screen.getByText('Mar 20 – End date')).toBeInTheDocument();
    fireEvent.click(button(name));
    expect(screen.queryByText('Mar 20 – End date')).toBe(null);
    fireEvent.click(button('Switch to text input mode'));
    expect(box('Start date')).toHaveValue(fields[0]);
    expect(box('End date')).toHaveValue(fields[1]);
    fireEvent.click(button('OK'));
    await waitFor(() => expect(saved).toHaveBeenCalledExactlyOnceWith(expected));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('stays through the same dates in another object', async () => {
    open();
    await userEvent.click(button(/March 20, 2030/));
    fireEvent.click(button('Same'));
    expect(screen.getByText('Mar 20 – End date')).toBeInTheDocument();
  });

  it('stays through the app’s late answer to the range before', async () => {
    const { app, saved } = open({ onChange: () => {} });
    await userEvent.click(button(/March 5, 2030/));
    await userEvent.click(button(/March 7, 2030/));
    await userEvent.click(button(/March 20, 2030/));
    act(() => startTransition(app.answer));
    expect(screen.getByText('Mar 20 – End date')).toBeInTheDocument();
    // An answer is that once: the same dates brought back later are the app's own.
    fireEvent.click(button('Same'));
    expect(screen.getByText('Mar 10 – Mar 13')).toBeInTheDocument();
    fireEvent.click(button('OK'));
    await waitFor(() => expect(saved).toHaveBeenCalledExactlyOnceWith('2030-03-10/2030-03-13'));
  });

  it('gives way to a range picked before, once the app brings it back', async () => {
    const { saved } = open();
    await userEvent.click(button(/March 5, 2030/));
    await userEvent.click(button(/March 6, 2030/));
    await userEvent.click(button(/March 10, 2030/));
    await userEvent.click(button(/March 13, 2030/));
    fireEvent.click(button('Preset'));
    await userEvent.click(button(/March 20, 2030/));
    fireEvent.click(button('Same'));
    fireEvent.click(button('OK'));
    await waitFor(() => expect(saved).toHaveBeenCalledExactlyOnceWith('2030-03-10/2030-03-13'));
  });

  it.each(['From the 25th', 'Until the 15th', 'The 20th is taken'])(
    'gives way to limits it is outside of (%s)',
    async (name) => {
      const { saved } = open();
      await userEvent.click(button(/March 20, 2030/));
      fireEvent.click(button(name));
      expect(screen.getByText('Mar 10 – Mar 13')).toBeInTheDocument();
      fireEvent.click(button('OK'));
      await waitFor(() => expect(saved).toHaveBeenCalledExactlyOnceWith('2030-03-10/2030-03-13'));
    },
  );
});

describe('a range’s headline', () => {
  it.each([
    [{ start: day(3, 20), end: day(3, 20, 2031) }, 'Mar 20, 2030 – Mar 20, 2031'],
    [{ start: day(12, 30), end: day(1, 2, 2031) }, 'Dec 30, 2030 – Jan 2, 2031'],
    [{ start: day(1, 1), end: day(12, 31) }, 'Jan 1 – Dec 31'],
  ])('has the years only when they differ', (value, headline) => {
    render(<DateRangePicker value={value} />);
    expect(screen.getByText(headline)).toHaveClass('text-title-large');
  });
});
