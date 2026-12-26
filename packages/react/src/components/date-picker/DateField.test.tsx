import { CalendarDate } from '@internationalized/date';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useRef, useState } from 'react';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { axeViolations } from '../../../test/axe';
import { setMediaQueries } from '../../../test/setup';
import { COMPACT_WINDOW } from './use-media-query';
import { LocaleProvider } from '../locale/LocaleProvider';
import { DateField } from './DateField';
import { datePickerStyles } from './date-picker-styles';

const march = new CalendarDate(2030, 3, 10);

/** Text an input method composes: each step replaces the box's text until the last is kept. */
function compose(input: HTMLElement, steps: string[], inputType = 'insertCompositionText') {
  fireEvent.compositionStart(input);
  for (const value of steps) {
    fireEvent.input(input, { target: { value }, inputType, isComposing: true });
  }
  fireEvent.compositionEnd(input);
}

describe('DateField (docked date picker)', () => {
  it('takes a density for its field only', async () => {
    render(<DateField label="Start date" density={-2} data-testid="field" />);
    expect(screen.getByTestId('field')).toHaveAttribute('data-density', '-2');
    await userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
    // The calendar keeps its size: nothing in it reads the density.
    expect(screen.getByRole('dialog').closest('[data-overlay-scope]')).not.toHaveAttribute(
      'data-density',
      '-2',
    );
  });

  // M3: "On compact breakpoints … a full-screen modal date picker is recommended"; the 360px
  // docked calendar was cut off on a phone.
  it('opens the modal picker full screen on a compact window', async () => {
    setMediaQueries({ [COMPACT_WINDOW]: true });
    const onChange = vi.fn();
    render(<DateField label="Start date" defaultValue={march} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Choose a date' });
    // The modal picker's header and its full-screen Save, not the docked menus.
    expect(within(dialog).getByText('Select date')).toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: /Choose a month/ })).toBe(null);
    await userEvent.click(within(dialog).getByRole('button', { name: /March 12, 2030/ }));
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(2030, 3, 12));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument(), {
      timeout: 1500,
    });
    expect(screen.getByRole('textbox', { name: 'Start date' })).toHaveValue('03/12/2030');
  });

  it.each([{ isComposing: true }, { keyCode: 229 }])(
    'does not read the text on the Enter of an input method (%o)',
    async (composing) => {
      render(<DateField label="Start date" />);
      const input = screen.getByRole('textbox', { name: 'Start date' });
      await userEvent.type(input, '13452030');
      fireEvent.keyDown(input, { key: 'Enter', ...composing });
      expect(input).not.toBeInvalid();
      await userEvent.keyboard('{Enter}');
      expect(input).toBeInvalid();
    },
  );

  it('styles the compact picker with the calendar classNames', async () => {
    setMediaQueries({ [COMPACT_WINDOW]: true });
    render(
      <DateField
        label="Start date"
        defaultValue={march}
        classNames={{
          calendar: 'cal',
          day: 'day',
          weekday: 'wd',
          menuButton: 'menu',
          item: 'item',
        }}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Choose a date' });
    expect(dialog).toHaveClass('cal');
    expect(within(dialog).getByRole('button', { name: /March 12, 2030/ })).toHaveClass('day');
    expect(dialog.querySelector('.wd')).not.toBe(null);
    const yearButton = within(dialog).getByRole('button', { name: /Switch to selecting a year/ });
    expect(yearButton).toHaveClass('menu');
    await userEvent.click(yearButton);
    expect(within(dialog).getByRole('radio', { name: '2030' })).toHaveClass('item');
  });

  // The modal picker loads with import() on compact windows only (2026-10-16): pointer or
  // focus on the field preloads it, so the first press opens it in the same pass.
  it('loads the compact picker on demand, before the first press', async () => {
    setMediaQueries({ [COMPACT_WINDOW]: true });
    render(<DateField label="Start date" defaultValue={march} />);
    expect(screen.queryByRole('dialog')).toBe(null);
    const open = screen.getByRole('button', { name: 'Open calendar' });
    await userEvent.hover(open);
    await act(() => import('./CompactDateDialog'));
    await userEvent.click(open);
    const dialog = screen.getByRole('dialog', { name: 'Choose a date' });
    expect(within(dialog).getByText('Select date')).toBeInTheDocument();
    await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
  });

  it('is an outlined field with the format as helper text, taking typed dates', async () => {
    const onChange = vi.fn();
    const { container } = render(
      <DateField label="Start date" defaultValue={march} onChange={onChange} data-testid="field" />,
    );
    expect(screen.getByTestId('field')).toHaveAttribute('data-variant', 'outlined');
    const input = screen.getByRole('textbox', { name: 'Start date' });
    expect(input).toHaveValue('03/10/2030');
    expect(input).toHaveAccessibleDescription('MM/DD/YYYY');
    await userEvent.clear(input);
    await userEvent.type(input, '4 2 2030');
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(2030, 4, 2));
    expect(input).toHaveValue('04/02/2030');
    await userEvent.clear(input);
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(await axeViolations(container)).toEqual([]);
  });

  // Each ended as another date, stored with no error: 12/20/2030, 1203-01-03, 2020-12-05 and
  // 2012-01-03, since the digits after an emptied or overfull part moved into it.
  it.each([
    ['the day emptied', 5, '{Backspace}{Backspace}', '12//2030', null],
    [
      'the day typed again',
      5,
      '{Backspace}{Backspace}05',
      '12/05/2030',
      new CalendarDate(2030, 12, 5),
    ],
    [
      'the month typed again',
      2,
      '{Backspace}{Backspace}01',
      '01/31/2030',
      new CalendarDate(2030, 1, 31),
    ],
    ['a day typed before the one there', 3, '05{Delete}{Delete}', '12//2030', null],
    ['a month typed before the one there', 0, '01{Delete}{Delete}', '/31/2030', null],
    ['the year’s end corrected', 10, '{Backspace}1', '12/31/2031', new CalendarDate(2031, 12, 31)],
  ] as const)('corrects a date in place: %s', async (_name, caret, keys, shown, date) => {
    const onChange = vi.fn();
    render(
      <DateField label="Date" defaultValue={new CalendarDate(2030, 12, 31)} onChange={onChange} />,
    );
    const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Date' });
    await userEvent.type(input, keys, {
      initialSelectionStart: caret,
      initialSelectionEnd: caret,
    });
    expect(input).toHaveValue(shown);
    await userEvent.tab();
    expect(onChange).toHaveBeenCalledExactlyOnceWith(date);
    if (date) expect(input).not.toHaveAttribute('aria-invalid', 'true');
    else expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveValue(shown);
  });

  // A date the field refuses is not the app's value: the field shows an error for what is typed,
  // so the app is told `null`, as for a cleared field, and a form never sends the earlier date.
  it.each([
    ['before min', { min: new CalendarDate(2030, 1, 1) }, '12 31 2029', '12/31/2029'],
    ['after max', { max: new CalendarDate(2030, 12, 31) }, '1 1 2031', '1/1/2031'],
    [
      'unavailable',
      { isDateUnavailable: (date: { day: number }) => date.day === 15 },
      '3 15 2030',
      '3/15/2030',
    ],
  ])(
    'tells the app `null` for a typed date it refuses (%s)',
    async (_name, rules, typed, shown) => {
      const onChange = vi.fn();
      render(<DateField label="Date" defaultValue={march} onChange={onChange} {...rules} />);
      const input = screen.getByRole('textbox', { name: 'Date' });
      await userEvent.clear(input);
      await userEvent.type(input, typed);
      await userEvent.tab();
      expect(onChange).toHaveBeenLastCalledWith(null);
      // The error and the typed text (with the separators it was given) stay to be corrected.
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).toHaveValue(shown);
      // A good date after it is the value again.
      await userEvent.clear(input);
      await userEvent.type(input, '3 20 2030');
      await userEvent.tab();
      expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(2030, 3, 20));
      expect(input).toHaveValue('03/20/2030');
      expect(input).not.toHaveAttribute('aria-invalid', 'true');
    },
  );

  // They vanished as they were typed, with no error, since only 0-9 counted as digits.
  it('takes digits typed on an Arabic keyboard, and writes them as the field does', async () => {
    const onChange = vi.fn();
    render(
      <LocaleProvider locale="ar-EG">
        <DateField label="Date" onChange={onChange} />
      </LocaleProvider>,
    );
    const input = screen.getByRole('textbox', { name: 'Date' });
    await userEvent.type(input, '٠٥٠٣٢٠٣٠');
    expect(input).toHaveValue('05/03/2030');
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(2030, 3, 5));
  });

  it('formats the full-width digits of an input method once it’s done', async () => {
    render(<DateField label="Date" />);
    const input = screen.getByRole('textbox', { name: 'Date' });
    await userEvent.click(input);
    compose(input, ['１', '１２']);
    expect(input).toHaveValue('12/');
  });

  // Some phone keyboards compose digits too, and a Backspace is then a shorter composition: the
  // separator it took came back each time, and nothing before it could be deleted.
  it('goes back over a separator in a composition', async () => {
    render(<DateField label="Date" />);
    const input = screen.getByRole('textbox', { name: 'Date' });
    await userEvent.type(input, '12');
    expect(input).toHaveValue('12/');
    compose(input, ['12']);
    expect(input).toHaveValue('1');
    compose(input, ['1', '11']);
    expect(input).toHaveValue('11/');
    compose(input, ['11/3', '11/31']);
    expect(input).toHaveValue('11/31/');
    // One given up changes nothing.
    await userEvent.type(input, '20');
    await userEvent.type(input, '{Backspace}{Backspace}', {
      initialSelectionStart: 5,
      initialSelectionEnd: 5,
    });
    expect(input).toHaveValue('11//20');
    compose(input, ['11/4/20', '11//20']);
    expect(input).toHaveValue('11//20');
    // Several digits kept at once, after what is there.
    await userEvent.clear(input);
    await userEvent.type(input, '11');
    compose(input, ['11/0', '11/052030']);
    expect(input).toHaveValue('11/05/2030');
  });

  it.each([
    ['en-GB', '2012-05-17', '17/05/2012', new CalendarDate(2012, 5, 17)],
    ['nl-NL', '1990-05-17', '17-05-1990', new CalendarDate(1990, 5, 17)],
  ] as const)(
    'reads a pasted or typed year-first date in %s',
    async (locale, text, shown, date) => {
      const onChange = vi.fn();
      render(
        <LocaleProvider locale={locale}>
          <DateField label="Date" onChange={onChange} />
        </LocaleProvider>,
      );
      const input = screen.getByRole('textbox', { name: 'Date' });
      await userEvent.click(input);
      await userEvent.paste(text);
      expect(input).toHaveValue(text);
      await userEvent.tab();
      expect(onChange).toHaveBeenLastCalledWith(date);
      expect(input).toHaveValue(shown);
      await userEvent.clear(input);
      await userEvent.tab();
      await userEvent.type(input, text);
      await userEvent.tab();
      expect(onChange).toHaveBeenLastCalledWith(date);
    },
  );

  it.each([
    ['en-GB', '2010-11-12', '12/11/2010', new CalendarDate(2010, 11, 12)],
    ['en-GB', '20101112', '12/11/2010', new CalendarDate(2010, 11, 12)],
    ['en-US', 'Tue, 03/05/2030', '03/05/2030', new CalendarDate(2030, 3, 5)],
    ['ko-KR', '2030년 3월 5일', '2030. 03. 05.', new CalendarDate(2030, 3, 5)],
  ] as const)(
    'reads a date pasted over one that starts with its digits (%s, %s)',
    async (locale, text, shown, date) => {
      const onChange = vi.fn();
      render(
        <LocaleProvider locale={locale}>
          <DateField
            label="Date"
            defaultValue={new CalendarDate(2005, 12, 20)}
            onChange={onChange}
          />
        </LocaleProvider>,
      );
      const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Date' });
      await userEvent.click(input);
      input.select();
      await userEvent.paste(text);
      await userEvent.tab();
      expect(onChange).toHaveBeenCalledExactlyOnceWith(date);
      expect(input).toHaveValue(shown);
    },
  );

  // It was cut to "27-11-19", and the 19th of November 2027 stored.
  it('refuses a date typed with its year last in a year-first field, whole', async () => {
    const onChange = vi.fn();
    render(
      <LocaleProvider locale="en-CA">
        <DateField label="Date" onChange={onChange} />
      </LocaleProvider>,
    );
    const input = screen.getByRole('textbox', { name: 'Date' });
    await userEvent.type(input, '27/11/1991');
    await userEvent.tab();
    expect(input).toHaveValue('27-11-1991');
    expect(input).toHaveAccessibleDescription(/Enter a date as YYYY-MM-DD/);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('reads eight digits typed year first, unless `yearRange` has the field’s own reading', async () => {
    const onChange = vi.fn();
    const field = (yearRange?: [number, number]) => (
      <LocaleProvider locale="en-GB">
        <DateField label="Date" onChange={onChange} {...(yearRange && { yearRange })} />
      </LocaleProvider>
    );
    const { rerender } = render(field());
    const input = screen.getByRole('textbox', { name: 'Date' });
    await userEvent.type(input, '20101112');
    expect(input).toHaveValue('2010-11-12');
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(2010, 11, 12));
    expect(input).toHaveValue('12/11/2010');
    await userEvent.clear(input);
    rerender(field([1000, 2100]));
    await userEvent.type(input, '20101112');
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(1112, 10, 20));
  });

  // Its letters were dropped and its year cut in two: "5/20/26", the 20th of May.
  it('keeps a pasted date with a month’s name to be corrected, and refuses it', async () => {
    const onChange = vi.fn();
    render(<DateField label="Date" defaultValue={march} onChange={onChange} />);
    const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Date' });
    await userEvent.click(input);
    input.select();
    await userEvent.paste('Mar 5, 2026');
    await userEvent.tab();
    expect(input).toHaveValue('Mar 5, 2026');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(/Enter a date as MM\/DD\/YYYY/);
    // Going back to its end and typing the last digit again is no way round it.
    await userEvent.type(input, '{Backspace}6');
    await userEvent.tab();
    expect(input).toHaveValue('Mar 5, 2026');
    expect(onChange).toHaveBeenCalledExactlyOnceWith(null);
  });

  // The date of a booking being edited can lie before today's `min`: going through the field
  // isn't typing in it, and told the app `null`, so saving the form lost the date.
  it.each([
    ['before min', { min: new CalendarDate(2030, 4, 1) }],
    ['unavailable', { isDateUnavailable: () => true }],
    ['before min, read-only', { min: new CalendarDate(2030, 4, 1), readOnly: true }],
  ])('keeps a date it was given when nothing is typed (%s)', async (_name, rules) => {
    const onChange = vi.fn();
    const onInvalidChange = vi.fn();
    render(
      <DateField
        label="Date"
        defaultValue={march}
        onChange={onChange}
        onInvalidChange={onInvalidChange}
        {...rules}
      />,
    );
    const input = screen.getByRole('textbox', { name: 'Date' });
    await userEvent.click(input);
    await userEvent.keyboard('{Enter}');
    await userEvent.tab();
    expect(onChange).not.toHaveBeenCalled();
    expect(onInvalidChange).not.toHaveBeenCalled();
    expect(input).toHaveValue('03/10/2030');
    expect(input).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('takes back the refusal when the date it was given is typed again', async () => {
    const onInvalidChange = vi.fn();
    // Controlled by an app that keeps its date.
    render(
      <DateField
        label="Date"
        value={march}
        min={new CalendarDate(2030, 1, 1)}
        onInvalidChange={onInvalidChange}
      />,
    );
    const input = screen.getByRole('textbox', { name: 'Date' });
    await userEvent.clear(input);
    await userEvent.type(input, '1 1 2020');
    await userEvent.tab();
    expect(onInvalidChange).toHaveBeenLastCalledWith(true, 'outOfRange');
    await userEvent.clear(input);
    await userEvent.type(input, '03102030');
    await userEvent.tab();
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
    expect(input).not.toHaveAttribute('aria-invalid', 'true');
  });

  // The app never took the refusal's `null`, so the date it's given back is no change to the field.
  it.each([
    ['its calendar', false, 'OK'],
    ['its full-screen picker', true, 'Save'],
  ])('writes the kept date again when %s confirms it', async (_, compact, confirm) => {
    if (compact) setMediaQueries({ [COMPACT_WINDOW]: true });
    onTestFinished(() => act(() => setMediaQueries({})));
    const onInvalidChange = vi.fn();
    function Booking() {
      const [date, setDate] = useState(march);
      return (
        <DateField
          label="Date"
          value={date}
          onChange={(next) => next && setDate(next)}
          onInvalidChange={onInvalidChange}
        />
      );
    }
    render(<Booking />);
    const input = screen.getByRole('textbox', { name: 'Date' });
    await userEvent.clear(input);
    await userEvent.type(input, '13452030{Enter}');
    await userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
    await userEvent.click(await screen.findByRole('button', { name: confirm }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
    expect(input).toHaveValue('03/10/2030');
    expect(input).not.toBeInvalid();
    expect(onInvalidChange.mock.calls).toEqual([
      [true, 'format'],
      [false, null],
    ]);
  });

  it('is empty and valid once its calendar confirms no date', async () => {
    const onChange = vi.fn();
    const onInvalidChange = vi.fn();
    render(<DateField label="Date" onChange={onChange} onInvalidChange={onInvalidChange} />);
    const input = screen.getByRole('textbox', { name: 'Date' });
    await userEvent.type(input, '13452030{Enter}');
    await userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
    await userEvent.click(screen.getByRole('button', { name: 'OK' }));
    expect(input).toHaveValue('');
    expect(input).not.toBeInvalid();
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('is empty and valid once its calendar confirms no date, the refusal having cleared one', async () => {
    const onChange = vi.fn();
    const onInvalidChange = vi.fn();
    render(
      <DateField
        label="Date"
        defaultValue={march}
        onChange={onChange}
        onInvalidChange={onInvalidChange}
      />,
    );
    const input = screen.getByRole('textbox', { name: 'Date' });
    await userEvent.clear(input);
    await userEvent.type(input, '13452030{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(null);
    await userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
    await userEvent.click(screen.getByRole('button', { name: 'OK' }));
    expect(input).toHaveValue('');
    expect(input).not.toBeInvalid();
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
  });

  it('keeps a refused text when its calendar is cancelled', async () => {
    render(<DateField label="Date" />);
    const input = screen.getByRole('textbox', { name: 'Date' });
    await userEvent.type(input, '13452030{Enter}');
    await userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(input).toHaveValue('13/45/2030');
    expect(input).toBeInvalid();
  });

  // `onChange(null)` says "cleared" or "refused" and is only called when a date was held:
  // `onInvalidChange` says what the field shows, also for a field that held no date.
  it('tells the app the field’s validity as it changes, with no date held', async () => {
    const onChange = vi.fn();
    const onInvalidChange = vi.fn();
    render(
      <DateField
        label="Date"
        min={new CalendarDate(2030, 1, 1)}
        onChange={onChange}
        onInvalidChange={onInvalidChange}
      />,
    );
    const input = screen.getByRole('textbox', { name: 'Date' });
    expect(onInvalidChange).not.toHaveBeenCalled();
    await userEvent.type(input, '1 1 2020');
    // Typing alone is not a commit.
    expect(onInvalidChange).not.toHaveBeenCalled();
    await userEvent.tab();
    expect(onInvalidChange).toHaveBeenCalledTimes(1);
    expect(onInvalidChange).toHaveBeenLastCalledWith(true, 'outOfRange');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    // No date was held, so there was no `null` to send.
    expect(onChange).not.toHaveBeenCalled();
    // Refusing other text for the same reason does not repeat the news, and the error going
    // while typing is not the field becoming valid.
    await userEvent.clear(input);
    await userEvent.type(input, '2 2 2020');
    await userEvent.tab();
    expect(onInvalidChange).toHaveBeenCalledTimes(1);
    await userEvent.clear(input);
    await userEvent.type(input, '1 1');
    await userEvent.tab();
    expect(onInvalidChange).toHaveBeenLastCalledWith(true, 'format');
    await userEvent.clear(input);
    await userEvent.type(input, '3 20 2030');
    await userEvent.tab();
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(2030, 3, 20));
    // Emptied, it is valid and holds nothing.
    await userEvent.clear(input);
    await userEvent.tab();
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
  });

  it('names an unavailable date, and says it is valid again once a date is set from outside', async () => {
    const onInvalidChange = vi.fn();
    function Controlled() {
      const [value, setValue] = useState<CalendarDate | null>(march);
      return (
        <>
          <DateField
            label="Date"
            value={value}
            onChange={setValue}
            isDateUnavailable={(date) => date.day === 15}
            onInvalidChange={onInvalidChange}
          />
          <button type="button" onClick={() => setValue(new CalendarDate(2030, 3, 12))}>
            Reset
          </button>
        </>
      );
    }
    render(<Controlled />);
    const input = screen.getByRole('textbox', { name: 'Date' });
    await userEvent.clear(input);
    await userEvent.type(input, '3 15 2030');
    await userEvent.tab();
    expect(onInvalidChange).toHaveBeenLastCalledWith(true, 'unavailable');
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
    expect(input).toHaveValue('03/12/2030');
    expect(onInvalidChange).toHaveBeenCalledTimes(2);
  });

  // An app that keeps its date when told `null` has declined the refusal; its own `null` later
  // (a form's reset) is a reset like any other, and empties the field.
  it('empties the field on a later reset to null when the app kept its date after a refusal', async () => {
    const onInvalidChange = vi.fn();
    function KeepsItsDate() {
      const [value, setValue] = useState<CalendarDate | null>(march);
      return (
        <>
          <DateField
            label="Date"
            value={value}
            onChange={(next) => {
              if (next) setValue(next);
            }}
            min={new CalendarDate(2030, 1, 1)}
            onInvalidChange={onInvalidChange}
          />
          <button type="button" onClick={() => setValue(null)}>
            Reset
          </button>
        </>
      );
    }
    render(<KeepsItsDate />);
    const input = screen.getByRole('textbox', { name: 'Date' });
    await userEvent.clear(input);
    await userEvent.type(input, '1 1 2020');
    await userEvent.tab();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(onInvalidChange).toHaveBeenLastCalledWith(true, 'outOfRange');
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(input).toHaveValue('');
    expect(input).not.toHaveAttribute('aria-invalid', 'true');
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
  });

  describe('in a form that is reset', () => {
    const resetForm = () => userEvent.click(screen.getByRole('button', { name: 'Reset' }));

    it('goes back to its default date, and says so', async () => {
      const onChange = vi.fn();
      render(
        <form>
          <DateField label="Date" name="date" defaultValue={march} onChange={onChange} />
          <button type="reset">Reset</button>
        </form>,
      );
      const input = screen.getByRole('textbox', { name: 'Date' });
      await userEvent.clear(input);
      await userEvent.type(input, '4 15 2031');
      await resetForm();
      expect(input).toHaveValue('03/10/2030');
      expect(onChange.mock.calls.map(([date]) => String(date))).toEqual([
        '2031-04-15',
        '2030-03-10',
      ]);
      // The calendar opens on the same date as the text.
      await userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
      expect(screen.getByRole('button', { name: /March 10, 2030 selected/ })).toBeInTheDocument();
    });

    // A controlled input keeps its value through a reset (React resets a form once its action is
    // done): the field asked the app for its first date, and the next save wrote that one.
    it('leaves a controlled date alone, also after a form action', async () => {
      const onChange = vi.fn();
      const saved: string[] = [];
      function Booking() {
        const [date, setDate] = useState<CalendarDate | null>(march);
        return (
          <form action={() => void saved.push(String(date))}>
            <DateField
              label="Date"
              value={date}
              onChange={(next) => {
                onChange(next);
                setDate(next);
              }}
            />
            <button type="submit">Save</button>
            <button type="reset">Reset</button>
          </form>
        );
      }
      render(<Booking />);
      const input = screen.getByRole('textbox', { name: 'Date' });
      await userEvent.clear(input);
      await userEvent.type(input, '04052031');
      for (const count of [1, 2]) {
        await userEvent.click(screen.getByRole('button', { name: 'Save' }));
        await waitFor(() => expect(saved).toHaveLength(count));
        expect(input).toHaveValue('04/05/2031');
      }
      expect(saved).toEqual(['2031-04-05', '2031-04-05']);
      await resetForm();
      expect(input).toHaveValue('04/05/2031');
      expect(onChange).toHaveBeenCalledExactlyOnceWith(new CalendarDate(2031, 4, 5));
      // A refused text left the app with no date, which is what the reset shows.
      await userEvent.type(input, '9');
      await userEvent.clear(input);
      await userEvent.type(input, '99');
      await userEvent.tab();
      expect(input).toBeInvalid();
      onChange.mockClear();
      await resetForm();
      expect(input).toHaveValue('');
      expect(input).not.toBeInvalid();
      expect(onChange).not.toHaveBeenCalled();
    });

    it('drops a refused text and its error, and is valid again', async () => {
      const onInvalidChange = vi.fn();
      render(
        <form>
          <DateField
            label="Date"
            min={new CalendarDate(2030, 1, 1)}
            onInvalidChange={onInvalidChange}
          />
          <button type="reset">Reset</button>
        </form>,
      );
      const input = screen.getByRole('textbox', { name: 'Date' });
      await userEvent.type(input, '01012020');
      await userEvent.tab();
      expect(onInvalidChange).toHaveBeenLastCalledWith(true, 'outOfRange');
      await resetForm();
      expect(input).toHaveValue('');
      expect(input).not.toHaveAttribute('aria-invalid', 'true');
      expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
    });

    // React calls `onReset` above the form, after a listener on the form itself has run.
    it.each([
      ['onReset', false],
      ['a listener of its own', true],
    ])('stays as it is when the app stops the reset (%s)', async (_, native) => {
      const onChange = vi.fn();
      function Form() {
        const form = useRef<HTMLFormElement>(null);
        useEffect(() => {
          const stop = (event: Event) => event.preventDefault();
          if (native) form.current!.addEventListener('reset', stop);
        }, []);
        return (
          <form ref={form} {...(!native && { onReset: (event) => event.preventDefault() })}>
            <DateField label="Date" defaultValue={march} onChange={onChange} />
            <button type="reset">Reset</button>
          </form>
        );
      }
      render(<Form />);
      const input = screen.getByRole('textbox', { name: 'Date' });
      await userEvent.clear(input);
      await userEvent.type(input, '04152031');
      await resetForm();
      expect(input).toHaveValue('04/15/2031');
      expect(onChange).toHaveBeenCalledExactlyOnceWith(new CalendarDate(2031, 4, 15));
    });

    it('takes what is typed after a reset the app kept to itself', async () => {
      render(
        <form onReset={(event) => event.stopPropagation()}>
          <DateField label="Date" />
          <button type="reset">Reset</button>
        </form>,
      );
      await resetForm();
      const input = screen.getByRole('textbox', { name: 'Date' });
      await userEvent.type(input, '04152031');
      expect(input).toHaveValue('04/15/2031');
    });
  });

  // The types document `invalidDate` as "Enter a date as {hint}"; an app's own words (a
  // translation) get the format in the same place.
  it('fills {hint} in the app’s own words for text that is not a date', async () => {
    render(<DateField label="Date" labels={{ invalidDate: 'Saisissez une date ({hint})' }} />);
    const input = screen.getByRole('textbox', { name: 'Date' });
    await userEvent.type(input, '12/');
    await userEvent.tab();
    expect(screen.getByText('Saisissez une date (MM/DD/YYYY)')).toBeInTheDocument();
    expect(screen.queryByText(/\{hint\}/)).toBe(null);
  });

  it('fills {hint} with the app’s own format hint too', async () => {
    render(
      <DateField
        label="Date"
        labels={{ dateFormatHint: 'TT.MM.JJJJ', invalidDate: 'Format: {hint}' }}
      />,
    );
    await userEvent.type(screen.getByRole('textbox', { name: 'Date' }), '12');
    await userEvent.tab();
    expect(screen.getByText('Format: TT.MM.JJJJ')).toBeInTheDocument();
  });

  it('keeps what is typed when a controlled app takes the refusal as null', async () => {
    const seen: (CalendarDate | null)[] = [];
    function Controlled() {
      const [value, setValue] = useState<CalendarDate | null>(march);
      return (
        <DateField
          label="Date"
          value={value}
          onChange={(next) => {
            seen.push(next);
            setValue(next);
          }}
          min={new CalendarDate(2030, 1, 1)}
        />
      );
    }
    render(<Controlled />);
    const input = screen.getByRole('textbox', { name: 'Date' });
    await userEvent.clear(input);
    await userEvent.type(input, '1 1 2020');
    await userEvent.tab();
    expect(seen.at(-1)).toBe(null);
    expect(input).toHaveValue('1/1/2020');
    expect(screen.getByText('Date out of range')).toBeInTheDocument();
  });

  it('opens a calendar below with outside days, picks a day and confirms with OK', async () => {
    const onChange = vi.fn();
    const { baseElement } = render(
      <DateField label="Date" defaultValue={march} onChange={onChange} />,
    );
    const open = screen.getByRole('button', { name: 'Open calendar' });
    expect(open).toHaveAttribute('aria-haspopup', 'dialog');
    await userEvent.click(open);
    const calendar = screen.getByRole('dialog', { name: 'Choose a date' });
    expect(calendar).toHaveClass(
      'bg-[var(--_md-comp-date-picker-modal-container-color)]',
      'rounded-corner-large',
    );
    // The focused day takes focus; days of the months around are drawn but not chosen.
    await waitFor(() =>
      expect(within(calendar).getByRole('button', { name: /March 10, 2030/ })).toHaveFocus(),
    );
    const outside = within(calendar)
      .getAllByText('28')
      .find((el) => el.hasAttribute('data-outside'))!;
    expect(outside).toHaveClass(
      'data-outside:visible',
      'data-outside:not-data-unavailable:text-on-surface-variant',
    );
    // M3's docked set isn't exposed: the panel takes the modal container colour, the days keep classes.
    expect(calendar).toHaveAttribute('data-tokens', 'md-comp-date-picker-modal');
    expect(within(calendar).getByRole('button', { name: /March 10, 2030/ })).toHaveClass(
      'data-selected:bg-primary',
      'data-today:not-data-selected:border-primary',
    );
    expect(await axeViolations(baseElement)).toEqual([]);
    await userEvent.click(within(calendar).getByRole('button', { name: /March 21, 2030/ }));
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.click(within(calendar).getByRole('button', { name: 'OK' }));
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(2030, 3, 21));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
    expect(screen.getByRole('textbox', { name: 'Date' })).toHaveValue('03/21/2030');
  });

  // The text is read in the locale's order. Kept from the old locale, 03/05/2030 (5 March in
  // en-US) was read as 3 May once the browser's en-GB replaced the server's en-US, on a blur.
  it('writes its text again for a new locale, so a blur keeps the date', async () => {
    const onChange = vi.fn();
    const field = (locale: string) => (
      <LocaleProvider locale={locale}>
        <DateField label="Date" defaultValue={new CalendarDate(2030, 3, 5)} onChange={onChange} />
      </LocaleProvider>
    );
    const { rerender } = render(field('en-US'));
    const input = screen.getByRole('textbox', { name: 'Date' });
    expect(input).toHaveValue('03/05/2030');
    rerender(field('en-GB'));
    expect(input).toHaveValue('05/03/2030');
    await userEvent.click(input);
    await userEvent.tab();
    expect(onChange).not.toHaveBeenCalled();
    expect(input).toHaveValue('05/03/2030');
  });

  // React Aria reads direction only from a locale's script, so a region laid out the other way
  // gives it the locale in another script (`en-Arab-GB`), which formats as plain `en`: the
  // field showed MM/DD/YYYY and read 03/04/2030 as 4 March on an `en-GB` page.
  it('writes and reads dates in the page’s locale inside a region of the other direction', async () => {
    const onChange = vi.fn();
    render(
      <LocaleProvider locale="en-GB">
        <div dir="rtl" style={{ direction: 'rtl' }}>
          <DateField label="Date" onChange={onChange} />
          <DateField label="Shown" defaultValue={new CalendarDate(2030, 4, 3)} />
        </div>
      </LocaleProvider>,
    );
    expect(screen.getByRole('textbox', { name: 'Shown' })).toHaveValue('03/04/2030');
    const input = screen.getByRole('textbox', { name: 'Date' });
    expect(input).toHaveAccessibleDescription('DD/MM/YYYY');
    await userEvent.type(input, '03/04/2030');
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(2030, 4, 3));
    expect(input).toHaveValue('03/04/2030');
  });

  it('closes and saves on Enter', async () => {
    const onChange = vi.fn();
    render(<DateField label="Date" defaultValue={march} onChange={onChange} defaultOpen />);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /March 10, 2030/ })).toHaveFocus(),
    );
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(2030, 3, 17));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
  });

  it('has month and year menus, and previous / next year buttons', async () => {
    render(
      <DateField
        label="Date"
        defaultValue={march}
        defaultOpen
        yearRange={[2025, 2035]}
        max={new CalendarDate(2032, 6, 30)}
      />,
    );
    const calendar = screen.getByRole('dialog');
    await userEvent.click(within(calendar).getByRole('button', { name: 'Next year' }));
    expect(within(calendar).getByRole('button', { name: /^2031, Choose a year/ })).toBeVisible();
    await userEvent.click(within(calendar).getByRole('button', { name: /^March, Choose a month/ }));
    const months = within(calendar).getByRole('radiogroup', { name: 'Month' });
    expect(within(months).getByRole('radio', { name: 'March' })).toBeChecked();
    // M3 menus: the open menu's button keeps a pressed state layer.
    const monthButton = within(calendar).getByRole('button', { name: /Choose a month/ });
    expect(monthButton).toHaveAttribute('data-menu-open', 'true');
    expect(monthButton).toHaveClass('state-layer');
    // The other menu button is disabled while a menu is open.
    expect(within(calendar).getByRole('button', { name: /Choose a year/ })).toBeDisabled();
    await userEvent.click(within(months).getByRole('radio', { name: 'July' }));
    expect(within(calendar).getByRole('grid')).toHaveAccessibleName(/July 2031/);
    expect(within(calendar).getByRole('button', { name: /Choose a month/ })).not.toHaveAttribute(
      'data-menu-open',
    );
    await userEvent.click(within(calendar).getByRole('button', { name: /Choose a year/ }));
    const years = within(calendar).getByRole('radiogroup', { name: 'Year' });
    expect(within(years).getAllByRole('radio')).toHaveLength(11);
    expect(within(years).getByRole('radio', { name: '2034' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await userEvent.click(within(years).getByRole('radio', { name: '2026' }));
    expect(within(calendar).getByRole('grid')).toHaveAccessibleName(/July 2026/);
  });

  // A region laid out the other way gives React Aria the locale in another script
  // (`sr-Arab-RS`), which falls back to Serbian's Cyrillic month names on a Latin-script page.
  it('names its months in the page’s script inside a region of the other direction', async () => {
    render(
      <LocaleProvider locale="sr-Latn-RS">
        <div dir="rtl" style={{ direction: 'rtl' }}>
          <DateField label="Date" defaultValue={march} defaultOpen />
        </div>
      </LocaleProvider>,
    );
    const calendar = screen.getByRole('dialog');
    const month = within(calendar).getByRole('button', { name: /^mart/ });
    await userEvent.click(month);
    const months = within(calendar).getByRole('radiogroup');
    expect(within(months).getAllByRole('radio')).toHaveLength(12);
    expect(calendar.textContent).not.toMatch(/[\u0400-\u04FF]/);
  });

  // Each render ran the list's scroll and focus again: a parent's clock pulled the person back.
  it('leaves an open list where the person is as the app renders again', async () => {
    const field = () => <DateField label="Date" defaultValue={march} defaultOpen />;
    const { rerender } = render(field());
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /March 10, 2030/ })).toHaveFocus(),
    );
    await userEvent.keyboard('{Shift>}Y{/Shift}{ArrowDown}{ArrowDown}');
    const year = screen.getByRole('radio', { name: '2032' });
    expect(year).toHaveFocus();
    const scroll = vi.fn();
    year.parentElement!.querySelectorAll('button').forEach((option) => {
      option.scrollIntoView = scroll;
    });
    rerender(field());
    expect(year).toHaveFocus();
    expect(scroll).not.toHaveBeenCalled();
  });

  it('opens the year list on the nearest year that can be picked when it lacks the date’s', async () => {
    render(
      <DateField
        label="Date"
        defaultValue={march}
        defaultOpen
        yearRange={[2032, 2040]}
        min={new CalendarDate(2030, 1, 1)}
      />,
    );
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /March 10, 2030/ })).toHaveFocus(),
    );
    await userEvent.keyboard('{Shift>}Y{/Shift}');
    expect(screen.getByRole('radio', { name: '2032' })).toHaveFocus();
  });

  it('calls a ref of the app’s once, and its cleanup as the field leaves', () => {
    const cleanup = vi.fn();
    const ref = vi.fn((_element: HTMLDivElement | null) => cleanup);
    const { rerender, unmount } = render(<DateField ref={ref} label="Date" />);
    rerender(<DateField ref={ref} label="Day" />);
    expect(ref).toHaveBeenCalledExactlyOnceWith(expect.any(HTMLDivElement));
    unmount();
    expect(ref).toHaveBeenCalledTimes(1);
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it('moves to the month and year menus with Shift+M and Shift+Y', async () => {
    render(<DateField label="Date" defaultValue={march} defaultOpen />);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /March 10, 2030/ })).toHaveFocus(),
    );
    await userEvent.keyboard('{Shift>}M{/Shift}');
    expect(screen.getByRole('radio', { name: 'March' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(screen.getByRole('grid')).toHaveAccessibleName(/April 2030/);
    screen.getByRole('button', { name: /April 10, 2030/ }).focus();
    await userEvent.keyboard('{Shift>}Y{/Shift}');
    expect(screen.getByRole('radio', { name: '2030' })).toHaveFocus();
  });
});

