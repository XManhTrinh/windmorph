import { CalendarDate } from '@internationalized/date';
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { Profiler, type ReactElement } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setMediaQueries } from '../../../test/setup';
import { TimeField } from '../time-picker/TimeField';
import { TimePicker } from '../time-picker/TimePicker';
import { DateField } from './DateField';
import { DatePicker, DateRangePicker } from './DatePicker';
import { COMPACT_WINDOW } from './use-media-query';

/*
 * A calendar's HTML is drawn on one day (a page built days ago, a server in another time zone) and
 * opened on another.
 */

const PICKERS: [string, ReactElement][] = [
  ['DatePicker', <DatePicker key="0" />],
  ['a paged DateRangePicker', <DateRangePicker key="1" monthLayout="paged" />],
  ['a scrolling DateRangePicker', <DateRangePicker key="2" />],
];
const noon = (month: number, day: number, year = 2026) => new Date(year, month - 1, day, 12);

let container: HTMLElement;
let root: Root | undefined;
const errors: string[] = [];
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  errors.length = 0;
  vi.spyOn(console, 'error').mockImplementation((message) => errors.push(String(message)));
  container = document.body.appendChild(document.createElement('div'));
});
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  container.remove();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function serve(picker: ReactElement, now: Date) {
  vi.setSystemTime(now);
  container.innerHTML = renderToString(picker);
}
async function open(picker: ReactElement, now: Date) {
  vi.setSystemTime(now);
  await act(async () => {
    root = hydrateRoot(container, picker, {
      onRecoverableError: (error) => errors.push(String(error)),
    });
  });
}
const all = (selector: string) => [...container.querySelectorAll<HTMLElement>(selector)];
const names = (days: HTMLElement[]) => days.map((day) => day.getAttribute('aria-label'));
const tabStops = () => names(all('[data-slot="day"][tabindex="0"]'));
const todays = () => names(all('[data-today]'));
const months = () => container.textContent!.match(/[A-Z][a-z]+ 20\d\d/g);

describe.each(PICKERS)('%s, served on another day', (name, picker) => {
  const isScrolling = name === 'a scrolling DateRangePicker';

  it.each([
    ['the same month', noon(12, 26), noon(12, 20), 'Sunday, December 20, 2026', 'December 2026'],
    ['a month on', noon(12, 26), noon(1, 20, 2027), 'Wednesday, January 20, 2027', 'January 2027'],
    ['a month back', noon(12, 1), noon(11, 30), 'Monday, November 30, 2026', 'November 2026'],
    ['the same day', noon(12, 26), noon(12, 26), 'Saturday, December 26, 2026', 'December 2026'],
  ])('shows the person’s own today: %s', async (_, served, opened, day, month) => {
    serve(picker, served);
    // The server can't know it.
    expect(todays()).toEqual([]);
    expect(container.innerHTML).not.toContain('Today');
    expect(tabStops()).toHaveLength(1);
    await open(picker, opened);
    expect(errors).toEqual([]);
    expect(todays()).toEqual([`Today, ${day}`]);
    expect(tabStops()).toEqual([`Today, ${day}`]);
    expect(all('[aria-label^="Today"]')).toHaveLength(1);
    expect(months()).toContain(month);
    // It neither slides in nor takes the focus.
    expect(all('[data-direction]')).toEqual([]);
    expect(document.body).toHaveFocus();
    // Nothing of the served day is left.
    expect(all('[data-served-on]')).toEqual([]);
  });

  it.skipIf(isScrolling).each([
    ['the served month', noon(12, 20)],
    ['another month', noon(1, 20, 2027)],
  ])('slides each month in from the first press on, opened in %s', async (_, opened) => {
    serve(picker, noon(12, 26));
    await open(picker, opened);
    const directions = [];
    for (let press = 0; press < 3; press += 1) {
      fireEvent.click(all('button[aria-label="Next month"]')[0]!);
      directions.push(all('[data-direction]')[0]?.dataset.direction);
    }
    expect(directions).toEqual(['next', 'next', 'next']);
  });

  it('leaves a person on the day they went to before the script ran', async () => {
    serve(picker, noon(12, 26));
    const [stop] = all('[data-slot="day"][tabindex="0"]');
    stop!.focus();
    await open(picker, noon(1, 20, 2027));
    expect(errors).toEqual([]);
    expect(stop).toHaveFocus();
    expect(stop).toHaveAttribute('tabindex', '0');
    expect(stop).toHaveAttribute(
      'aria-label',
      expect.stringMatching(/^Saturday, December 26, 2026/),
    );
    if (!isScrolling) expect(months()).toEqual(['December 2026']);
  });

  it('renders no more often than before when the browser mounts it', () => {
    const onRender = vi.fn();
    vi.setSystemTime(noon(12, 26));
    const { container: mounted } = render(
      <Profiler id="picker" onRender={onRender} children={picker} />,
    );
    expect(mounted.querySelectorAll('[data-today][tabindex="0"]')).toHaveLength(1);
    expect(mounted.querySelector('[data-served-on]')).toBe(null);
    expect(onRender.mock.calls.length).toBe(MOUNT_COMMITS[name]);
  });
});

