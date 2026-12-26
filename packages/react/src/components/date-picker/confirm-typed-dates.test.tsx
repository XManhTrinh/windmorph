import { CalendarDate } from '@internationalized/date';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setMediaQueries } from '../../../test/setup';
import { Button } from '../button/Button';
import { DateField, type DateFieldProps } from './DateField';
import { DatePicker, DateRangePicker, type DateRange } from './DatePicker';
import { PickerDialog } from './PickerDialog';
import { COMPACT_WINDOW } from './use-media-query';

/*
 * A dialog's own Save, and Enter in a typed field, never save a date the field doesn't show: a
 * refused or cleared text used to save the date there was before it.
 */
const march = new CalendarDate(2030, 3, 10);
const save = () => screen.getByRole('button', { name: 'Save' });
/** Long enough for a confirm (a timeout or two) to have happened. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 30)));

function SingleDialog({
  saved,
  initial = march,
}: {
  saved: (date: CalendarDate | null) => void;
  initial?: CalendarDate | null;
}) {
  const [open, setOpen] = useState(true);
  const [draft, setDraft] = useState(initial);
  return (
    <PickerDialog
      aria-label="Select date"
      open={open}
      onOpenChange={setOpen}
      fullScreen="always"
      onConfirm={() => saved(draft)}
      confirmButton={<Button variant="text">OK</Button>}
    >
      <DatePicker value={draft} onChange={setDraft} defaultMode="input" />
    </PickerDialog>
  );
}

function RangeDialog({ saved }: { saved: (range: DateRange | null) => void }) {
  const [open, setOpen] = useState(true);
  const [draft, setDraft] = useState<DateRange | null>({ start: march, end: march });
  return (
    <PickerDialog
      aria-label="Select dates"
      open={open}
      onOpenChange={setOpen}
      fullScreen="always"
      onConfirm={() => saved(draft)}
      confirmButton={<Button variant="text">OK</Button>}
    >
      <DateRangePicker value={draft} onChange={setDraft} defaultMode="input" />
    </PickerDialog>
  );
}

/** Held: nothing saved, the dialog open, the field with its error and the focus. */
async function expectHeld(field: HTMLElement, saved: ReturnType<typeof vi.fn>) {
  await settle();
  expect(saved).not.toHaveBeenCalled();
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(field).toHaveFocus();
  expect(field).toHaveAttribute('aria-invalid', 'true');
  expect(field).toHaveAccessibleDescription(/Enter a date as MM\/DD\/YYYY/);
}

