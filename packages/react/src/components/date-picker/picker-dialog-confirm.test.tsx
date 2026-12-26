import { CalendarDate, Time } from '@internationalized/date';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../button/Button';
import { DatePicker, DateRangePicker, type DateRange } from './DatePicker';
import { PickerDialog, type PickerDialogProps } from './PickerDialog';
import { PickerDialogConfirmButton } from './PickerDialogConfirmButton';
import { TimePicker } from '../time-picker/TimePicker';

const march = new CalendarDate(2030, 3, 10);
const button = (name: string) => screen.getByRole('button', { name });
const box = (name: string) => screen.getByRole('textbox', { name });
const wait = (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));

describe('onConfirm runs once', () => {
  /** A dialog whose app closes it, unless `keep` says it stays. */
  function open(onConfirm: PickerDialogProps['onConfirm'], keep = () => false) {
    function Page() {
      const [isOpen, setOpen] = useState(true);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Again
          </button>
          <PickerDialog
            aria-label="Date"
            open={isOpen}
            onOpenChange={(next) => (next || !keep()) && setOpen(next)}
            fullScreen="always"
            onConfirm={onConfirm!}
            confirmButton={<Button variant="text">OK</Button>}
          >
            <DatePicker defaultValue={march} defaultMode="input" />
          </PickerDialog>
        </>
      );
    }
    render(<Page />);
  }

  it('on a double press', async () => {
    const onConfirm = vi.fn();
    open(onConfirm);
    fireEvent.click(button('Save'));
    fireEvent.click(button('Save'));
    await wait(50);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('on a press as the dialog closes', async () => {
    const onConfirm = vi.fn();
    open(onConfirm);
    const save = button('Save');
    fireEvent.click(save);
    await wait(5);
    fireEvent.click(save);
    await wait(50);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('on two Enters', async () => {
    const onConfirm = vi.fn();
    open(onConfirm);
    box('Date').focus();
    fireEvent.keyDown(box('Date'), { key: 'Enter' });
    fireEvent.keyDown(box('Date'), { key: 'Enter' });
    await wait(50);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  // An arrow function gives back whatever its one call does.
  it('whatever it returns', async () => {
    const onConfirm = vi.fn(() => 5);
    open(onConfirm);
    fireEvent.click(button('Save'));
    await wait(30);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
  });

  it('for each opening, at once', async () => {
    const onConfirm = vi.fn();
    open(onConfirm);
    for (let opening = 1; opening <= 3; opening += 1) {
      fireEvent.click(button('Save'));
      await wait(5);
      expect(onConfirm).toHaveBeenCalledTimes(opening);
      // Also one opened again while it still closes.
      fireEvent.click(screen.getByText('Again'));
    }
  });

  it('for each time the app keeps the dialog open', async () => {
    const onConfirm = vi.fn();
    open(onConfirm, () => true);
    fireEvent.click(button('Save'));
    fireEvent.click(button('Save'));
    await wait(30);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await wait(500);
    fireEvent.click(button('Save'));
    await wait(30);
    expect(onConfirm).toHaveBeenCalledTimes(2);
  });

  // The first confirm is over by the second press, which only the time between them tells apart.
  it('on a slow double press in a dialog kept open, and again on a later one', async () => {
    const onConfirm = vi.fn();
    open(onConfirm, () => true);
    fireEvent.click(button('Save'));
    await wait(100);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    fireEvent.click(button('Save'));
    await wait(500);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    fireEvent.click(button('Save'));
    await wait(30);
    expect(onConfirm).toHaveBeenCalledTimes(2);
  });

  it('until an async one is done, in a dialog kept open', async () => {
    let finish = () => {};
    const onConfirm = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    open(onConfirm, () => true);
    fireEvent.click(button('Save'));
    await wait(700);
    fireEvent.click(button('Save'));
    await wait(30);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    finish();
    await wait(550);
    fireEvent.click(button('Save'));
    await wait(30);
    expect(onConfirm).toHaveBeenCalledTimes(2);
  });

  it('and again after one that failed', async () => {
    // The app's to handle: the page still hears of it (the test runner would fail on it).
    const listeners = process.listeners('unhandledRejection');
    process.removeAllListeners('unhandledRejection');
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    try {
      const onConfirm = vi.fn(() => Promise.reject(new Error('offline')));
      open(onConfirm, () => true);
      fireEvent.click(button('Save'));
      await wait(550);
      fireEvent.click(button('Save'));
      await wait(30);
      expect(onConfirm).toHaveBeenCalledTimes(2);
      expect(unhandled).toHaveBeenCalledTimes(2);
    } finally {
      process.removeAllListeners('unhandledRejection');
      for (const listener of listeners) process.on('unhandledRejection', listener);
    }
  });

  // OK, then Cancel, in one task: the app takes the whole dialog away.
  it.each([false, true])('not for a dialog gone before it could (strict: %s)', async (strict) => {
    const onConfirm = vi.fn();
    function Page() {
      const [isShown, setShown] = useState(true);
      return (
        <>
          <button type="button" onClick={() => setShown(false)}>
            Leave
          </button>
          {isShown && (
            <PickerDialog
              aria-label="Date"
              open
              fullScreen="always"
              onConfirm={onConfirm}
              confirmButton={<PickerDialogConfirmButton>OK</PickerDialogConfirmButton>}
            >
              <DatePicker defaultValue={march} />
            </PickerDialog>
          )}
        </>
      );
    }
    render(strict ? <StrictMode children={<Page />} /> : <Page />);
    fireEvent.click(button('Save'));
    fireEvent.click(screen.getByText('Leave'));
    await wait(30);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('for one an Activity hid and shows again, not while it is hidden', async () => {
    const onConfirm = vi.fn();
    const page = (mode: 'visible' | 'hidden') => (
      <StrictMode>
        <Activity mode={mode}>
          <PickerDialog
            aria-label="Date"
            open
            fullScreen="always"
            onConfirm={onConfirm}
            confirmButton={<PickerDialogConfirmButton>OK</PickerDialogConfirmButton>}
          >
            <DatePicker defaultValue={march} />
          </PickerDialog>
        </Activity>
      </StrictMode>
    );
    const { rerender } = render(page('visible'));
    fireEvent.click(button('Save'));
    rerender(page('hidden'));
    await wait(30);
    expect(onConfirm).not.toHaveBeenCalled();
    rerender(page('visible'));
    fireEvent.click(button('Save'));
    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1));
  });

  it('not for a dialog closed before it could', async () => {
    const onConfirm = vi.fn();
    open(onConfirm);
    fireEvent.click(button('Save'));
    fireEvent.click(button('Close'));
    await wait(30);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

describe('PickerDialogConfirmButton', () => {
  function open(fullScreen: 'never' | 'always', withConfirm = true) {
    const saved = vi.fn();
    function Page() {
      const [draft, setDraft] = useState<CalendarDate | null>(march);
      return (
        <PickerDialog
          aria-label="Date"
          defaultOpen
          fullScreen={fullScreen}
          {...(withConfirm && { onConfirm: () => saved(draft?.toString()) })}
          confirmButton={<PickerDialogConfirmButton>OK</PickerDialogConfirmButton>}
        >
          <DatePicker value={draft} onChange={setDraft} defaultMode="input" />
        </PickerDialog>
      );
    }
    render(<Page />);
    return saved;
  }

  // A screen reader presses it with a click alone, which takes no focus from the field.
  it('saves the date still being typed, not the one before', async () => {
    const saved = open('never');
    await userEvent.clear(box('Date'));
    await userEvent.type(box('Date'), '03142030');
    fireEvent.click(button('OK'));
    await waitFor(() => expect(saved).toHaveBeenCalledExactlyOnceWith('2030-03-14'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
  });

  // With no `onConfirm`, it takes the place of the full-screen Save too.
  it.each([
    ['never', true],
    ['never', false],
    ['always', false],
  ] as const)('holds a refused one (full screen: %s, onConfirm: %s)', async (full, withConfirm) => {
    const saved = open(full, withConfirm);
    await userEvent.clear(box('Date'));
    await userEvent.type(box('Date'), '13452030');
    fireEvent.click(button('OK'));
    // Longer than the dialog's exit.
    await wait(1000);
    expect(saved).not.toHaveBeenCalled();
    expect(box('Date')).toBeInvalid();
    expect(box('Date')).toHaveFocus();
    await userEvent.clear(box('Date'));
    await userEvent.type(box('Date'), '03142030');
    fireEvent.click(button('OK'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
    expect(saved).toHaveBeenCalledTimes(withConfirm ? 1 : 0);
  });

  it('holds a time picker’s hour of 25, and is a text button of the app’s look', async () => {
    const saved = vi.fn();
    render(
      <PickerDialog
        aria-label="Time"
        defaultOpen
        onConfirm={saved}
        confirmButton={
          <PickerDialogConfirmButton className="font-bold" disabled={false}>
            Set
          </PickerDialogConfirmButton>
        }
      >
        <TimePicker defaultValue={new Time(9, 30)} hourCycle={24} mode="input" />
      </PickerDialog>,
    );
    expect(button('Set')).toHaveAttribute('data-variant', 'text');
    expect(button('Set')).toHaveClass('font-bold');
    fireEvent.change(box('Hour'), { target: { value: '25' } });
    fireEvent.click(button('Set'));
    await wait(30);
    expect(saved).not.toHaveBeenCalled();
    expect(box('Hour')).toHaveFocus();
  });

  // Enter in the field keeps its own meaning there: it saves only with `onConfirm`.
  it('leaves Enter to a dialog with onConfirm', async () => {
    open('never', false);
    await userEvent.type(box('Date'), '{Enter}');
    await wait(1000);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

describe('a range with its start picked and its end open', () => {
  const range = { start: march, end: new CalendarDate(2030, 3, 13) };
  const day = (name: RegExp) => screen.getByRole('button', { name });

  function open(monthLayout: 'scroll' | 'paged', fullScreen: 'never' | 'always') {
    const saved = vi.fn();
    const onChange = vi.fn();
    function Page() {
      const [draft, setDraft] = useState<DateRange | null>(range);
      return (
        <PickerDialog
          aria-label="Dates"
          defaultOpen
          fullScreen={fullScreen}
          onConfirm={() => saved(`${draft?.start}/${draft?.end}`)}
          confirmButton={<PickerDialogConfirmButton>OK</PickerDialogConfirmButton>}
        >
          <DateRangePicker
            monthLayout={monthLayout}
            value={draft}
            onChange={(next) => {
              onChange();
              setDraft(next);
            }}
          />
        </PickerDialog>
      );
    }
    render(<Page />);
    return { saved, onChange };
  }

  // A mouse or a tap ends the range as it leaves the calendar; a screen reader's press is a click
  // alone, which leaves the focus where it was.
  describe.each(['scroll', 'paged'] as const)('monthLayout="%s"', (monthLayout) => {
    it.each([
      ['OK', 'a click alone', 'never'],
      ['OK', 'a mouse', 'never'],
      ['Save', 'a click alone', 'always'],
      ['Save', 'a mouse', 'always'],
    ] as const)('%s pressed with %s saves that day', async (name, how, fullScreen) => {
      const { saved, onChange } = open(monthLayout, fullScreen);
      await userEvent.click(day(/March 20, 2030/));
      expect(screen.getByText('Mar 20 – End date')).toBeInTheDocument();
      if (how === 'a mouse') await userEvent.click(button(name));
      else fireEvent.click(button(name));
      await waitFor(() => expect(saved).toHaveBeenCalledExactlyOnceWith('2030-03-20/2030-03-20'));
      expect(onChange).toHaveBeenCalledTimes(1);
    });

    // As the mode button pressed with a mouse does: the fields show the range the headline has.
    it.each(['a click alone', 'a mouse'])('is that day in the input mode, by %s', async (how) => {
      const { saved, onChange } = open(monthLayout, 'never');
      await userEvent.click(day(/March 20, 2030/));
      const toggle = button('Switch to text input mode');
      if (how === 'a mouse') await userEvent.click(toggle);
      else fireEvent.click(toggle);
      expect(box('Start date')).toHaveValue('03/20/2030');
      expect(box('End date')).toHaveValue('03/20/2030');
      expect(onChange).toHaveBeenCalledTimes(1);
      await userEvent.clear(box('End date'));
      await userEvent.type(box('End date'), '03222030');
      fireEvent.click(button('OK'));
      await waitFor(() => expect(saved).toHaveBeenCalledExactlyOnceWith('2030-03-20/2030-03-22'));
    });
  });
});