/**
 * As a browser's autofill does: the value set outside React, then an `input` event with no
 * `inputType` of typing (none in Chrome and Firefox, `insertReplacementText` in Safari).
 */
function autofill(input: HTMLElement, text: string, inputType?: string) {
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  act(() => {
    setValue.call(input, text);
    input.dispatchEvent(
      inputType === undefined
        ? new Event('input', { bubbles: true })
        : new InputEvent('input', { bubbles: true, inputType }),
    );
  });
}

describe('DateField autoComplete', () => {
  it('is "off" by default, and passes another value on to the input', () => {
    const { rerender } = render(<DateField label="Date" />);
    expect(screen.getByRole('textbox', { name: 'Date' })).toHaveAttribute('autocomplete', 'off');
    rerender(<DateField label="Date" autoComplete="bday" />);
    expect(screen.getByRole('textbox', { name: 'Date' })).toHaveAttribute('autocomplete', 'bday');
  });

  it('reads an autofilled YYYY-MM-DD date at once, with onChange called', () => {
    const onChange = vi.fn();
    const onInvalidChange = vi.fn();
    render(
      <DateField
        label="Date of birth"
        autoComplete="bday"
        onChange={onChange}
        onInvalidChange={onInvalidChange}
      />,
    );
    const input = screen.getByRole('textbox', { name: 'Date of birth' });
    // Filled without focus, Enter or a blur.
    autofill(input, '1990-05-17');
    expect(onChange).toHaveBeenCalledExactlyOnceWith(new CalendarDate(1990, 5, 17));
    expect(input).toHaveValue('05/17/1990');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(onInvalidChange).not.toHaveBeenCalled();
    // Safari's event, in the page's locale.
    autofill(input, '1991-06-18', 'insertReplacementText');
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(1991, 6, 18));
  });

  it('reads it in the page’s locale order too', () => {
    const onChange = vi.fn();
    render(
      <LocaleProvider locale="de-DE">
        <DateField label="Geburtsdatum" autoComplete="bday" onChange={onChange} />
      </LocaleProvider>,
    );
    const input = screen.getByRole('textbox', { name: 'Geburtsdatum' });
    autofill(input, '1990-05-17');
    expect(onChange).toHaveBeenCalledExactlyOnceWith(new CalendarDate(1990, 5, 17));
    expect(input).toHaveValue('17.05.1990');
  });

  it('puts an autofilled date through the typed checks: min, max, unavailable, a real date', () => {
    const onChange = vi.fn();
    const onInvalidChange = vi.fn();
    render(
      <DateField
        label="Date of birth"
        autoComplete="bday"
        defaultValue={new CalendarDate(1990, 1, 1)}
        min={new CalendarDate(1900, 1, 1)}
        max={new CalendarDate(2010, 12, 31)}
        isDateUnavailable={(date) => date.year === 1999}
        onChange={onChange}
        onInvalidChange={onInvalidChange}
      />,
    );
    const input = screen.getByRole('textbox', { name: 'Date of birth' });
    autofill(input, '2020-05-17');
    // Refused: the field holds no date, shows why, and keeps the text to correct.
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(onInvalidChange).toHaveBeenLastCalledWith(true, 'outOfRange');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Date out of range')).toBeInTheDocument();
    expect(input).toHaveValue('2020-05-17');
    autofill(input, '1999-05-17');
    expect(onInvalidChange).toHaveBeenLastCalledWith(true, 'unavailable');
    autofill(input, '1990-02-30');
    expect(onInvalidChange).toHaveBeenLastCalledWith(true, 'format');
    expect(screen.getByText('Enter a date as MM/DD/YYYY')).toBeInTheDocument();
    autofill(input, '1990-02-28');
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(1990, 2, 28));
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('still reads typing only on Enter or blur', async () => {
    const onChange = vi.fn();
    render(<DateField label="Date of birth" autoComplete="bday" onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Date of birth' });
    await userEvent.type(input, '1990-05-17');
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.tab();
    expect(onChange).toHaveBeenCalledExactlyOnceWith(new CalendarDate(1990, 5, 17));
  });

  it('commits nothing early with autocomplete off', () => {
    const onChange = vi.fn();
    render(<DateField label="Date" onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Date' });
    autofill(input, '1990-05-17');
    expect(onChange).not.toHaveBeenCalled();
    expect(input).toHaveValue('1990-05-17');
  });

  it('has no axe violations with autocomplete="bday"', async () => {
    const { container } = render(<DateField label="Date of birth" autoComplete="bday" />);
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe('DateField: a neighbouring month’s days', () => {
  const dayButton = (name: RegExp) =>
    within(screen.getByRole('dialog')).getByRole('button', { name });

  it('marks those past max, before min or unavailable, and not the others', async () => {
    const { unmount } = render(
      <DateField
        label="Until"
        defaultValue={new CalendarDate(2021, 12, 10)}
        max={new CalendarDate(2021, 12, 18)}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
    // January 1, 2022 is past max: unavailable, and disabled as every neighbouring day is.
    const after = dayButton(/January 1, 2022/);
    expect(after).toHaveAttribute('data-outside', 'true');
    expect(after).toHaveAttribute('data-unavailable', 'true');
    expect(after).toHaveAttribute('aria-disabled', 'true');
    // A day of the month past max too; one before it is neither.
    expect(dayButton(/December 19, 2021/)).toHaveAttribute('data-unavailable', 'true');
    expect(dayButton(/November 30, 2021/)).not.toHaveAttribute('data-unavailable');
    expect(dayButton(/December 18, 2021/)).not.toHaveAttribute('data-unavailable');
    unmount();

    render(
      <DateField
        label="From"
        defaultValue={new CalendarDate(2022, 1, 10)}
        min={new CalendarDate(2022, 1, 5)}
        isDateUnavailable={(date) => date.day === 3}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
    const before = dayButton(/December 31, 2021/);
    expect(before).toHaveAttribute('data-outside', 'true');
    expect(before).toHaveAttribute('data-unavailable', 'true');
    // A neighbouring day isDateUnavailable turns away, and one it doesn't.
    expect(dayButton(/February 3, 2022/)).toHaveAttribute('data-unavailable', 'true');
    const open = dayButton(/February 5, 2022/);
    expect(open).toHaveAttribute('data-outside', 'true');
    expect(open).not.toHaveAttribute('data-unavailable');
  });

  it('gives the outside colour only to an available day: the disabled look wins', () => {
    const day = datePickerStyles({ docked: true }).day().split(' ');
    expect(day).toContain('data-outside:not-data-unavailable:text-on-surface-variant');
    expect(day).toContain('data-disabled:text-on-surface/38');
    expect(day.filter((name) => /^data-outside:text-/u.test(name))).toEqual([]);
  });
});

describe('DateField dateOrder', () => {
  it('types and writes the date month first on a French page, its calendar still in French', async () => {
    const onChange = vi.fn();
    render(
      <LocaleProvider locale="fr-FR" dateOrder="month-day-year">
        <DateField label="Date de naissance" onChange={onChange} />
      </LocaleProvider>,
    );
    const input = screen.getByRole('textbox', { name: 'Date de naissance' });
    // The hint, as the placeholder and the helper text.
    expect(input).toHaveAttribute('placeholder', 'MM/DD/YYYY');
    expect(
      screen.getByText('MM/DD/YYYY', { selector: '[data-slot="supporting-text"], *' }),
    ).toBeInTheDocument();
    await userEvent.type(input, '3/14/2030');
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(2030, 3, 14));
    expect(input).toHaveValue('03/14/2030');
    // The calendar keeps the locale's words.
    await userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('grid')).toHaveAccessibleName(/mars 2030/i);
    expect(within(dialog).getByRole('button', { name: /14 mars 2030/i })).toBeInTheDocument();
  });

  it('takes a field’s own order over the provider’s, and the nearest provider’s that sets one', () => {
    render(
      <LocaleProvider locale="en-US" dateOrder="year-month-day">
        <DateField label="Outer" defaultValue={new CalendarDate(2030, 3, 14)} />
        <LocaleProvider locale="fr-FR">
          <DateField label="Inner" defaultValue={new CalendarDate(2030, 3, 14)} />
        </LocaleProvider>
        <DateField
          label="Own"
          dateOrder="day-month-year"
          defaultValue={new CalendarDate(2030, 3, 14)}
        />
      </LocaleProvider>,
    );
    expect(screen.getByRole('textbox', { name: 'Outer' })).toHaveValue('2030/03/14');
    // The inner provider sets only the locale: the outer's order, French separators.
    expect(screen.getByRole('textbox', { name: 'Inner' })).toHaveValue('2030/03/14');
    expect(screen.getByRole('textbox', { name: 'Own' })).toHaveValue('14/03/2030');
  });

  it('keeps the locale’s order without one, and rewrites the text when the order changes', () => {
    const { rerender } = render(
      <LocaleProvider locale="fr-FR">
        <DateField label="Date" defaultValue={new CalendarDate(2030, 3, 14)} />
      </LocaleProvider>,
    );
    const input = screen.getByRole('textbox', { name: 'Date' });
    expect(input).toHaveValue('14/03/2030');
    rerender(
      <LocaleProvider locale="fr-FR" dateOrder="month-day-year">
        <DateField label="Date" defaultValue={new CalendarDate(2030, 3, 14)} />
      </LocaleProvider>,
    );
    expect(input).toHaveValue('03/14/2030');
  });

  it('still reads an autofilled YYYY-MM-DD date in another order', () => {
    const onChange = vi.fn();
    render(
      <LocaleProvider locale="fr-FR" dateOrder="month-day-year">
        <DateField label="Date de naissance" autoComplete="bday" onChange={onChange} />
      </LocaleProvider>,
    );
    const input = screen.getByRole('textbox', { name: 'Date de naissance' });
    autofill(input, '1990-05-17');
    expect(onChange).toHaveBeenCalledExactlyOnceWith(new CalendarDate(1990, 5, 17));
    expect(input).toHaveValue('05/17/1990');
  });
});

describe('DateField classNames', () => {
  it("puts the text field's and the calendar's slots on their parts", async () => {
    render(
      <DateField
        label="Date"
        defaultValue={march}
        defaultOpen
        supportingText="Day, month and year"
        classNames={{
          label: 'label-x',
          container: 'container-x',
          supportingText: 'supporting-x',
          trailingIcon: 'trailing-x',
          menuButton: 'menu-x',
          weekday: 'weekday-x',
          day: 'day-x',
          item: 'item-x',
        }}
      />,
    );
    expect(screen.getByText('Date', { selector: 'label' })).toHaveClass('label-x');
    expect(screen.getByText('Day, month and year')).toHaveClass('supporting-x');
    const open = screen.getByRole('button', { name: 'Open calendar', hidden: true });
    expect(open.parentElement).toHaveClass('trailing-x');
    expect(document.querySelector('[data-slot="container"]')).toHaveClass('container-x');
    const calendar = screen.getByRole('dialog');
    expect(within(calendar).getByRole('button', { name: /Choose a year/ })).toHaveClass('menu-x');
    expect(within(calendar).getAllByRole('columnheader')[0]).toHaveClass('weekday-x');
    expect(within(calendar).getByRole('button', { name: /March 10, 2030/ })).toHaveClass('day-x');
    await userEvent.click(within(calendar).getByRole('button', { name: /Choose a month/ }));
    expect(within(calendar).getByRole('radio', { name: 'March' })).toHaveClass('item-x');
  });
});

// A phone's number keypad (`inputMode="decimal"`) may have no "/": the separators come as the
// digits are typed, as Material's own date input adds them (2026-12-19).
describe('DateField formats the date as it is typed', () => {
  it.each([
    ['en-US', '3/5/2026, 10:30:00 AM', '03/05/2026'],
    ['de-DE', '05.03.2026, 14:05', '05.03.2026'],
    ['sv-SE', '2026-03-05T10:30', '2026-03-05'],
  ])('leaves the time of a pasted date out (%s)', async (locale, pasted, shown) => {
    for (const held of [null, march]) {
      const onChange = vi.fn();
      const { unmount } = render(
        <LocaleProvider locale={locale}>
          <DateField label="Start date" defaultValue={held} onChange={onChange} />
        </LocaleProvider>,
      );
      const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Start date' });
      await userEvent.click(input);
      input.select();
      await userEvent.paste(pasted);
      await userEvent.tab();
      expect(input).toHaveValue(shown);
      expect(input).not.toHaveAttribute('aria-invalid', 'true');
      expect(onChange).toHaveBeenCalledExactlyOnceWith(new CalendarDate(2026, 3, 5));
      unmount();
    }
  });

  const britishField = (props: Partial<Parameters<typeof DateField>[0]> = {}) => {
    const onChange = vi.fn();
    render(
      <LocaleProvider locale="en-GB">
        <DateField label="Date of birth" onChange={onChange} {...props} />
      </LocaleProvider>,
    );
    return { onChange, input: screen.getByRole('textbox', { name: 'Date of birth' }) };
  };
  const rest = () => document.querySelector('[data-slot="format-rest"]');

  it('adds the separators after the day and the month from the keyboard', async () => {
    const { onChange, input } = britishField();
    await userEvent.type(input, '27');
    expect(input).toHaveValue('27/');
    await userEvent.type(input, '11');
    expect(input).toHaveValue('27/11/');
    await userEvent.type(input, '19912');
    // Four digits of year, and no more.
    expect(input).toHaveValue('27/11/1991');
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(1991, 11, 27));
  });

  it('takes a tap and a keypad’s dot or comma as a separator', async () => {
    const { onChange, input } = britishField();
    await userEvent.pointer({ keys: '[TouchA]', target: input });
    expect(input).toHaveFocus();
    await userEvent.keyboard('3,4.2030');
    expect(input).toHaveValue('3/4/2030');
    await userEvent.keyboard('{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(2030, 4, 3));
    expect(input).toHaveValue('03/04/2030');
  });

  it('goes back over a separator with Backspace', async () => {
    const { input } = britishField();
    await userEvent.type(input, '27');
    await userEvent.keyboard('{Backspace}');
    expect(input).toHaveValue('2');
    await userEvent.keyboard('7111{Backspace}{Backspace}');
    expect(input).toHaveValue('27/1');
    await userEvent.keyboard('{Backspace}{Backspace}');
    expect(input).toHaveValue('2');
  });

  it('keeps the caret in place when a middle part is corrected', async () => {
    const { onChange, input } = britishField();
    await userEvent.type(input, '27111991');
    expect(input).toHaveValue('27/11/1991');
    // The caret after the month: Backspace, then the right digit.
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}');
    await userEvent.keyboard('{Backspace}');
    expect(input).toHaveValue('27/1/1991');
    expect((input as HTMLInputElement).selectionStart).toBe(4);
    await userEvent.keyboard('2');
    expect(input).toHaveValue('27/12/1991');
    expect((input as HTMLInputElement).selectionStart).toBe(6);
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(1991, 12, 27));
  });

  it('formats a pasted date', async () => {
    const { input } = britishField();
    await userEvent.click(input);
    await userEvent.paste('27111991');
    expect(input).toHaveValue('27/11/1991');
  });

  it('shows the rest of the format after the digits, hidden from screen readers', async () => {
    const { input } = britishField();
    await userEvent.type(input, '27');
    expect(rest()).toHaveTextContent(/^MM\/YYYY$/);
    // Over the input, in the placeholder's colour, out of the accessibility tree.
    expect(rest()!.closest('[data-slot="input-overlay"]')).toHaveAttribute('aria-hidden', 'true');
    expect(rest()!.closest('[data-slot="input-overlay"]')).toHaveClass(
      'pointer-events-none',
      'text-on-surface-variant!',
    );
    expect(input).toHaveAccessibleName('Date of birth');
    expect(input).toHaveAccessibleDescription('DD/MM/YYYY');
    await userEvent.type(input, '1');
    expect(rest()).toHaveTextContent(/^M\/YYYY$/);
    await userEvent.type(input, '11991');
    expect(rest()).toBe(null);
    // Only while the field has focus.
    await userEvent.keyboard('{Backspace}');
    expect(rest()).toHaveTextContent(/^Y$/);
    await userEvent.tab();
    expect(rest()).toBe(null);
    expect(await axeViolations(document.body)).toEqual([]);
  });

  it('shows the rest in the app’s own hint', async () => {
    const { input } = britishField({ labels: { dateFormatHint: 'JJ/MM/AAAA' } });
    await userEvent.type(input, '27');
    expect(rest()).toHaveTextContent(/^MM\/AAAA$/);
  });

  it('uses the locale’s separators and order', async () => {
    render(
      <LocaleProvider locale="de-DE">
        <DateField label="Datum" />
      </LocaleProvider>,
    );
    const input = screen.getByRole('textbox', { name: 'Datum' });
    await userEvent.type(input, '2711');
    expect(input).toHaveValue('27.11.');
    expect(rest()).toHaveTextContent(/^YYYY$/);
  });

  it('writes the date left to right in a right-to-left layout', async () => {
    const onChange = vi.fn();
    render(
      <LocaleProvider locale="ar-EG">
        <DateField label="التاريخ" onChange={onChange} />
      </LocaleProvider>,
    );
    const input = screen.getByRole('textbox', { name: 'التاريخ' });
    // In a right-to-left paragraph "27/" showed as "/27".
    expect(input).toHaveClass('[direction:ltr]', 'rtl:text-right');
    await userEvent.type(input, '2711');
    expect(input).toHaveValue('27/11/');
    expect(rest()!.parentElement).toHaveClass('[direction:ltr]', 'rtl:text-right');
    await userEvent.type(input, '1991');
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(1991, 11, 27));
  });

  // The rest's width was kept free in every layout: in a narrow field the digits lost it for
  // nothing where they start on the left.
  it('keeps room after the digits only where they are aligned to the right', async () => {
    const width = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue(new DOMRect(0, 0, 64, 24));
    const { input } = britishField();
    await userEvent.type(input, '27');
    expect(input.style.paddingRight).toBe('');
    input.style.textAlign = 'right';
    await userEvent.type(input, '1');
    expect(input.style.paddingRight).toBe('64px');
    await userEvent.type(input, '11991');
    expect(input.style.paddingRight).toBe('');
    width.mockRestore();
  });

  it('writes the rest in the type an app gives the input, in its own colour', async () => {
    const { input } = britishField({
      classNames: {
        input: 'font-mono text-title-large text-error bg-surface focus:bg-surface-dim',
      },
    });
    await userEvent.type(input, '27');
    const overlay = rest()!.closest('[data-slot="input-overlay"]')!;
    expect(overlay).toHaveClass('font-mono', 'text-title-large');
    expect(overlay).not.toHaveClass('text-body-large');
    // It lies over the input, so a background would hide the digits: no class of the app's sets
    // one, one of a state's either (`focus:`, `dark:`).
    expect(overlay).toHaveClass('text-on-surface-variant!', 'bg-transparent!', 'bg-none!');
  });

  it('formats the same way with reduced motion, since nothing in it moves', async () => {
    setMediaQueries({ '(prefers-reduced-motion: reduce)': true });
    const { input } = britishField();
    await userEvent.type(input, '27');
    expect(input).toHaveValue('27/');
    const overlay = rest()!.closest('[data-slot="input-overlay"]')!;
    expect(overlay.className).not.toMatch(/transition|animate/);
  });

  it('still reads a YYYY-MM-DD date typed in full', async () => {
    const { onChange, input } = britishField();
    await userEvent.type(input, '1990-05-17');
    expect(input).toHaveValue('1990-05-17');
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(1990, 5, 17));
  });
});
