import { Time } from '@internationalized/date';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { I18nProvider } from 'react-aria';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../../test/axe';
import { setMediaQueries } from '../../../test/setup';
import {
  LabelsProvider,
  Time as ExportedTime,
  TimeField,
  parseTime,
  type TimeFieldProps,
} from '../../index';
import { COMPACT_WINDOW } from '../date-picker/use-media-query';

const field = () => screen.getByRole('textbox', { name: /Opens at/ });
const clock = () => screen.getByRole('button', { name: 'Open time picker' });

function Sample(props: Partial<TimeFieldProps>) {
  return (
    <I18nProvider locale="en-GB">
      <TimeField label="Opens at" {...props} />
      <button type="button">After</button>
    </I18nProvider>
  );
}

describe('TimeField', () => {
  it('exports what an app needs for a value', () => {
    expect(parseTime('09:30').hour).toBe(9);
    expect(new ExportedTime(9, 30)).toBeInstanceOf(Time);
  });

  it('commits forgiving text on blur and shows it normalized', async () => {
    const onChange = vi.fn();
    render(<Sample onChange={onChange} />);
    await userEvent.type(field(), '9h30');
    await userEvent.tab();
    expect(onChange.mock.calls[0]![0].toString()).toBe('09:30:00');
    expect(field()).toHaveValue('09:30');
  });

  it('calls a ref of the app’s once, and its cleanup as the field leaves', () => {
    const cleanup = vi.fn();
    const ref = vi.fn((_element: HTMLDivElement | null) => cleanup);
    const { rerender, unmount } = render(<Sample ref={ref} />);
    rerender(<Sample ref={ref} label="Opens at first" />);
    expect(ref).toHaveBeenCalledExactlyOnceWith(expect.any(HTMLDivElement));
    unmount();
    expect(ref).toHaveBeenCalledTimes(1);
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it('commits on Enter', async () => {
    const onChange = vi.fn();
    render(<Sample onChange={onChange} />);
    await userEvent.type(field(), '2130{Enter}');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(field()).toHaveValue('21:30');
  });

  it.each([{ isComposing: true }, { keyCode: 229 }])(
    'does not commit on the Enter of an input method (%o)',
    async (composing) => {
      const onChange = vi.fn();
      render(<Sample onChange={onChange} />);
      await userEvent.type(field(), '2130');
      fireEvent.keyDown(field(), { key: 'Enter', ...composing });
      expect(onChange).not.toHaveBeenCalled();
      expect(field()).toHaveValue('2130');
    },
  );

  // A time the field refuses is not the app's value: the field shows an error for what is typed,
  // so the app is told `null`, as for a cleared field, and a form never sends the earlier time.
  it('shows an inline error for unreadable text and tells the app `null`', async () => {
    const onChange = vi.fn();
    render(<Sample defaultValue={new Time(9)} onChange={onChange} />);
    await userEvent.clear(field());
    await userEvent.type(field(), 'soon');
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith(null);
    // The text and its error stay for the person to correct.
    expect(field()).toHaveValue('soon');
    expect(field()).toBeInvalid();
    expect(screen.getByText('Enter a time such as HH:MM')).toBeInTheDocument();
    await userEvent.clear(field());
    await userEvent.type(field(), '9h45');
    await userEvent.tab();
    expect(onChange.mock.lastCall![0].toString()).toBe('09:45:00');
    expect(field()).toHaveValue('09:45');
    expect(field()).not.toBeInvalid();
  });

  it('tells the app `null` for a typed time outside min and max, keeping the text', async () => {
    const onChange = vi.fn();
    render(<Sample defaultValue={new Time(10)} min={new Time(9)} onChange={onChange} />);
    await userEvent.clear(field());
    await userEvent.type(field(), '8');
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(field()).toHaveValue('08:00');
    expect(screen.getByText('Time out of range')).toBeInTheDocument();
  });

  // An app that keeps its time when told `null` has declined the refusal; its own `null` later
  // (a form's reset) is a reset like any other, and empties the field.
  it('empties the field on a later reset to null when the app kept its time after a refusal', async () => {
    function KeepsItsTime() {
      const [value, setValue] = useState<Time | null>(new Time(9));
      return (
        <>
          <Sample
            value={value}
            onChange={(next) => {
              if (next) setValue(next);
            }}
          />
          <button type="button" onClick={() => setValue(null)}>
            Reset
          </button>
        </>
      );
    }
    render(<KeepsItsTime />);
    await userEvent.clear(field());
    await userEvent.type(field(), 'soon');
    await userEvent.tab();
    expect(field()).toBeInvalid();
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(field()).toHaveValue('');
    expect(field()).not.toBeInvalid();
  });

  it('goes back to its default time when its form is reset, a refused text too', async () => {
    const onChange = vi.fn();
    render(
      <form>
        <Sample name="opens" defaultValue={new Time(9)} max={new Time(20)} onChange={onChange} />
        <button type="reset">Reset</button>
      </form>,
    );
    const reset = () => userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    await userEvent.clear(field());
    await userEvent.type(field(), '10:30');
    await reset();
    expect(field()).toHaveValue('09:00');
    expect(onChange.mock.calls.map(([time]) => String(time))).toEqual(['10:30:00', '09:00:00']);
    await userEvent.clear(field());
    await userEvent.type(field(), '22:00');
    await userEvent.tab();
    expect(field()).toHaveAttribute('aria-invalid', 'true');
    await reset();
    expect(field()).toHaveValue('09:00');
    expect(field()).not.toHaveAttribute('aria-invalid', 'true');
    expect(onChange).toHaveBeenLastCalledWith(new Time(9));
  });

  it('empties a refused text on its form’s reset when it began with no time', async () => {
    render(
      <form>
        <Sample max={new Time(20)} />
        <button type="reset">Reset</button>
      </form>,
    );
    await userEvent.type(field(), '22:00');
    await userEvent.tab();
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(field()).toHaveValue('');
    expect(field()).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('leaves a controlled time alone when its form is reset, and drops a refused text', async () => {
    const onChange = vi.fn();
    function Controlled() {
      const [time, setTime] = useState<Time | null>(new Time(9));
      return (
        <form>
          <Sample
            value={time}
            max={new Time(20)}
            onChange={(next) => {
              onChange(next);
              setTime(next);
            }}
          />
          <button type="reset">Reset</button>
        </form>
      );
    }
    render(<Controlled />);
    const reset = () => userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    await userEvent.clear(field());
    await userEvent.type(field(), '10:30');
    await reset();
    expect(field()).toHaveValue('10:30');
    expect(onChange).toHaveBeenCalledExactlyOnceWith(new Time(10, 30));
    await userEvent.clear(field());
    await userEvent.type(field(), '22:00');
    await userEvent.tab();
    onChange.mockClear();
    await reset();
    expect(field()).toHaveValue('');
    expect(field()).not.toBeInvalid();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('stays as it is when the app stops its form’s reset', async () => {
    const onChange = vi.fn();
    render(
      <form onReset={(event) => event.preventDefault()}>
        <Sample defaultValue={new Time(9)} onChange={onChange} />
        <button type="reset">Reset</button>
      </form>,
    );
    await userEvent.clear(field());
    await userEvent.type(field(), '10:30');
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(field()).toHaveValue('10:30');
    expect(onChange).toHaveBeenCalledExactlyOnceWith(new Time(10, 30));
  });

  // `onChange(null)` says "cleared" or "refused" and is only called when a time was held:
  // `onInvalidChange` says what the field shows, also for a field that held no time.
  it('tells the app the field’s validity as it changes, with no time held', async () => {
    const onChange = vi.fn();
    const onInvalidChange = vi.fn();
    render(
      <StrictMode>
        <Sample
          min={new Time(9)}
          max={new Time(17)}
          onChange={onChange}
          onInvalidChange={onInvalidChange}
        />
      </StrictMode>,
    );
    await userEvent.type(field(), 'soon');
    // Neither the first render nor typing is a commit.
    expect(onInvalidChange).not.toHaveBeenCalled();
    await userEvent.tab();
    expect(onInvalidChange).toHaveBeenCalledExactlyOnceWith(true, 'format');
    expect(onChange).not.toHaveBeenCalled();
    // The same reason again is no news, and the error going while typing leaves the text refused.
    await userEvent.clear(field());
    await userEvent.type(field(), 'later{Enter}');
    expect(onInvalidChange).toHaveBeenCalledTimes(1);
    await userEvent.clear(field());
    await userEvent.type(field(), '18{Enter}');
    expect(onInvalidChange).toHaveBeenCalledTimes(2);
    expect(onInvalidChange).toHaveBeenLastCalledWith(true, 'outOfRange');
    await userEvent.clear(field());
    await userEvent.type(field(), '10');
    expect(onInvalidChange).toHaveBeenCalledTimes(2);
    await userEvent.tab();
    expect(onInvalidChange).toHaveBeenCalledTimes(3);
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
    // Emptied, it is valid and holds nothing.
    await userEvent.clear(field());
    await userEvent.tab();
    expect(onInvalidChange).toHaveBeenCalledTimes(3);
  });

  it('tells the app a refused text was cleared, or its time typed again', async () => {
    const onInvalidChange = vi.fn();
    // Controlled by an app that keeps its time.
    render(<Sample value={new Time(9)} onInvalidChange={onInvalidChange} />);
    const type = async (text: string) => {
      await userEvent.clear(field());
      await userEvent.type(field(), `${text}{Enter}`);
    };
    await type('soon');
    expect(onInvalidChange).toHaveBeenLastCalledWith(true, 'format');
    await type('09:00');
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
    await type('soon');
    await userEvent.clear(field());
    await userEvent.keyboard('{Enter}');
    expect(onInvalidChange.mock.calls).toEqual([
      [true, 'format'],
      [false, null],
      [true, 'format'],
      [false, null],
    ]);
  });

  it('tells the app a new time from outside leaves it valid again', async () => {
    const onChange = vi.fn();
    const onInvalidChange = vi.fn();
    function Controlled() {
      const [time, setTime] = useState<Time | null>(new Time(9));
      return (
        <>
          <Sample
            value={time}
            onChange={(next) => {
              onChange(next);
              setTime(next);
            }}
            onInvalidChange={onInvalidChange}
          />
          <button type="button" onClick={() => setTime(new Time(15, 45))}>
            Later
          </button>
        </>
      );
    }
    render(<Controlled />);
    await userEvent.clear(field());
    await userEvent.type(field(), 'soon');
    await userEvent.tab();
    // The time it held is gone, and the refusal stays.
    expect(onChange).toHaveBeenCalledExactlyOnceWith(null);
    expect(onInvalidChange).toHaveBeenCalledExactlyOnceWith(true, 'format');
    await userEvent.click(screen.getByRole('button', { name: 'Later' }));
    expect(onInvalidChange).toHaveBeenCalledTimes(2);
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
  });

  it.each([
    ['a default time', new Time(9)],
    ['no time', null],
  ])('tells the app its form’s reset leaves it valid again, with %s', async (_name, time) => {
    const onInvalidChange = vi.fn();
    render(
      <form>
        <Sample defaultValue={time} onInvalidChange={onInvalidChange} />
        <button type="reset">Reset</button>
      </form>,
    );
    await userEvent.clear(field());
    await userEvent.type(field(), 'soon');
    await userEvent.tab();
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(onInvalidChange.mock.calls).toEqual([
      [true, 'format'],
      [false, null],
    ]);
  });

  // The dialog's dial knows no `min` or `max`: its time goes through the field's own check.
  it('tells the app of a refused time the picker’s OK gives', async () => {
    const onInvalidChange = vi.fn();
    render(
      <Sample
        defaultValue={new Time(9, 30)}
        min={new Time(9)}
        max={new Time(17)}
        onInvalidChange={onInvalidChange}
      />,
    );
    await userEvent.click(clock());
    const dialog = await screen.findByRole('dialog', { name: 'Select time' });
    const hour = dialog.querySelector('input')!;
    await userEvent.clear(hour);
    await userEvent.type(hour, '20');
    await userEvent.click(within(dialog).getByRole('button', { name: 'OK' }));
    expect(onInvalidChange).toHaveBeenCalledExactlyOnceWith(true, 'outOfRange');
  });

  // An app's own words (a translation) keep the `{hint}` the types document, and get the format.
  it('fills {hint} in the app’s own words for an unreadable time', async () => {
    render(<Sample labels={{ invalidTime: 'Geben Sie eine Zeit wie {hint} ein ({hint})' }} />);
    await userEvent.type(field(), 'soon');
    await userEvent.tab();
    expect(screen.getByText('Geben Sie eine Zeit wie HH:MM ein (HH:MM)')).toBeInTheDocument();
    expect(screen.queryByText(/\{hint\}/)).toBe(null);
  });

  it('refuses a time outside min and max', async () => {
    const onChange = vi.fn();
    render(<Sample min={new Time(9)} max={new Time(17)} onChange={onChange} />);
    await userEvent.type(field(), '18');
    await userEvent.tab();
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('Time out of range')).toBeInTheDocument();
  });

  it('reports null when cleared', async () => {
    const onChange = vi.fn();
    render(<Sample defaultValue={new Time(9)} onChange={onChange} />);
    await userEvent.clear(field());
    await userEvent.tab();
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('follows a controlled value from outside', async () => {
    function Controlled() {
      const [time, setTime] = useState<Time | null>(new Time(9));
      return (
        <>
          <Sample value={time} onChange={setTime} />
          <button type="button" onClick={() => setTime(new Time(15, 45))}>
            Later
          </button>
        </>
      );
    }
    render(<Controlled />);
    await userEvent.click(screen.getByRole('button', { name: 'Later' }));
    expect(field()).toHaveValue('15:45');
  });

  it('uses the hour cycle for the text and the keyboard', () => {
    const { rerender } = render(<Sample defaultValue={new Time(21, 30)} hourCycle={12} />);
    expect((field() as HTMLInputElement).value.replace(/\s/g, ' ').toUpperCase()).toBe('9:30 PM');
    expect(field()).toHaveAttribute('inputmode', 'text');
    rerender(<Sample defaultValue={new Time(21, 30)} hourCycle={24} />);
    expect(field()).toHaveValue('21:30');
    expect(field()).toHaveAttribute('inputmode', 'decimal');
  });

  // A region laid out the other way gives React Aria the locale in another script, which
  // formats as its language's default: `fr-Arab-CA` wrote `fr`'s 15:05 for `fr-CA`'s 15 h 05.
  it.each([
    ['en-GB', 'rtl', '15:05', 'HH:MM', '4:30 pm', '16:30'],
    ['fr-CA', 'rtl', '15 h 05', 'HH:MM', '16:30', '16 h 30'],
    ['ar-EG', 'ltr', '٣:٠٥ م', 'H:MM AM', '٤:٣٠ م', '٤:٣٠ م'],
  ] as const)(
    'keeps a %s page’s clock, digits and format in a %s region',
    async (locale, direction, shown, hint, typed, read) => {
      const onChange = vi.fn();
      render(
        <I18nProvider locale={locale}>
          <div dir={direction} style={{ direction }}>
            <TimeField label="Opens at" defaultValue={new Time(15, 5)} onChange={onChange} />
          </div>
        </I18nProvider>,
      );
      const text = () => (field() as HTMLInputElement).value.replace(/\s/g, ' ');
      expect(text()).toBe(shown);
      expect(field()).toHaveAttribute('placeholder', hint);
      await userEvent.clear(field());
      await userEvent.type(field(), typed);
      await userEvent.tab();
      expect(onChange).toHaveBeenLastCalledWith(new Time(16, 30));
      expect(text()).toBe(read);
    },
  );

  it('opens the picker typed first; OK commits and focus returns to the field', async () => {
    const onChange = vi.fn();
    render(<Sample defaultValue={new Time(9, 30)} onChange={onChange} />);
    await userEvent.click(clock());
    const dialog = await screen.findByRole('dialog', { name: 'Select time' });
    const hour = dialog.querySelector('input')!;
    expect(hour).toHaveValue('09');
    await userEvent.clear(hour);
    await userEvent.type(hour, '11');
    await userEvent.click(screen.getByRole('button', { name: 'OK' }));
    expect(onChange.mock.calls[0]![0].toString()).toBe('11:30:00');
    await waitFor(() => expect(field()).toHaveFocus(), { timeout: 2000 });
  });

  it('discards the picker’s draft on Cancel', async () => {
    const onChange = vi.fn();
    render(<Sample defaultValue={new Time(9, 30)} onChange={onChange} />);
    await userEvent.click(clock());
    const dialog = await screen.findByRole('dialog');
    const hour = dialog.querySelector('input')!;
    await userEvent.clear(hour);
    await userEvent.type(hour, '11');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onChange).not.toHaveBeenCalled();
    expect(field()).toHaveValue('09:30');
  });

  it('turns the clock off when disabled or read only', () => {
    const { rerender } = render(<Sample disabled />);
    expect(clock()).toBeDisabled();
    rerender(<Sample readOnly />);
    expect(clock()).toBeDisabled();
  });

  it('puts its classes and density on the root', () => {
    render(
      <Sample
        data-testid="root"
        className="own-root"
        density={-2}
        classNames={{ button: 'own-button', input: 'own-input' }}
      />,
    );
    const root = screen.getByTestId('root');
    expect(root).toHaveClass('own-root');
    expect(clock()).toHaveClass('own-button');
    expect(field()).toHaveClass('own-input');
  });

  it('renders on the server', () => {
    expect(renderToString(<Sample defaultValue={new Time(9)} />)).toContain('09:00');
  });

  it('has no axe violations, valid or not', async () => {
    const { container } = render(<Sample invalid errorMessage="Pick a time" />);
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe('TimeField, docked', () => {
  const list = () => screen.findByRole('listbox', { name: 'Select time' });
  const optionTexts = (listbox: HTMLElement) =>
    within(listbox)
      .getAllByRole('option')
      .map((option) => option.textContent);

  afterEach(() => {
    vi.useRealTimers();
  });

  it('opens a list of times under the field, every step within min and max', async () => {
    render(<Sample presentation="docked" step={60} min={new Time(9)} max={new Time(12)} />);
    expect(clock()).toHaveAttribute('aria-haspopup', 'listbox');
    expect(clock()).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(clock());
    const listbox = await list();
    expect(optionTexts(listbox)).toEqual(['09:00', '10:00', '11:00', '12:00']);
    // The page behind the open list is hidden from assistive tech, as behind a Select's.
    const button = screen.getByRole('button', { name: 'Open time picker', hidden: true });
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).toHaveAttribute('aria-controls', listbox.id);
    expect(screen.queryByRole('dialog', { name: 'Select time' })).toBe(null);
  });

  it('writes the times on the field’s clock', async () => {
    render(<Sample presentation="docked" step={60} hourCycle={12} max={new Time(2)} />);
    await userEvent.click(clock());
    expect(optionTexts(await list())).toEqual(['12:00 am', '1:00 am', '2:00 am']);
  });

  // A region laid out the other way gives React Aria the locale in another script
  // (`fr-Arab-CA`), which writes `fr`'s 15:00 for `fr-CA`'s 15 h 00.
  it('writes the times in the page’s locale inside a region of the other direction', async () => {
    render(
      <I18nProvider locale="fr-CA">
        <div dir="rtl" style={{ direction: 'rtl' }}>
          <TimeField
            label="Opens at"
            presentation="docked"
            step={60}
            min={new Time(14)}
            max={new Time(16)}
          />
        </div>
      </I18nProvider>,
    );
    await userEvent.click(clock());
    expect(optionTexts(await list()).map((text) => text?.replace(/\s/g, ' '))).toEqual([
      '14 h 00',
      '15 h 00',
      '16 h 00',
    ]);
  });

  it('lists the field’s time selected, also between two steps, and focuses it', async () => {
    render(<Sample presentation="docked" defaultValue={new Time(9, 40)} min={new Time(9)} />);
    await userEvent.click(clock());
    const listbox = await list();
    expect(optionTexts(listbox).slice(0, 4)).toEqual(['09:00', '09:30', '09:40', '10:00']);
    const chosen = within(listbox).getByRole('option', { name: '09:40' });
    expect(chosen).toHaveAttribute('aria-selected', 'true');
    await waitFor(() => expect(chosen).toHaveFocus());
  });

  it('with no time, focuses the one nearest now', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 12, 14, 20) });
    render(<Sample presentation="docked" />);
    await userEvent.click(clock());
    const listbox = await list();
    await waitFor(() =>
      expect(within(listbox).getByRole('option', { name: '14:30' })).toHaveFocus(),
    );
    expect(within(listbox).queryByRole('option', { selected: true })).toBe(null);
  });

  it('commits a pressed time, closes, and returns focus to the field', async () => {
    const onChange = vi.fn();
    render(<Sample presentation="docked" defaultValue={new Time(9, 30)} onChange={onChange} />);
    await userEvent.click(clock());
    await userEvent.click(within(await list()).getByRole('option', { name: '11:00' }));
    expect(onChange.mock.calls[0]![0].toString()).toBe('11:00:00');
    expect(field()).toHaveValue('11:00');
    await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
    await waitFor(() => expect(field()).toHaveFocus(), { timeout: 2000 });
  });

  it('picks with the keyboard, and closes on the time it already has', async () => {
    const onChange = vi.fn();
    render(<Sample presentation="docked" defaultValue={new Time(9, 30)} onChange={onChange} />);
    await userEvent.click(clock());
    const listbox = await list();
    await waitFor(() =>
      expect(within(listbox).getByRole('option', { name: '09:30' })).toHaveFocus(),
    );
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onChange.mock.calls[0]![0].toString()).toBe('10:00:00');
    await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));

    await userEvent.click(clock());
    await waitFor(async () =>
      expect(within(await list()).getByRole('option', { name: '10:00' })).toHaveFocus(),
    );
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('tells the app a time picked after a refused text is valid', async () => {
    const onInvalidChange = vi.fn();
    render(<Sample presentation="docked" onInvalidChange={onInvalidChange} />);
    await userEvent.type(field(), 'soon');
    await userEvent.click(clock());
    expect(onInvalidChange).toHaveBeenCalledExactlyOnceWith(true, 'format');
    await userEvent.click(within(await list()).getByRole('option', { name: '11:00' }));
    expect(onInvalidChange).toHaveBeenCalledTimes(2);
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, null);
  });

  it('changes nothing on Escape', async () => {
    const onChange = vi.fn();
    render(<Sample presentation="docked" defaultValue={new Time(9, 30)} onChange={onChange} />);
    await userEvent.click(clock());
    const listbox = await list();
    await waitFor(() =>
      expect(within(listbox).getByRole('option', { name: '09:30' })).toHaveFocus(),
    );
    await userEvent.keyboard('{ArrowDown}{Escape}');
    await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
    expect(onChange).not.toHaveBeenCalled();
    expect(field()).toHaveValue('09:30');
  });

  it('still takes typed times, and follows them', async () => {
    render(<Sample presentation="docked" />);
    await userEvent.type(field(), '7h45');
    await userEvent.tab();
    expect(field()).toHaveValue('07:45');
    await userEvent.click(clock());
    const chosen = within(await list()).getByRole('option', { name: '07:45' });
    expect(chosen).toHaveAttribute('aria-selected', 'true');
  });

  it('opens the dialog on a compact window', async () => {
    setMediaQueries({ [COMPACT_WINDOW]: true });
    render(<Sample presentation="docked" defaultValue={new Time(9, 30)} />);
    expect(clock()).toHaveAttribute('aria-haspopup', 'dialog');
    await userEvent.click(clock());
    expect(await screen.findByRole('dialog', { name: 'Select time' })).toBeInTheDocument();
    expect(screen.queryByRole('listbox')).toBe(null);
  });

  it('puts its classes on the list and its times', async () => {
    render(
      <Sample presentation="docked" classNames={{ list: 'own-list', option: 'own-option' }} />,
    );
    await userEvent.click(clock());
    const listbox = await list();
    expect(listbox.closest('.own-list')).not.toBe(null);
    expect(within(listbox).getAllByRole('option')[0]).toHaveClass('own-option');
  });

  it('takes its name from the provider’s words', async () => {
    render(
      <LabelsProvider labels={{ TimeField: { title: 'Uhrzeit wählen' } }}>
        <Sample presentation="docked" />
      </LabelsProvider>,
    );
    await userEvent.click(clock());
    expect(await screen.findByRole('listbox', { name: 'Uhrzeit wählen' })).toBeInTheDocument();
  });

  it('has no axe violations open', async () => {
    const { baseElement } = render(<Sample presentation="docked" defaultValue={new Time(9)} />);
    await userEvent.click(clock());
    await list();
    expect(await axeViolations(baseElement)).toEqual([]);
  });
});
