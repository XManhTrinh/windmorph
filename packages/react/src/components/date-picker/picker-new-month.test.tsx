import { CalendarDate } from '@internationalized/date';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { setMediaQueries } from '../../../test/setup';
import { DateField } from './DateField';
import { DatePicker, DateRangePicker, type DateRange } from './DatePicker';
import { COMPACT_WINDOW } from './use-media-query';

const day = (month: number, date: number, year = 2030) => new CalendarDate(year, month, date);
const range = (start: CalendarDate, days: number): DateRange => ({
  start,
  end: start.add({ days }),
});
const button = (name: string | RegExp) => screen.getByRole('button', { name });

/** The value as a day: a range's start. */
type Value = CalendarDate | null;
type Draw = (value: Value, onChange: (value: Value) => void) => ReactNode;

const drawRange =
  (monthLayout: 'paged' | 'scroll'): Draw =>
  (value, onChange) => (
    <DateRangePicker
      monthLayout={monthLayout}
      value={value && range(value, 3)}
      onChange={(next) => onChange(next.start)}
    />
  );
const PICKERS: Record<string, Draw> = {
  'an inline DatePicker': (value, onChange) => <DatePicker value={value} onChange={onChange} />,
  'a DateField’s full-screen calendar': (value, onChange) => (
    <DateField label="Date" value={value} onChange={onChange} />
  ),
  'a paged DateRangePicker': drawRange('paged'),
  'a scrolling DateRangePicker': drawRange('scroll'),
};

