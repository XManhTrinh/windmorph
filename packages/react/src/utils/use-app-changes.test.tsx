import { CalendarDate, Time } from '@internationalized/date';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setMediaQueries } from '../../test/setup';
import { DateField } from '../components/date-picker/DateField';
import { DateRangePicker, type DateRange } from '../components/date-picker/DatePicker';
import { COMPACT_WINDOW } from '../components/date-picker/use-media-query';
import { TimeField } from '../components/time-picker/TimeField';
import { TimePicker } from '../components/time-picker/TimePicker';

/*
 * An app answers what it's given at once, late (once a save or a transition is done), never, or
 * with something else. Each field and picker keeps what the person does meanwhile through an
 * answer, and gives way to anything else.
 */
const day = (month: number, date: number, year = 2030) => new CalendarDate(year, month, date);
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const box = (name: string) => screen.getByRole('textbox', { name });
const pressDay = async (name: RegExp) =>
  userEvent.click(await screen.findByRole('button', { name }));

interface App<T> {
  value: T;
  isAnswering: boolean;
  onChange: (value: T) => void;
}
/** An app with the value in its state; `give` sets it as the app, `saved` is what it was told. */
function run<T>(initial: T, isAnswering: boolean, draw: (app: App<T>) => React.ReactNode) {
  const saved: string[] = [];
  let set: (value: T) => void;
  function Page() {
    const [value, setValue] = useState(initial);
    set = setValue;
    const onChange = (next: T) => {
      saved.push(String(next));
      if (isAnswering) setValue(next);
    };
    return draw({ value, isAnswering, onChange });
  }
  render(<Page />);
  return { saved, give: (value: T) => act(() => set(value)) };
}

const OPENED = {
  'the docked calendar': {
    typed: ['03102030', day(3, 10)],
    initial: day(3, 5),
    other: day(3, 12),
    otherText: '03/12/2030',
    pick: () => pressDay(/March 20, 2030/),
    picked: ['2030-03-20', '2030-03-20'],
    ok: 'OK',
  },
  'the full-screen calendar': {
    typed: ['03102030', day(3, 10)],
    initial: day(3, 5),
    other: day(3, 12),
    otherText: '03/12/2030',
    pick: () => pressDay(/March 20, 2030/),
    picked: ['2030-03-20', '2030-03-20'],
    ok: 'Save',
  },
  'the time dialog': {
    typed: ['8:00', new Time(8)],
    initial: new Time(9, 30),
    other: new Time(20, 15),
    otherText: '20:15',
    pick: async () => {
      await userEvent.clear(await screen.findByRole('textbox', { name: 'Hour' }));
      await userEvent.type(box('Hour'), '11');
    },
    // Over the time there was, or the one typed.
    picked: ['11:30:00', '11:00:00'],
    ok: 'OK',
  },
} as const;

describe.each(Object.keys(OPENED) as (keyof typeof OPENED)[])('a text typed before %s', (name) => {
  const { typed, initial, other, otherText, pick, picked, ok } = OPENED[name];
  const [text, value] = typed;
  beforeEach(() => {
    if (name === 'the full-screen calendar') setMediaQueries({ [COMPACT_WINDOW]: true });
  });

  async function open(isAnswering: boolean) {
    const app = run<CalendarDate | Time | null>(initial, isAnswering, ({ value, onChange }) =>
      name === 'the time dialog' ? (
        <TimeField label="At" value={value as Time} hourCycle={24} onChange={onChange} />
      ) : (
        <DateField label="At" value={value as CalendarDate} onChange={onChange} />
      ),
    );
    await userEvent.clear(box('At'));
    await userEvent.type(box('At'), text);
    await userEvent.click(button(/Open/));
    await screen.findByRole('dialog');
    expect(app.saved.at(-1)).toBe(String(value));
    return app;
  }
  const confirm = async () => {
    fireEvent.click(button(ok));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
  };

  it('answered at once: OK saves what is picked', async () => {
    const { saved } = await open(true);
    await pick();
    await confirm();
    expect(saved.at(-1)).toBe(picked[1]);
  });

  it('answered once something is picked: OK saves what is picked', async () => {
    const { saved, give } = await open(false);
    await pick();
    give(value);
    await confirm();
    expect(saved.at(-1)).toBe(picked[0]);
  });

  it('answered before anything is picked: the picker follows', async () => {
    const { saved, give } = await open(false);
    give(value);
    await confirm();
    expect(saved.at(-1)).toBe(String(value));
  });

  it('never answered: OK saves what is picked', async () => {
    const { saved } = await open(false);
    await pick();
    await confirm();
    expect(saved.at(-1)).toBe(picked[0]);
  });

  it('answered with something else: OK keeps that', async () => {
    const { saved, give } = await open(false);
    await pick();
    give(other);
    await confirm();
    expect(saved).not.toContain(picked[0]);
    expect(box('At')).toHaveValue(otherText);
  });
});