describe('confirming a typed date', () => {
  it('holds a refused date, and saves the corrected one', async () => {
    const saved = vi.fn();
    render(<SingleDialog saved={saved} />);
    const field = screen.getByRole('textbox', { name: 'Date' });
    await userEvent.clear(field);
    await userEvent.type(field, '13452030');
    await userEvent.click(save());
    await expectHeld(field, saved);
    expect(field).toHaveValue('13/45/2030');
    await userEvent.clear(field);
    await userEvent.type(field, '03142030');
    await userEvent.click(save());
    await waitFor(() =>
      expect(saved).toHaveBeenCalledExactlyOnceWith(new CalendarDate(2030, 3, 14)),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
  });

  it.each(['Save', 'Enter'])('holds a cleared field (%s)', async (key) => {
    const saved = vi.fn();
    render(<SingleDialog saved={saved} />);
    const field = screen.getByRole('textbox', { name: 'Date' });
    await userEvent.clear(field);
    if (key === 'Save') await userEvent.click(save());
    else await userEvent.keyboard('{Enter}');
    await expectHeld(field, saved);
  });

  // A `DateField` gives its date up as it's cleared, so nothing is left to hold the dialog for.
  it('confirms a cleared `DateField` of the app’s own', async () => {
    const saved = vi.fn();
    const onInvalidChange = vi.fn();
    function FieldDialog() {
      const [date, setDate] = useState<CalendarDate | null>(march);
      return (
        <PickerDialog
          aria-label="Select date"
          defaultOpen
          fullScreen="always"
          onConfirm={() => saved(date)}
          confirmButton={<Button variant="text">OK</Button>}
        >
          <DateField
            label="Date"
            value={date}
            onChange={setDate}
            onInvalidChange={onInvalidChange}
          />
        </PickerDialog>
      );
    }
    render(<FieldDialog />);
    await userEvent.clear(screen.getByRole('textbox', { name: 'Date' }));
    // The field keeps its focus, so its text is read by the dialog's check.
    fireEvent.click(save());
    await waitFor(() => expect(saved).toHaveBeenCalledExactlyOnceWith(null));
    expect(onInvalidChange).not.toHaveBeenCalled();
  });

  it('confirms an empty field that held no date', async () => {
    const saved = vi.fn();
    render(<SingleDialog saved={saved} initial={null} />);
    await userEvent.click(save());
    await waitFor(() => expect(saved).toHaveBeenCalledExactlyOnceWith(null));
  });

  it('saves what the calendar shows once the person goes back to it', async () => {
    const saved = vi.fn();
    render(<SingleDialog saved={saved} />);
    const field = screen.getByRole('textbox', { name: 'Date' });
    await userEvent.clear(field);
    await userEvent.type(field, '13452030');
    await userEvent.click(screen.getByRole('button', { name: 'Switch to calendar input mode' }));
    await userEvent.click(save());
    await waitFor(() => expect(saved).toHaveBeenCalledExactlyOnceWith(march));
  });

  // A screen reader presses Save with a click alone, which takes no focus from the field.
  it('reads the text first when the field keeps its focus', async () => {
    const saved = vi.fn();
    render(<SingleDialog saved={saved} />);
    const field = screen.getByRole('textbox', { name: 'Date' });
    await userEvent.clear(field);
    await userEvent.type(field, '03142030');
    fireEvent.click(save());
    await waitFor(() =>
      expect(saved).toHaveBeenCalledExactlyOnceWith(new CalendarDate(2030, 3, 14)),
    );
  });

  // React renders what a timer changed when it gets to it, which may be after the next timer: here
  // the timers run one after another, with no time for React in between.
  it('saves the date just read, not the one rendered before', async () => {
    const saved = vi.fn();
    render(<SingleDialog saved={saved} />);
    const field = screen.getByRole('textbox', { name: 'Date' });
    await userEvent.clear(field);
    await userEvent.type(field, '03142030');
    const testing = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      fireEvent.click(save());
      testing.IS_REACT_ACT_ENVIRONMENT = false;
      vi.runAllTimers();
    } finally {
      testing.IS_REACT_ACT_ENVIRONMENT = true;
      vi.useRealTimers();
    }
    await settle();
    expect(saved).toHaveBeenCalledExactlyOnceWith(new CalendarDate(2030, 3, 14));
  });

  it('holds a range for either of its ends', async () => {
    const saved = vi.fn();
    render(<RangeDialog saved={saved} />);
    const start = screen.getByRole('textbox', { name: 'Start date' });
    const end = screen.getByRole('textbox', { name: 'End date' });
    await userEvent.clear(start);
    await userEvent.type(start, '13452030');
    await userEvent.clear(end);
    await userEvent.type(end, '03202030{Enter}');
    await expectHeld(start, saved);
    await userEvent.clear(start);
    await userEvent.type(start, '03122030');
    await userEvent.clear(end);
    await userEvent.keyboard('{Enter}');
    await expectHeld(end, saved);
    await userEvent.type(end, '03202030{Enter}');
    await waitFor(() =>
      expect(saved).toHaveBeenCalledExactlyOnceWith({
        start: new CalendarDate(2030, 3, 12),
        end: new CalendarDate(2030, 3, 20),
      }),
    );
  });
});

describe('DateField’s picker on a compact window', () => {
  afterEach(() => act(() => setMediaQueries({})));

  async function openTyped(
    onChange: (date: CalendarDate | null) => void,
    onInvalidChange?: DateFieldProps['onInvalidChange'],
  ) {
    setMediaQueries({ [COMPACT_WINDOW]: true });
    render(
      <DateField
        label="Start date"
        defaultValue={march}
        onChange={onChange}
        onInvalidChange={onInvalidChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Choose a date' });
    await userEvent.click(within(dialog).getByRole('button', { name: /Switch to text input/ }));
    return within(dialog).getByRole('textbox', { name: 'Date' });
  }

  it('saves no date when the typed one is cleared, as the field itself does', async () => {
    const onChange = vi.fn();
    const field = await openTyped(onChange);
    await userEvent.clear(field);
    await userEvent.click(save());
    await waitFor(() => expect(onChange).toHaveBeenCalledExactlyOnceWith(null));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
    expect(screen.getByRole('textbox', { name: 'Start date' })).toHaveValue('');
  });

  // As a screen reader presses it: the field is still focused, and its text not read yet.
  it('saves no date when Save is pressed with the cleared field still focused', async () => {
    const onChange = vi.fn();
    const field = await openTyped(onChange);
    await userEvent.clear(field);
    fireEvent.click(save());
    await waitFor(() => expect(onChange).toHaveBeenCalledExactlyOnceWith(null));
  });

  // The field behind still holds its date, so the app is told nothing until a date is saved.
  it('stays open on a refused one, and closing it keeps the field’s date', async () => {
    const onChange = vi.fn();
    const onInvalidChange = vi.fn();
    const field = await openTyped(onChange, onInvalidChange);
    await userEvent.clear(field);
    await userEvent.type(field, '13452030');
    await userEvent.click(save());
    await expectHeld(field, onChange);
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
    expect(onChange).not.toHaveBeenCalled();
    expect(onInvalidChange).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: 'Start date' })).toHaveValue('03/10/2030');
  });
});
