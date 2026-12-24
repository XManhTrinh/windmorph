import { BuddhistCalendar, CalendarDate, toCalendar } from '@internationalized/date';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../../test/axe';
import { setMediaQueries } from '../../../test/setup';
import { LocaleProvider } from '../locale/LocaleProvider';
import { Button } from '../button/Button';
import { DateField } from './DateField';
import { DatePicker, DateRangePicker } from './DatePicker';
import { PickerDialog } from './PickerDialog';

/*
 * Locales whose own calendar isn't the Gregorian one, by default or by their tag. Every picker
 * runs in the Gregorian calendar, as the typed dates do, in the locale's words and digits: the
 * parts used to disagree (a headline of 2573 over a field of 2030), the range picker drew no
 * month, and Enter on a day of the docked calendar gave a Buddhist date.
 */
const LOCALES = ['th-TH', 'fa-IR', 'ps-AF', 'ar-SA-u-ca-islamic-umalqura', 'he-IL-u-ca-hebrew'];
const march = new CalendarDate(2030, 3, 10);

const latin = (text: string) =>
  text.replace(/[\u{660}-\u{669}\u{6f0}-\u{6f9}]/gu, (digit) =>
    String(digit.codePointAt(0)! & 0xf),
  );

/** Every year written in the page, seen or read aloud. */
function yearsShown() {
  const texts = [...document.querySelectorAll('body *')]
    .filter((element) => element.childElementCount === 0)
    .map((element) => element.textContent);
  for (const element of document.querySelectorAll('[aria-label], [title], [abbr]')) {
    for (const name of ['aria-label', 'title', 'abbr'])
      texts.push(element.getAttribute(name) ?? '');
  }
  for (const input of document.querySelectorAll('input')) texts.push(input.value);
  return texts.flatMap((text) => latin(text).match(/\d{4,}/g) ?? []).map(Number);
}

/** No year of another calendar: 2573, 1408, 1451 and 5790 are 2030's. */
function expectGregorianYears() {
  const years = yearsShown();
  expect(years).toContain(2030);
  expect(years.filter((year) => year < 1900 || year > 2100)).toEqual([]);
}