describe('a date typed beside the open docked calendar', () => {
  it('takes the place of a day picked before it, and not of one after', async () => {
    const { saved } = run<CalendarDate | null>(day(3, 5), true, ({ value, onChange }) => (
      <DateField label="Date" value={value} onChange={onChange} />
    ));
    const isPicked = (name: RegExp) =>
      expect(button(name)).toHaveAttribute('data-selected', 'true');
    const text = box('Date');
    await userEvent.click(button('Open calendar'));
    await pressDay(/March 20, 2030/);
    await userEvent.tripleClick(text);
    await userEvent.keyboard('03122030{Enter}');
    isPicked(/March 12, 2030/);
    await pressDay(/March 21, 2030/);
    isPicked(/March 21, 2030/);
    fireEvent.click(button('OK'));
    expect(saved).toEqual(['2030-03-12', '2030-03-21']);
  });
});

describe('the docked calendar, open as the app gives a date in another month', () => {
  it.each([
    ['nothing picked', false],
    ['a day picked', true],
  ])('shows that month, and Enter saves its day, with %s', async (_, isPicked) => {
    const { saved, give } = run<CalendarDate | null>(day(3, 10), true, ({ value, onChange }) => (
      <DateField label="Date" value={value} onChange={onChange} />
    ));
    await userEvent.click(button('Open calendar'));
    if (isPicked) await pressDay(/March 20, 2030/);
    give(day(6, 12));
    const calendar = within(screen.getByRole('dialog'));
    const given = calendar.getByRole('button', { name: /June 12, 2030/ });
    expect(given).toHaveAttribute('data-selected', 'true');
    expect(given).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
    expect(saved).not.toContain('2030-03-10');
    expect(saved).not.toContain('2030-03-20');
    expect(box('Date')).toHaveValue('06/12/2030');
  });

  it('stays on its month as the app clears the date', async () => {
    const { give } = run<CalendarDate | null>(day(3, 10), true, ({ value, onChange }) => (
      <DateField label="Date" value={value} onChange={onChange} />
    ));
    await userEvent.click(button('Open calendar'));
    give(null);
    expect(button(/March 10, 2030/)).not.toHaveAttribute('data-selected');
  });
});

it('a time picked from a TimeField’s list over a typed one is given once', async () => {
  const { saved } = run<Time | null>(null, false, ({ value, onChange }) => (
    <TimeField label="At" presentation="docked" value={value} onChange={onChange} />
  ));
  const text = box('At');
  await userEvent.click(button('Open time picker'));
  await screen.findByRole('listbox');
  await userEvent.click(text);
  await userEvent.keyboard('8');
  await userEvent.click(screen.getByRole('option', { name: '8:30 AM' }));
  await userEvent.tab();
  expect(saved).toEqual(['08:30:00']);
});