/** What each committed as it mounted before a served calendar turned to today. */
const MOUNT_COMMITS: Record<string, number> = {
  DatePicker: 2,
  'a paged DateRangePicker': 2,
  'a scrolling DateRangePicker': 2,
};

it.each([
  [
    'DatePicker',
    <DatePicker key="0" defaultValue={new CalendarDate(2026, 12, 10)} />,
    'Thursday, December 10, 2026 selected',
  ],
  [
    'DateRangePicker',
    <DateRangePicker
      key="1"
      monthLayout="paged"
      defaultValue={{ start: new CalendarDate(2026, 12, 10), end: new CalendarDate(2026, 12, 12) }}
    />,
    'Selected Range: Thursday, December 10 to Saturday, December 12, 2026, Thursday, December 10, 2026 selected',
  ],
])('%s stays on the app’s date and marks today beside it', async (_, picker, name) => {
  serve(picker, noon(12, 26));
  expect(todays()).toEqual([]);
  await open(picker, noon(12, 20));
  expect(errors).toEqual([]);
  expect(todays()).toEqual(['Today, Sunday, December 20, 2026']);
  expect(tabStops()).toEqual([name]);
});

it('keeps to the limits: today is after the last day', async () => {
  const picker = <DatePicker max={new CalendarDate(2026, 12, 28)} />;
  serve(picker, noon(12, 26));
  await open(picker, noon(1, 20, 2027));
  expect(errors).toEqual([]);
  expect(months()).toEqual(['December 2026']);
  expect(tabStops()[0]).toMatch(/^Monday, December 28, 2026/);
});

it.each([
  ['a DateField’s docked calendar', false, <DateField key="0" label="Date" defaultOpen />, 'grid'],
  ['a DateField’s full-screen one', true, <DateField key="1" label="Date" defaultOpen />, 'grid'],
  ['a TimeField’s list', false, <TimeField key="2" label="Time" defaultOpen />, 'listbox'],
  ['a TimePicker', false, <TimePicker key="3" />, 'grid'],
])('the served HTML holds nothing of the day: %s', async (_, isCompact, field, role) => {
  setMediaQueries({ [COMPACT_WINDOW]: isCompact });
  serve(field, noon(12, 26));
  expect(container.querySelector(`[role="${role}"]`)).toBe(null);
  await open(field, new Date(2027, 0, 20, 17, 30));
  expect(errors).toEqual([]);
  if (role === 'grid' && _ !== 'a TimePicker') {
    await waitFor(() =>
      expect(document.querySelector('[data-today]')).toHaveAttribute(
        'aria-label',
        'Today, Wednesday, January 20, 2027',
      ),
    );
  }
});

it('opens on today after the text input mode too', async () => {
  const picker = <DatePicker defaultMode="input" />;
  serve(picker, noon(12, 26));
  await open(picker, noon(1, 20, 2027));
  expect(errors).toEqual([]);
  fireEvent.click(all('button[aria-label="Switch to calendar input mode"]')[0]!);
  expect(tabStops()).toEqual(['Today, Wednesday, January 20, 2027']);
});