describe.each(Object.entries(PICKERS))('%s, as the app gives a value', (name, draw) => {
  const isScrolling = name === 'a scrolling DateRangePicker';
  const isRange = name.endsWith('RangePicker');
  beforeEach(() => {
    if (name.startsWith('a DateField')) setMediaQueries({ [COMPACT_WINDOW]: true });
  });

  /** Open on March 10, 2030; `give` is the app's own change, which answers only through it. */
  async function open() {
    let give: (value: Value) => void;
    function Page() {
      const [value, setValue] = useState<Value>(day(3, 10));
      give = setValue;
      return draw(value, () => {});
    }
    render(<Page />);
    if (name.startsWith('a DateField')) await userEvent.click(button('Open calendar'));
    await screen.findAllByRole('grid');
    expect(shown()).toBe('March 2030');
    return { give: (value: Value) => act(() => give(value)) };
  }
  const list = () =>
    document.querySelector('[data-slot="day"]')!.closest('table')!.parentElement!.parentElement!;
  const months = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
  function shown() {
    if (!isScrolling) return button(/Switch to selecting a year/).textContent;
    // The list starts in January 1900.
    return months.format(new Date(1900, Math.round(list().scrollTop / 336), 1));
  }
  async function browse() {
    if (isScrolling) {
      list().scrollTop += 336 * 2;
      fireEvent.scroll(list());
    } else {
      for (let i = 0; i < 2; i += 1) await userEvent.click(button('Next month'));
    }
    expect(shown()).toBe('May 2030');
  }
  async function pick() {
    await userEvent.click(button(/March 20, 2030/));
    if (isRange) await userEvent.click(button(/March 23, 2030/));
  }

  it.each([
    ['at first', async () => {}],
    ['browsed to another month', browse],
    ['with a day picked', pick],
  ])('turns to another date’s month, %s', async (_, before) => {
    const { give } = await open();
    await before();
    give(day(8, 12));
    expect(shown()).toBe('August 2030');
    expect(button(/August 12, 2030/)).toHaveAttribute('data-selected', 'true');
    give(day(1, 5, 2029));
    expect(shown()).toBe('January 2029');
  });

  it('stays on the month browsed to through the same date, its own late answer and none', async () => {
    const { give } = await open();
    await pick();
    await browse();
    give(day(3, 10));
    expect(shown()).toBe('May 2030');
    give(day(3, 20));
    expect(shown()).toBe('May 2030');
    give(null);
    expect(shown()).toBe('May 2030');
  });

  it('turns to a date typed in the text input mode as the calendar comes back', async () => {
    function Page() {
      const [value, setValue] = useState<Value>(day(3, 10));
      if (!isRange) return draw(value, setValue);
      return (
        <DateRangePicker
          monthLayout={isScrolling ? 'scroll' : 'paged'}
          defaultValue={range(day(3, 10), 3)}
        />
      );
    }
    render(<Page />);
    if (name.startsWith('a DateField')) await userEvent.click(button('Open calendar'));
    await screen.findAllByRole('grid');
    const type = async (date: string) => {
      await userEvent.click(button('Switch to text input mode'));
      const input = screen
        .getAllByRole('textbox', { name: isRange ? 'Start date' : 'Date' })
        .at(-1)!;
      await userEvent.clear(input);
      await userEvent.type(input, date);
      await userEvent.click(button('Switch to calendar input mode'));
      expect(button('Switch to text input mode')).toHaveFocus();
    };
    await type('10/09/2031');
    expect(shown()).toBe('October 2031');
    // A click alone, as a screen reader's, which leaves the text box its focus until then.
    await userEvent.click(button('Switch to text input mode'));
    const input = screen.getAllByRole('textbox', { name: isRange ? 'Start date' : 'Date' }).at(-1)!;
    await userEvent.clear(input);
    await userEvent.type(input, '07/04/2031');
    fireEvent.click(button('Switch to calendar input mode'));
    expect(document.querySelector('[data-slot="headline"]')).toHaveTextContent('Jul 4');
    expect(shown()).toBe('July 2031');
    await type('10/09/2031');
    expect(button(/October 9, 2031/)).toHaveAttribute('tabindex', '0');
    // Back from a month browsed to, the date there is shows too.
    if (isScrolling) list().scrollTop += 336 * 2;
    else await userEvent.click(button('Next month'));
    await userEvent.click(button('Switch to text input mode'));
    await userEvent.click(button('Switch to calendar input mode'));
    expect(shown()).toBe('October 2031');
  });

  describe('with a typed date the app answers late', () => {
    // A field's calendar edits a draft of its own, which answers at once.
    const isDraft = name.startsWith('a DateField');
    async function typeLate() {
      let answer: (accept: boolean) => void;
      function Page() {
        const [date, setDate] = useState<CalendarDate | null>(day(3, 10));
        const [dates, setDates] = useState<DateRange | null>(range(day(3, 10), 3));
        if (!isRange) {
          return draw(date, (next) => {
            answer = (accept) => act(() => setDate((now) => (accept ? next : now!.copy())));
          });
        }
        return (
          <DateRangePicker
            monthLayout={isScrolling ? 'scroll' : 'paged'}
            value={dates}
            onChange={(next) => {
              answer = (accept) => act(() => setDates((now) => (accept ? next : { ...now! })));
            }}
          />
        );
      }
      render(<Page />);
      await userEvent.click(button('Switch to text input mode'));
      const input = screen.getByRole('textbox', { name: isRange ? 'Start date' : 'Date' });
      await userEvent.clear(input);
      await userEvent.type(input, '10/09/2031');
      await userEvent.click(button('Switch to calendar input mode'));
      expect(shown()).toBe('March 2030');
      return (accept: boolean) => answer(accept);
    }

    it.skipIf(isDraft)('turns to it once it is there', async () => {
      const answer = await typeLate();
      answer(true);
      expect(shown()).toBe('October 2031');
      expect(button(/October 9, 2031/)).toHaveAttribute('tabindex', '0');
      expect(button('Switch to text input mode')).toHaveFocus();
    });

    it.skipIf(isDraft)('stays where it is when the app refuses it', async () => {
      const answer = await typeLate();
      answer(false);
      expect(shown()).toBe('March 2030');
      expect(button(/March 10, 2030/)).toHaveAttribute('tabindex', '0');
    });

    it.skipIf(isDraft)('leaves a person on the day they went to meanwhile', async () => {
      const answer = await typeLate();
      act(() => button(/March 10, 2030/).focus());
      await userEvent.keyboard('{ArrowRight}');
      answer(true);
      expect(shown()).toBe('March 2030');
      expect(button(/March 11, 2030/)).toHaveFocus();
    });
  });

  it('keeps the focus in the calendar on the new day, and never takes it', async () => {
    const { give } = await open();
    act(() => (document.activeElement as HTMLElement).blur());
    give(day(8, 12));
    expect(button(/August 12, 2030/)).not.toHaveFocus();
    act(() => button(/August 12, 2030/).focus());
    give(day(10, 3));
    expect(button(/October 3, 2030/)).toHaveFocus();
  });
});

it('a DateRangePicker with an open start turns to the month of the app’s range', async () => {
  // The day after the start's reach, in a calendar with unavailable days.
  const isDateUnavailable = ({ day }: { day: number }) => day === 25;
  const picker = (value: DateRange) => (
    <DateRangePicker monthLayout="paged" value={value} isDateUnavailable={isDateUnavailable} />
  );
  const { rerender } = render(picker(range(day(3, 10), 3)));
  await userEvent.click(button(/March 20, 2030/));
  rerender(picker(range(day(8, 12), 3)));
  expect(button(/Switch to selecting a year/)).toHaveTextContent('August 2030');
});