describe('a number typed in a TimePicker', () => {
  async function type(isAnswering: boolean) {
    const app = run(new Time(9, 30), isAnswering, ({ value, onChange }) => (
      <TimePicker value={value} onChange={onChange} hourCycle={24} mode="input" />
    ));
    await userEvent.clear(box('Minute'));
    await userEvent.type(box('Minute'), '45');
    expect(app.saved).toEqual(['09:04:00', '09:45:00']);
    return app;
  }

  it('stays through late answers to each of its digits', async () => {
    const { give } = await type(false);
    give(new Time(9, 4));
    expect(box('Minute')).toHaveValue('45');
    give(new Time(9, 45));
    expect(box('Minute')).toHaveValue('45');
    // Each is an answer once.
    give(new Time(9, 4));
    expect(box('Minute')).toHaveValue('04');
  });

  it.each([true, false])('stays, answered at once or never (%s)', async (isAnswering) => {
    await type(isAnswering);
    expect(box('Minute')).toHaveValue('45');
  });

  it('gives way to something else', async () => {
    const { give } = await type(false);
    give(new Time(20, 15));
    expect(box('Minute')).toHaveValue('15');
  });
});

describe('a DateRangePicker’s open start', () => {
  const range = (from: number, to: number) => ({ start: day(3, from), end: day(3, to) });
  async function open(isAnswering: boolean) {
    const app = run<DateRange | null>(range(10, 13), isAnswering, ({ value, onChange }) => (
      <DateRangePicker value={value} onChange={onChange} monthLayout="paged" />
    ));
    for (const date of [2, 3, 5, 7, 20]) await pressDay(new RegExp(`March ${date}, 2030`));
    return app;
  }
  const headline = () => document.querySelector('[data-slot="headline"]')!.textContent;

  it('stays through late answers to each range before it', async () => {
    const { give } = await open(false);
    give(range(2, 3));
    give(range(5, 7));
    expect(headline()).toBe('Mar 20 – End date');
  });

  it.each([true, false])('stays, answered at once or never (%s)', async (isAnswering) => {
    await open(isAnswering);
    expect(headline()).toBe('Mar 20 – End date');
  });

  it('gives way to something else', async () => {
    const { give } = await open(false);
    give(range(11, 12));
    expect(headline()).toBe('Mar 11 – Mar 12');
  });
});

describe.each(['DateField', 'TimeField'])('Enter in a %s', (name) => {
  const isDate = name === 'DateField';
  const value = isDate ? day(3, 1) : new Time(8);
  const other = isDate ? day(6, 1) : new Time(18, 15);

  describe.each(['disabled', 'readOnly'])('that is %s while it saves', (lock) => {
    /** Saves on `onChange`, locked until `unlock`. */
    async function enter() {
      const onChange = vi.fn();
      const app = { set: (_: { value?: typeof value; isSaving?: boolean }) => {} };
      function Page() {
        const [state, setState] = useState<{ value?: typeof value; isSaving?: boolean }>({});
        app.set = (next) => act(() => setState((before) => ({ ...before, ...next })));
        const props = {
          label: 'At',
          [lock]: state.isSaving ?? false,
          onChange: (next: unknown) => {
            onChange(String(next));
            setState((before) => ({ ...before, isSaving: true }));
          },
        };
        return (
          <>
            {isDate ? (
              <DateField {...props} value={(state.value as CalendarDate) ?? null} />
            ) : (
              <TimeField {...props} value={(state.value as Time) ?? null} />
            )}
            <button>Elsewhere</button>
          </>
        );
      }
      render(<Page />);
      // Written another way than the field does.
      await userEvent.type(box('At'), isDate ? '3/1/2030{Enter}' : '8{Enter}');
      act(() => button('Elsewhere').focus());
      return { onChange, set: app.set };
    }

    it.each([
      ['with the unlock', { value, isSaving: false }, {}],
      ['after it', { isSaving: false }, { value }],
      ['never', { isSaving: false }, {}],
      ['with something else', { isSaving: false }, { value: other }],
    ])('is saved once, answered %s', async (_, first, then) => {
      const { onChange, set } = await enter();
      set(first);
      set(then);
      expect(onChange).toHaveBeenCalledExactlyOnceWith(String(value));
    });
  });

  it('is given once, though the app has not answered as the focus leaves', async () => {
    const onChange = vi.fn();
    render(
      isDate ? (
        <DateField label="At" value={null} onChange={onChange} />
      ) : (
        <TimeField label="At" value={null} onChange={onChange} />
      ),
    );
    await userEvent.type(box('At'), isDate ? '3/1/2030{Enter}' : '8{Enter}');
    await userEvent.tab();
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