describe.each(LOCALES)('pickers in %s', (locale) => {
  beforeEach(() => act(() => setMediaQueries({})));

  it('DateField: Enter on a day gives the Gregorian date the field shows', async () => {
    const onChange = vi.fn();
    render(
      <LocaleProvider locale={locale}>
        <DateField label="Date" defaultValue={march} onChange={onChange} />
      </LocaleProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
    expectGregorianYears();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenCalledTimes(1);
    const date = onChange.mock.lastCall![0] as CalendarDate;
    expect(date.calendar.identifier).toBe('gregory');
    expect(date.toString()).toBe('2030-03-17');
    const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Date' });
    expect(latin(input.value)).toContain('2030');
    // Leaving the field reads the text it wrote as the same date.
    await userEvent.click(input);
    await userEvent.tab();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('DateField: the docked calendar pages years and lists the shown one', async () => {
    render(
      <LocaleProvider locale={locale}>
        <DateField label="Date" defaultValue={march} defaultOpen />
      </LocaleProvider>,
    );
    expect(screen.getByRole('button', { name: 'Next year' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Previous year' })).toBeEnabled();
    await userEvent.click(screen.getByRole('button', { name: /Choose a year/ }));
    const list = screen.getByRole('radiogroup', { name: 'Year' });
    const selected = within(list).getByRole('radio', { checked: true });
    expect(latin(selected.textContent)).toBe('2030');
    await userEvent.click(selected.nextElementSibling!);
    expect(latin(screen.getByRole('button', { name: /Choose a year/ }).textContent)).toContain(
      '2031',
    );
  });

  it('DatePicker: headline, days, year list and typed date agree', async () => {
    const onChange = vi.fn();
    const { container } = render(
      <LocaleProvider locale={locale}>
        <DatePicker defaultValue={march} onChange={onChange} />
      </LocaleProvider>,
    );
    expectGregorianYears();
    expect(await axeViolations(container)).toEqual([]);
    const headline = container.querySelector('[data-slot="headline"]')!;
    expect(latin(headline.textContent)).toContain('2030');
    await userEvent.click(screen.getByRole('button', { name: /Switch to selecting a year/ }));
    const list = screen.getByRole('radiogroup', { name: 'Year' });
    const selected = within(list).getByRole('radio', { checked: true });
    expect(latin(selected.textContent)).toBe('2030');
    await userEvent.click(selected.nextElementSibling!);
    await userEvent.click(container.querySelector('[data-slot="day"]:not([data-outside])')!);
    expect(String(onChange.mock.lastCall![0])).toBe('2031-03-01');
    expect(latin(headline.textContent)).toContain('2031');
    await userEvent.click(screen.getByRole('button', { name: 'Switch to text input mode' }));
    expect(latin(screen.getByRole<HTMLInputElement>('textbox').value)).toContain('2031');
  });

  it('DateRangePicker: lists the months of the range', async () => {
    const onChange = vi.fn();
    const { container } = render(
      <LocaleProvider locale={locale}>
        <DateRangePicker
          defaultValue={{ start: march, end: march.add({ days: 5 }) }}
          onChange={onChange}
        />
      </LocaleProvider>,
    );
    expect(screen.getAllByRole('grid').length).toBeGreaterThan(1);
    expect(container.querySelectorAll('[data-range="start"], [data-range="end"]')).toHaveLength(2);
    expectGregorianYears();
    const start = container.querySelector<HTMLElement>('[data-range="start"] [data-slot="day"]')!;
    await userEvent.click(start);
    fireEvent.keyDown(start, { key: 'Escape' });
    expectGregorianYears();
  });

  it('PickerDialog: Enter on a day saves the Gregorian date', async () => {
    const onChange = vi.fn();
    const saved = vi.fn();
    render(
      <LocaleProvider locale={locale}>
        <PickerDialog
          aria-label="Select date"
          defaultOpen
          onConfirm={saved}
          confirmButton={<Button variant="text">OK</Button>}
        >
          <DatePicker defaultValue={march} onChange={onChange} />
        </PickerDialog>
      </LocaleProvider>,
    );
    act(() => document.querySelector<HTMLElement>('[data-slot="day"][data-selected]')!.focus());
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await waitFor(() => expect(saved).toHaveBeenCalled());
    expect(onChange.mock.lastCall![0]).toEqual(new CalendarDate(2030, 3, 17));
  });
});

// An app can hold its dates in a calendar of its own: 2030 is the Buddhist 2573, which the field
// showed, and compared with the years of the calendar.
describe('dates an app gives in another calendar', () => {
  const buddhist = (date: CalendarDate) => toCalendar(date, new BuddhistCalendar());
  const input = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Date' });

  it.each([
    ['en-US', '03/10/2030', '03/10/2031'],
    ['th-TH', '10/03/2030', '10/03/2031'],
  ])('DateField shows and gives Gregorian ones (%s)', async (locale, shown, next) => {
    const onChange = vi.fn();
    render(
      <LocaleProvider locale={locale}>
        <DateField label="Date" defaultValue={buddhist(march)} onChange={onChange} />
      </LocaleProvider>,
    );
    expect(input()).toHaveValue(shown);
    await userEvent.type(input(), '{Backspace}1');
    await userEvent.tab();
    expect(input()).toHaveValue(next);
    expect(onChange).toHaveBeenLastCalledWith(march.add({ years: 1 }));
    await userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
    await userEvent.click(document.querySelector('[data-slot="day"]:not([data-outside])')!);
    await userEvent.click(screen.getByRole('button', { name: 'OK' }));
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(2031, 3, 1));
  });

  it('DateField leaves the years between its min and max enabled', async () => {
    render(
      <DateField
        label="Date"
        value={buddhist(march)}
        min={buddhist(new CalendarDate(2029, 6, 1))}
        max={buddhist(new CalendarDate(2031, 6, 1))}
        defaultOpen
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: /Choose a year/ }));
    const enabled = screen.getAllByRole('radio').filter((year) => !year.ariaDisabled);
    expect(enabled.map((year) => year.textContent)).toEqual(['2029', '2030', '2031']);
  });

  it('DatePicker and DateRangePicker give Gregorian ones, between their min and max', async () => {
    const onChange = vi.fn();
    const limits = {
      min: buddhist(new CalendarDate(2030, 2, 1)),
      max: buddhist(new CalendarDate(2030, 5, 31)),
    };
    const { unmount } = render(
      <DatePicker value={buddhist(march)} onChange={onChange} {...limits} />,
    );
    await userEvent.click(screen.getByRole('button', { name: /March 12, 2030/ }));
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(2030, 3, 12));
    await userEvent.click(screen.getByRole('button', { name: 'Switch to text input mode' }));
    expect(input()).toHaveValue('03/10/2030');
    unmount();
    render(
      <DateRangePicker
        value={{ start: buddhist(march), end: buddhist(march) }}
        onChange={onChange}
        {...limits}
      />,
    );
    expect(screen.getByText('April 2030')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /March 12, 2030/ }));
    await userEvent.click(screen.getByRole('button', { name: /March 14, 2030/ }));
    expect(onChange).toHaveBeenLastCalledWith({
      start: new CalendarDate(2030, 3, 12),
      end: new CalendarDate(2030, 3, 14),
    });
  });
});

// The ISO 8601 calendar is the Gregorian one with its weeks from Monday.
it('keeps the weeks of a locale in the ISO calendar', () => {
  render(
    <LocaleProvider locale="en-US-u-ca-iso8601">
      <DatePicker defaultValue={march} />
    </LocaleProvider>,
  );
  expect(screen.getAllByRole('columnheader')[0]).toHaveAttribute('abbr', 'Monday');
});

it('writes the year lists in the locale’s digits', async () => {
  render(
    <LocaleProvider locale="ar-EG">
      <DateField label="Date" defaultValue={march} defaultOpen />
      <DatePicker defaultValue={march} />
    </LocaleProvider>,
  );
  await userEvent.click(screen.getByRole('button', { name: /Choose a year/ }));
  // The open calendar hides the page behind it from the accessibility tree.
  fireEvent.click(screen.getByRole('button', { name: /Switch to selecting a year/, hidden: true }));
  const years = screen.getAllByRole('radio', { checked: true, hidden: true });
  expect(years).toHaveLength(2);
  for (const selected of years) {
    expect(selected.textContent).not.toMatch(/[0-9]/);
    expect(latin(selected.textContent)).toBe('2030');
  }
});
