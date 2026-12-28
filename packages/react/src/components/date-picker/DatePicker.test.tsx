import { CalendarDate } from '@internationalized/date';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { I18nProvider } from 'react-aria';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../../test/axe';
import { setMediaQueries } from '../../../test/setup';
import { Button } from '../button/Button';
import { LocaleProvider } from '../locale/LocaleProvider';
import { preloadTooltip } from '../tooltip/lazy-tooltip';
import { DatePicker, DateRangePicker, type DateRange } from './DatePicker';
import { PickerDialog } from './PickerDialog';
import { COMPACT_WINDOW } from './use-media-query';

const march = new CalendarDate(2030, 3, 10);

describe('DatePicker', () => {
  it("passes its density to the input mode's fields", () => {
    render(<DatePicker defaultMode="input" density={-3} />);
    const field = screen.getByRole('textbox', { name: 'Date' }).closest('[data-field-state]');
    expect(field).toHaveAttribute('data-density', '-3');
  });

  it('shows the header, month navigation and a six-week grid with weekday headers', async () => {
    const { container } = render(<DatePicker defaultValue={march} data-testid="picker" />);
    expect(screen.getByTestId('picker')).toHaveClass('w-[360px]');
    expect(screen.getByText('Select date')).toHaveClass('text-label-large');
    expect(screen.getByText('Mar 10, 2030')).toHaveClass('text-headline-large');
    const grid = screen.getByRole('grid');
    // The weekday row and six weeks.
    expect(within(grid).getAllByRole('row')).toHaveLength(7);
    const sunday = within(grid).getAllByRole('columnheader')[0]!;
    expect(sunday).toHaveAttribute('abbr', 'Sunday');
    expect(sunday).toHaveAttribute('title', 'Sunday');
    const selected = within(grid).getByRole('button', { name: /March 10, 2030/ });
    expect(selected).toHaveAttribute('data-selected', 'true');
    // A 40px circle whose ::before makes the 48px target.
    expect(selected).toHaveClass(
      'size-[40px]',
      'before:-inset-[4px]',
      'data-selected:bg-[var(--_md-comp-date-picker-modal-date-selected-container-color)]',
    );
    expect(await axeViolations(container)).toEqual([]);
  });

  // In a region laid out the other way React Aria gets the locale in another script
  // (`en-Arab-GB`, written as plain `en`), so the headline said "Sep 4, 2030".
  it('writes its headline in the page’s locale inside a region of the other direction', () => {
    render(
      <I18nProvider locale="en-GB">
        <div dir="rtl" style={{ direction: 'rtl' }}>
          <DatePicker defaultValue={new CalendarDate(2030, 9, 4)} />
        </div>
      </I18nProvider>,
    );
    expect(screen.getByText('4 Sept 2030')).toHaveClass('text-headline-large');
  });

  // The tag React Aria gets there (`ar-Latn-EG`) writes Latin digits, so its day numbers were.
  it('writes its days in the page’s digits inside a region of the other direction', () => {
    render(
      <I18nProvider locale="ar-EG">
        <div dir="ltr" style={{ direction: 'ltr' }}>
          <DatePicker defaultValue={new CalendarDate(2030, 9, 4)} />
        </div>
      </I18nProvider>,
    );
    const days = [...document.querySelectorAll('[data-slot="day"]')].map((day) => day.textContent);
    expect(days).toContain('٤');
    expect(days.join('')).not.toMatch(/[0-9]/);
  });

  // React Aria shows only the day part of the date: a whole formatted day is "4日" in Japanese.
  it('shows only the day’s number, in a locale that writes a day with a word', () => {
    render(
      <I18nProvider locale="ja-JP">
        <DatePicker defaultValue={new CalendarDate(2030, 9, 4)} />
      </I18nProvider>,
    );
    const days = [...document.querySelectorAll('[data-slot="day"]')].map((day) => day.textContent);
    expect(days).toContain('4');
    expect(days.join('')).not.toContain('日');
  });

  // A day's name came from React Aria's tag (`ar-Latn-EG`) with a Latin 4 while it showed ٤, so
  // the name didn't contain the visible label (WCAG 2.5.3).
  it('names each day with the digits it shows inside a region of the other direction', () => {
    render(
      <I18nProvider locale="ar-EG">
        <div dir="ltr" style={{ direction: 'ltr' }}>
          <DatePicker defaultValue={new CalendarDate(2030, 9, 4)} />
        </div>
      </I18nProvider>,
    );
    const days = [
      ...document.querySelectorAll<HTMLElement>('[data-slot="day"]:not([data-outside])'),
    ];
    expect(days.length).toBeGreaterThan(27);
    for (const day of days) expect(day.getAttribute('aria-label')).toContain(day.textContent);
    const fourth = days.find((day) => day.textContent === '٤')!;
    // React Aria's wording around the date stays: the picked day says it's selected.
    expect(fourth.getAttribute('aria-label')).not.toMatch(/[0-9]/);
    expect(fourth).toHaveAttribute('data-selected', 'true');
  });

  it('names its weekdays in the page’s script inside a region of the other direction', () => {
    // Serbian in Latin script; the language in another script falls back to Cyrillic.
    render(
      <I18nProvider locale="sr-Latn-RS">
        <div dir="rtl" style={{ direction: 'rtl' }}>
          <DatePicker defaultValue={new CalendarDate(2030, 9, 4)} />
        </div>
      </I18nProvider>,
    );
    const weekdays = screen.getAllByRole('columnheader').map((header) => header.textContent);
    expect(weekdays.length).toBe(7);
    for (const weekday of weekdays) expect(weekday).toMatch(/^[A-Za-zčćžšđČĆŽŠĐ.]+$/);
    // The month above the days too.
    expect(screen.getByText(/^septembar 2030/)).toBeInTheDocument();
  });

  it('reads the modal date picker tokens for the headline, picked days and today', () => {
    render(<DatePicker defaultValue={march} data-testid="picker" />);
    const picker = screen.getByTestId('picker');
    expect(picker).toHaveAttribute('data-tokens', 'md-comp-date-picker-modal');
    expect(screen.getByText('Mar 10, 2030')).toHaveClass(
      'text-[color:var(--_md-comp-date-picker-modal-header-headline-color)]',
    );
    const day = screen.getByRole('button', { name: /March 10, 2030/ });
    expect(day).toHaveAttribute('data-slot', 'day');
    expect(day).toHaveClass(
      'data-selected:text-[color:var(--_md-comp-date-picker-modal-date-selected-label-text-color)]',
      'data-today:not-data-selected:border-[color:var(--_md-comp-date-picker-modal-date-today-container-outline-color)]',
      'data-today:not-data-selected:text-[color:var(--_md-comp-date-picker-modal-date-today-label-text-color)]',
    );
    expect(day).not.toHaveClass(
      'data-selected:bg-primary',
      'data-today:not-data-selected:text-primary',
    );
  });

  it('selects a day and moves between months, with the shortcut in the tooltip', async () => {
    const onChange = vi.fn();
    render(<DatePicker defaultValue={march} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: /March 20, 2030/ }));
    expect(onChange).toHaveBeenCalledWith(new CalendarDate(2030, 3, 20));
    expect(screen.getByText('Mar 20, 2030')).toBeInTheDocument();
    const next = screen.getByRole('button', { name: 'Next month' });
    await userEvent.hover(next);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Next month (Page Down)');
    await userEvent.click(next);
    expect(screen.getByRole('button', { name: /^April 2030/ })).toBeInTheDocument();
  });

  it('pages months with a horizontal swipe and slides the new month in', () => {
    render(<DatePicker defaultValue={march} />);
    const grid = screen.getByRole('grid');
    const swipe = grid.parentElement!.parentElement!;
    fireEvent.pointerDown(grid, {
      pointerType: 'touch',
      pointerId: 1,
      isPrimary: true,
      clientX: 250,
      clientY: 200,
    });
    fireEvent.pointerUp(grid, { pointerType: 'touch', pointerId: 1, clientX: 120, clientY: 210 });
    expect(screen.getByRole('button', { name: /^April 2030/ })).toBeInTheDocument();
    expect(swipe.firstElementChild).toHaveAttribute('data-direction', 'next');
    // A mostly vertical move scrolls the page instead.
    fireEvent.pointerDown(swipe, {
      pointerType: 'touch',
      pointerId: 2,
      isPrimary: true,
      clientX: 200,
      clientY: 100,
    });
    fireEvent.pointerUp(swipe, { pointerType: 'touch', pointerId: 2, clientX: 260, clientY: 300 });
    expect(screen.getByRole('button', { name: /^April 2030/ })).toBeInTheDocument();
    fireEvent.pointerDown(swipe, {
      pointerType: 'touch',
      pointerId: 3,
      isPrimary: true,
      clientX: 100,
      clientY: 200,
    });
    fireEvent.pointerUp(swipe, { pointerType: 'touch', pointerId: 3, clientX: 220, clientY: 200 });
    expect(screen.getByRole('button', { name: /^March 2030/ })).toBeInTheDocument();
    expect(swipe.firstElementChild).toHaveAttribute('data-direction', 'previous');
  });

  it('pages months with a swipe that starts on a day, the weekday row or the month row', () => {
    const onChange = vi.fn();
    render(<DatePicker defaultValue={march} onChange={onChange} />);
    const swipe = (from: Element, id: number, dx: number) => {
      fireEvent.pointerDown(from, {
        pointerType: 'touch',
        pointerId: id,
        isPrimary: true,
        clientX: 250,
        clientY: 200,
      });
      fireEvent.pointerUp(from, {
        pointerType: 'touch',
        pointerId: id,
        clientX: 250 + dx,
        clientY: 205,
      });
    };
    // A day's press handling stops its pointer events; the swipe still sees them.
    swipe(screen.getByRole('button', { name: /March 18, 2030/ }), 1, -140);
    expect(screen.getByRole('button', { name: /^April 2030/ })).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    swipe(screen.getAllByRole('columnheader')[2]!, 2, -140);
    expect(screen.getByRole('button', { name: /^May 2030/ })).toBeInTheDocument();
    swipe(screen.getByRole('button', { name: /^May 2030/ }), 3, 140);
    expect(screen.getByRole('button', { name: /^April 2030/ })).toBeInTheDocument();
    // A tap on a day still picks it.
    fireEvent.click(screen.getByRole('button', { name: /April 9, 2030/ }));
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(2030, 4, 9));
  });

  // Two fingers moving apart paged the month, and `touch-action` kept the page from zooming.
  it('leaves two fingers to zoom the page', () => {
    render(<DatePicker defaultValue={march} data-testid="picker" />);
    const grid = screen.getByRole('grid');
    const finger = (pointerId: number, clientX: number) => ({
      pointerType: 'touch',
      pointerId,
      isPrimary: pointerId === 1,
      clientX,
      clientY: 200,
    });
    fireEvent.pointerDown(grid, finger(1, 150));
    fireEvent.pointerDown(grid, finger(2, 170));
    fireEvent.pointerUp(grid, finger(2, 300));
    fireEvent.pointerUp(grid, finger(1, 20));
    expect(screen.getByRole('button', { name: /^March 2030/ })).toBeInTheDocument();
    const paging = screen.getByTestId('picker').querySelectorAll('.touch-pan-y');
    expect(paging).toHaveLength(2);
    for (const element of paging) expect(element).toHaveClass('touch-pinch-zoom');
  });

  // The month button is wider than a swipe, so one can start and end on it: React Aria clicks
  // it for a press that lifts where it began, the browser's own click or not. Nothing of the swipe's touch is left either: the button's tooltip counted on as if the finger
  // still held it, opened by itself and ended the next tap.
  describe('a swipe along the month button', () => {
    const touch = (clientX: number) => ({
      pointerType: 'touch',
      pointerId: 1,
      isPrimary: true,
      button: 0,
      clientX,
      clientY: 20,
    });
    const swipeAlong = () => {
      const button = screen.getByRole('button', { name: /^March 2030/ });
      button.getBoundingClientRect = () => new DOMRect(0, 0, 200, 40);
      fireEvent.pointerDown(button, touch(150));
      fireEvent.pointerUp(button, touch(80));
      expect(screen.getByRole('button', { name: /^April 2030/ })).toBe(button);
      return button;
    };
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());
    const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

    it('pages without opening the year list or the tooltip', async () => {
      // Else it would open too late for this test to see.
      await preloadTooltip();
      render(<DatePicker defaultValue={march} />);
      swipeAlong();
      wait(2000);
      expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    // A pen's lift is a click for some browsers, wherever it went on the button.
    it.each(['touch', 'pen'])('ends the press for a browser that clicks after a %s too', (type) => {
      render(<DatePicker defaultValue={march} />);
      const button = screen.getByRole('button', { name: /^March 2030/ });
      button.getBoundingClientRect = () => new DOMRect(0, 0, 200, 40);
      fireEvent.pointerDown(button, { ...touch(150), pointerType: type });
      fireEvent.pointerUp(button, { ...touch(80), pointerType: type });
      fireEvent.click(button, { ...touch(80), pointerType: type, detail: 1 });
      wait(1000);
      expect(screen.getByRole('button', { name: /^April 2030/ })).toBe(button);
      expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
    });

    it.each([0, 40, 300, 450, 2000])('leaves a tap %i ms later to open and close it', (ms) => {
      render(<DatePicker defaultValue={march} />);
      const button = swipeAlong();
      wait(ms);
      const tap = () => {
        fireEvent.pointerDown(button, touch(150));
        wait(60);
        fireEvent.pointerUp(button, touch(150));
        wait(100);
      };
      tap();
      expect(screen.getByRole('radiogroup')).toBeInTheDocument();
      tap();
      wait(1000);
      expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
    });
  });

  // Right to left is checked in the browser (apps/docs/e2e/pickers.spec.ts): the direction comes
  // from the laid-out page, which jsdom doesn't lay out.
  it('still pages from the keyboard with Page Up and Page Down', async () => {
    render(<DatePicker defaultValue={march} />);
    const day = screen.getByRole('button', { name: /March 14, 2030/ });
    act(() => day.focus());
    await userEvent.keyboard('{PageDown}');
    expect(screen.getByRole('button', { name: /^April 2030/ })).toBeInTheDocument();
    await userEvent.keyboard('{PageUp}{PageUp}');
    expect(screen.getByRole('button', { name: /^February 2030/ })).toBeInTheDocument();
  });

  it('leaves the year list to scroll: a swipe over it pages nothing', async () => {
    render(<DatePicker defaultValue={march} />);
    await userEvent.click(screen.getByRole('button', { name: /^March 2030/ }));
    const list = await screen.findByRole('radiogroup');
    fireEvent.pointerDown(list, {
      pointerType: 'touch',
      pointerId: 1,
      isPrimary: true,
      clientX: 250,
      clientY: 200,
    });
    fireEvent.pointerUp(list, { pointerType: 'touch', pointerId: 1, clientX: 100, clientY: 205 });
    expect(screen.getByRole('button', { name: /^March 2030/ })).toBeInTheDocument();
  });

  it('shows every year of the range, disabling those outside min and max', async () => {
    render(
      <DatePicker
        defaultValue={march}
        yearRange={[2020, 2040]}
        min={new CalendarDate(2025, 1, 1)}
        max={new CalendarDate(2035, 12, 31)}
        data-testid="picker"
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: /Switch to selecting a year/ }));
    expect(screen.getByTestId('picker')).toHaveAttribute('data-years', 'true');
    const years = screen.getByRole('radiogroup', { name: 'Year' });
    expect(within(years).getAllByRole('radio')).toHaveLength(21);
    expect(within(years).getByRole('radio', { name: '2030' })).toBeChecked();
    // With a modifier the arrows are the browser's.
    const chosen = within(years).getByRole('radio', { name: '2030' });
    expect(fireEvent.keyDown(chosen, { key: 'ArrowRight', altKey: true })).toBe(true);
    expect(within(years).getByRole('radio', { name: '2031' })).not.toHaveFocus();
    const early = within(years).getByRole('radio', { name: '2021' });
    expect(early).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(early);
    expect(years).toBeInTheDocument();
    await userEvent.click(within(years).getByRole('radio', { name: '2032' }));
    expect(screen.getByRole('button', { name: /^March 2032/ })).toBeInTheDocument();
    expect(screen.getByRole('grid')).toBeInTheDocument();
  });

  // Compose shrinks the year list and fades it out over the grid rather than removing it at once.
  it('keeps the closing year list over the grid until its exit ends', async () => {
    render(<DatePicker defaultValue={march} yearRange={[2020, 2040]} />);
    await userEvent.click(screen.getByRole('button', { name: /Switch to selecting a year/ }));
    const years = screen.getByRole('radiogroup', { name: 'Year' });
    await userEvent.click(within(years).getByRole('radio', { name: '2032' }));
    // The grid is back at once, under the leaving list, which takes no focus or presses.
    expect(screen.getByRole('grid')).toBeInTheDocument();
    expect(years).toBeInTheDocument();
    expect(years).toHaveAttribute('data-exiting', 'true');
    expect(years).toHaveAttribute('inert');
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
    fireEvent.transitionEnd(years, { propertyName: 'opacity' });
    expect(years).not.toBeInTheDocument();
  });

  it('opens the year list with Shift+Y and moves to the month menu with Shift+M', async () => {
    render(<DatePicker defaultValue={march} yearRange={[2020, 2040]} />);
    screen.getByRole('button', { name: /March 10, 2030/ }).focus();
    await userEvent.keyboard('{Shift>}M{/Shift}');
    expect(screen.getByRole('button', { name: /^March 2030/ })).toHaveFocus();
    screen.getByRole('button', { name: /March 10, 2030/ }).focus();
    await userEvent.keyboard('{Shift>}Y{/Shift}');
    const year = screen.getByRole('radio', { name: '2030' });
    expect(year).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    // Back on the grid, on the same day of the chosen year.
    expect(screen.getByRole('button', { name: /March 10, 2031/ })).toHaveFocus();
  });

  // Each render ran the list's scroll and focus again: a parent's clock pulled the person back.
  it('leaves the open year list where the person is as the app renders again', async () => {
    const picker = () => <DatePicker defaultValue={march} yearRange={[2020, 2040]} />;
    const { rerender } = render(picker());
    screen.getByRole('button', { name: /March 10, 2030/ }).focus();
    await userEvent.keyboard('{Shift>}Y{/Shift}{ArrowDown}{ArrowDown}');
    const year = screen.getByRole('radio', { name: '2036' });
    expect(year).toHaveFocus();
    const scroll = vi.fn();
    year.parentElement!.querySelectorAll('button').forEach((option) => {
      option.scrollIntoView = scroll;
    });
    rerender(picker());
    expect(year).toHaveFocus();
    expect(scroll).not.toHaveBeenCalled();
  });

  it('opens the year list on the nearest year that can be picked when it lacks the date’s', async () => {
    render(
      <DatePicker
        defaultValue={march}
        yearRange={[2020, 2028]}
        max={new CalendarDate(2030, 12, 31)}
      />,
    );
    screen.getByRole('button', { name: /March 10, 2030/ }).focus();
    await userEvent.keyboard('{Shift>}Y{/Shift}');
    const year = screen.getByRole('radio', { name: '2028' });
    expect(year).toHaveFocus();
    expect(year).not.toBeChecked();
    expect(screen.getAllByRole('radio').filter((option) => option.tabIndex === 0)).toEqual([year]);
  });

  it('calls a ref of the app’s once, and its cleanup as the picker leaves', () => {
    const cleanup = vi.fn();
    const ref = vi.fn((_element: HTMLDivElement | null) => cleanup);
    const { rerender, unmount } = render(<DatePicker ref={ref} defaultValue={march} />);
    rerender(<DatePicker ref={ref} defaultValue={march} header={false} />);
    expect(ref).toHaveBeenCalledExactlyOnceWith(expect.any(HTMLDivElement));
    unmount();
    expect(ref).toHaveBeenCalledTimes(1);
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it('takes a typed date in an outlined field, adding the separators as it is typed', async () => {
    const onChange = vi.fn();
    const { container } = render(<DatePicker defaultValue={march} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Switch to text input mode' }));
    const field = screen.getByRole('textbox', { name: 'Date' });
    expect(field).toHaveValue('03/10/2030');
    expect(field).toHaveAttribute('placeholder', 'MM/DD/YYYY');
    expect(field).toHaveAccessibleDescription('MM/DD/YYYY');
    expect(container.querySelector('[data-variant="outlined"]')).toBeInTheDocument();
    await userEvent.clear(field);
    await userEvent.type(field, '3-14-2030');
    // A typed separator ends the part and becomes the locale's; the leading zero waits for Enter.
    expect(field).toHaveValue('3/14/2030');
    await userEvent.keyboard('{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(2030, 3, 14));
    expect(field).toHaveValue('03/14/2030');
    await userEvent.clear(field);
    await userEvent.type(field, '2.30.2030');
    await userEvent.tab();
    expect(field).toHaveAccessibleDescription(/Enter a date as MM\/DD\/YYYY/);
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(await axeViolations(container)).toEqual([]);
  });

  // M3: the modal date input reads "Enter date"; switching modes animates the new view in.
  it('titles the input mode "Enter date" and animates only a mode switch', async () => {
    const { container, rerender } = render(<DatePicker defaultValue={march} />);
    const view = () => container.querySelector('[data-mode] > div:last-child > div:first-child')!;
    expect(view()).not.toHaveAttribute('data-enter');
    await userEvent.click(screen.getByRole('button', { name: 'Switch to text input mode' }));
    expect(screen.getByText('Enter date')).toHaveClass('text-label-large');
    expect(view()).toHaveAttribute('data-enter', 'input');
    await userEvent.click(screen.getByRole('button', { name: 'Switch to calendar input mode' }));
    expect(screen.getByText('Select date')).toBeInTheDocument();
    expect(view()).toHaveAttribute('data-enter', 'calendar');
    rerender(<DateRangePicker defaultMode="input" labels={{ inputTitle: 'Type the dates' }} />);
    expect(screen.getByText('Type the dates')).toBeInTheDocument();
  });

  it('fades and slides the outgoing view away, as a still copy no one can reach', async () => {
    const computed = window.getComputedStyle;
    // jsdom resolves no motion tokens: give the copy's transitions their durations.
    const spy = vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) =>
      element instanceof HTMLElement && element.style.transition
        ? ({
            ...computed(element, pseudo),
            transitionDuration: '0.2s, 0.15s',
          } as CSSStyleDeclaration)
        : computed(element, pseudo),
    );
    const { container } = render(<DatePicker defaultValue={march} />);
    await userEvent.click(screen.getByRole('button', { name: 'Switch to text input mode' }));
    const slot = container.querySelector('[data-mode] > div:last-child > div:last-child')!;
    expect(slot).toHaveAttribute('aria-hidden', 'true');
    expect(slot).toHaveAttribute('inert');
    const copy = slot.firstElementChild as HTMLElement;
    expect(copy.querySelector('[role="grid"]')).not.toBeNull();
    expect(copy.querySelector('[id]')).toBeNull();
    expect(copy.style.opacity).toBe('0');
    expect(copy.style.translate).toBe('0px -48px');
    // Only the new view is reachable.
    expect(screen.queryByRole('grid')).toBeNull();
    await waitFor(() => expect(slot).toBeEmptyDOMElement());
    spy.mockRestore();
  });

  it('says when a typed date is out of range', async () => {
    render(<DatePicker defaultMode="input" max={new CalendarDate(2030, 12, 31)} />);
    const field = screen.getByRole('textbox', { name: 'Date' });
    await userEvent.type(field, '1 2 2031{Enter}');
    expect(screen.getByText('Date out of range')).toBeInTheDocument();
  });
});

describe('DateRangePicker', () => {
  const day = (n: number) =>
    screen.getAllByText(String(n)).find((el) => !el.hasAttribute('data-outside'))!;

  it('selects a range on a vertically scrolling list of months', async () => {
    function Demo() {
      const [range, setRange] = useState<DateRange | null>(null);
      return (
        <DateRangePicker
          value={range}
          onChange={setRange}
          min={new CalendarDate(2030, 3, 1)}
          max={new CalendarDate(2030, 5, 31)}
        />
      );
    }
    const { container } = render(<Demo />);
    expect(screen.getByText('Select dates')).toBeInTheDocument();
    // No month buttons: each month has its subhead and grid.
    expect(screen.queryByRole('button', { name: 'Next month' })).toBe(null);
    const subhead = screen.getAllByText('March 2030').find((el) => el.ariaHidden === 'true');
    expect(subhead).toHaveClass('text-title-small');
    expect(screen.getAllByRole('grid').length).toBeGreaterThanOrEqual(2);
    const march3 = screen.getByRole('button', { name: /March 3, 2030/ });
    await userEvent.click(march3);
    await userEvent.click(screen.getByRole('button', { name: /March 6, 2030/ }));
    expect(screen.getByText('Mar 3 – Mar 6')).toHaveClass('text-title-large');
    expect(march3.closest('td')).toHaveAttribute('data-range', 'start');
    const march4 = screen.getByRole('button', { name: /March 4, 2030/ });
    expect(march4.closest('td')).toHaveAttribute('data-range', 'middle');
    expect(march4).toHaveAttribute('data-in-range', 'true');
    // The band is the range token, drawn as a gradient on each cell.
    expect(march4.closest('td')).toHaveAttribute('data-slot', 'cell');
    expect(march4.closest('td')).toHaveClass(
      'data-[range=middle]:bg-[image:var(--_md-comp-date-picker-modal-range-middle)]',
    );
    expect(await axeViolations(container)).toEqual([]);
  });

  // A region laid out the other way gives React Aria the locale in another script
  // (`sr-Arab-RS`), which falls back to Serbian's Cyrillic month and weekday names.
  it('writes its headline and months in the page’s script inside a region of the other direction', () => {
    const { container } = render(
      <I18nProvider locale="sr-Latn-RS">
        <div dir="rtl" style={{ direction: 'rtl' }}>
          <DateRangePicker
            defaultValue={{
              start: new CalendarDate(2030, 9, 4),
              end: new CalendarDate(2030, 9, 6),
            }}
            min={new CalendarDate(2030, 9, 1)}
            max={new CalendarDate(2030, 10, 31)}
          />
        </div>
      </I18nProvider>,
    );
    // The headline (month and day) and the scrolling list's subheads and weekdays.
    expect(screen.getByText(/^4\. sep/)).toBeInTheDocument();
    expect(screen.getAllByText(/^septembar 2030/).length).toBeGreaterThan(0);
    // React Aria's own announcements, outside the picker, follow its locale.
    expect(container.textContent).not.toMatch(/[\u0400-\u04FF]/);
  });

  // A range's first and last days are named "<the range>, <the day>", the range naming both days,
  // so the day's own date is the last one in the name, written as the page writes it.
  it('names a range’s ends with their own date in the page’s locale inside a region of the other direction', () => {
    render(
      <I18nProvider locale="en-GB">
        <div dir="rtl" style={{ direction: 'rtl' }}>
          <DateRangePicker
            monthLayout="paged"
            defaultValue={{
              start: new CalendarDate(2030, 9, 4),
              end: new CalendarDate(2030, 9, 6),
            }}
          />
        </div>
      </I18nProvider>,
    );
    const named = new Intl.DateTimeFormat('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    for (const [day, date] of [
      ['4', new Date(2030, 8, 4)],
      ['6', new Date(2030, 8, 6)],
    ] as const) {
      const cell = [...document.querySelectorAll('[data-slot="day"]:not([data-outside])')].find(
        (element) => element.textContent === day,
      )!;
      // The range's words stay React Aria's; the day's own date, last, is the page's.
      expect(cell.getAttribute('aria-label')).toMatch(
        new RegExp(`, ${named.format(date)} selected$`),
      );
    }
  });

  // Compose: while a new range is picked, the headline shows its start and an open end.
  it('heads a range in progress with its start and an open end', async () => {
    render(
      <DateRangePicker
        monthLayout="paged"
        defaultValue={{ start: new CalendarDate(2030, 3, 10), end: new CalendarDate(2030, 3, 13) }}
      />,
    );
    expect(screen.getByText('Mar 10 – Mar 13')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /March 20, 2030/ }));
    expect(screen.getByText('Mar 20 – End date')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /March 24, 2030/ }));
    expect(screen.getByText('Mar 20 – Mar 24')).toBeInTheDocument();
  });

  // Every scroll event rendered all the months in view again.
  it('renders the scrolling months again only as others come into view', () => {
    const isDateUnavailable = vi.fn(() => false);
    render(
      <DateRangePicker
        defaultValue={{ start: march, end: march }}
        isDateUnavailable={isDateUnavailable}
        data-testid="picker"
      />,
    );
    const grids = () => screen.getAllByRole('grid').length;
    const list = screen.getAllByRole('grid')[0]!.parentElement!.parentElement!;
    const before = grids();
    isDateUnavailable.mockClear();
    list.scrollTop += 1;
    fireEvent.scroll(list);
    expect(isDateUnavailable).not.toHaveBeenCalled();
    expect(grids()).toBe(before);
    list.scrollTop += 336 * 6;
    fireEvent.scroll(list);
    expect(isDateUnavailable).toHaveBeenCalled();
    expect(screen.getByText('September 2030')).toBeInTheDocument();
  });

  // Every month between the focused day's and the ones in view was drawn: 57 after four years.
  it('draws the focused month on its own beside the months in view', () => {
    render(<DateRangePicker defaultValue={{ start: march, end: march }} />);
    const picked = screen.getByRole('button', { name: /March 10, 2030/ });
    const list = screen.getAllByRole('grid')[0]!.parentElement!.parentElement!;
    const height = () =>
      [...list.children].reduce((sum, child) => {
        const { height, marginTop } = (child as HTMLElement).style;
        return (
          sum +
          (parseFloat(height) || (child.querySelector('table') ? 336 : 0)) +
          parseFloat(marginTop || '0')
        );
      }, 0);
    const [months, whole] = [screen.getAllByRole('grid').length, height()];
    act(() => picked.focus());
    for (const years of [4, -8, 4]) {
      list.scrollTop += 336 * 12 * years;
      fireEvent.scroll(list);
      expect(screen.getAllByRole('grid').length).toBeLessThanOrEqual(months + 1);
      // The same day, still in its place in a list of the same height.
      expect(picked).toHaveFocus();
      expect(picked).toBe(screen.getByRole('button', { name: /March 10, 2030/ }));
      expect(height()).toBe(whole);
    }
    // Left by the pointer and scrolled away, the calendar still has its Tab stop.
    act(() => picked.blur());
    list.scrollTop += 336 * 48;
    fireEvent.scroll(list);
    expect(list.querySelectorAll('[data-slot="day"][tabindex="0"]')).toHaveLength(1);
  });

  // The calendar stops a range at the first unavailable day after its start; typing its ends
  // went past it.
  it('refuses a typed end past an unavailable day, and starts a new range at a typed start', async () => {
    const onChange = vi.fn();
    render(
      <DateRangePicker
        defaultMode="input"
        defaultValue={{ start: new CalendarDate(2030, 3, 10), end: new CalendarDate(2030, 3, 13) }}
        isDateUnavailable={(date) => date.day === 15}
        onChange={onChange}
      />,
    );
    const start = screen.getByRole('textbox', { name: 'Start date' });
    const end = screen.getByRole('textbox', { name: 'End date' });
    await userEvent.clear(end);
    await userEvent.type(end, '03202030{Enter}');
    expect(end).toHaveAccessibleDescription(/Date not available/);
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.clear(end);
    await userEvent.type(end, '03142030{Enter}');
    expect(onChange).toHaveBeenLastCalledWith({
      start: new CalendarDate(2030, 3, 10),
      end: new CalendarDate(2030, 3, 14),
    });
    // An earlier start whose way to the end is broken is a new range, as in the calendar.
    await userEvent.clear(start);
    await userEvent.type(start, '02102030{Enter}');
    expect(onChange).toHaveBeenLastCalledWith({
      start: new CalendarDate(2030, 2, 10),
      end: new CalendarDate(2030, 2, 10),
    });
    expect(end).toHaveValue('02/10/2030');
  });

  // The calendar's last day is its own next day, so the walk to it never ended.
  it('takes 12/31/9999 as a typed end, and a start typed before it', async () => {
    const onChange = vi.fn();
    let asked = 0;
    const isDateUnavailable = () => {
      asked += 1;
      if (asked > 5000) throw new Error('still walking');
      return false;
    };
    render(
      <DateRangePicker
        monthLayout="paged"
        defaultMode="input"
        defaultValue={{ start: new CalendarDate(9999, 12, 1), end: new CalendarDate(9999, 12, 5) }}
        isDateUnavailable={isDateUnavailable}
        onChange={onChange}
      />,
    );
    const last = new CalendarDate(9999, 12, 31);
    const end = screen.getByRole('textbox', { name: 'End date' });
    await userEvent.clear(end);
    await userEvent.type(end, '12319999{Enter}');
    expect(onChange).toHaveBeenLastCalledWith({ start: new CalendarDate(9999, 12, 1), end: last });
    const start = screen.getByRole('textbox', { name: 'Start date' });
    await userEvent.clear(start);
    await userEvent.type(start, '12109999{Enter}');
    expect(onChange).toHaveBeenLastCalledWith({ start: new CalendarDate(9999, 12, 10), end: last });
  });

  // Each day the pointer passed asked about every day of the 200 years again.
  it('asks about the days a range can take once, as its start is picked', async () => {
    const isDateUnavailable = vi.fn(() => false);
    render(
      <DateRangePicker
        defaultValue={{ start: march, end: march }}
        isDateUnavailable={isDateUnavailable}
      />,
    );
    await userEvent.click(day(12));
    isDateUnavailable.mockClear();
    await userEvent.hover(day(14));
    await userEvent.keyboard('{ArrowRight}');
    expect(day(15)).toHaveFocus();
    expect(isDateUnavailable.mock.calls.length).toBeLessThan(5000);
  });

  // Between two taps the range is open, and React Aria ends it wherever a touch lifts: a swipe to
  // the next month ended it there, on a day nobody picked.
  describe('a swipe over a paged range', () => {
    const at = (clientX: number) => ({
      pointerType: 'touch',
      pointerId: 1,
      isPrimary: true,
      button: 0,
      clientX,
      clientY: 200,
    });
    const march = (n: number) =>
      within(screen.getByRole('grid'))
        .getAllByRole('button')
        .find((day) => new RegExp(`March ${n}, 2030`).test(day.ariaLabel ?? ''))!;
    const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
    const swipe = (from: Element, to: Element, rest = 0) => {
      fireEvent.pointerDown(from, at(250));
      wait(rest);
      fireEvent.pointerLeave(from, at(200));
      fireEvent.pointerEnter(to, at(150));
      fireEvent.pointerUp(to, at(110));
      wait(1000);
    };
    const show = () => {
      const onChange = vi.fn();
      render(
        <DateRangePicker
          monthLayout="paged"
          defaultValue={{
            start: new CalendarDate(2030, 3, 24),
            end: new CalendarDate(2030, 3, 26),
          }}
          onChange={onChange}
        />,
      );
      return onChange;
    };
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());

    it.each([
      ['the days', () => [march(20), march(18)] as const, 0],
      ['the days, after a rest', () => [march(20), march(18)] as const, 300],
      [
        'the weekday row',
        () =>
          [
            screen.getAllByRole('columnheader')[5]!,
            screen.getAllByRole('columnheader')[3]!,
          ] as const,
        0,
      ],
    ])('pages over %s and leaves the range open for its end', (_, ends, rest) => {
      const onChange = show();
      fireEvent.click(march(5));
      expect(screen.getByText('Mar 5 – End date')).toBeInTheDocument();
      swipe(...ends(), rest);
      expect(screen.getByRole('button', { name: /^April 2030/ })).toBeInTheDocument();
      expect(screen.getByText('Mar 5 – End date')).toBeInTheDocument();
      expect(onChange).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole('button', { name: /April 9, 2030/ }));
      expect(onChange.mock.calls).toEqual([
        [{ start: new CalendarDate(2030, 3, 5), end: new CalendarDate(2030, 4, 9) }],
      ]);
    });

    it('drags a new range from a day held first, and pages nothing', () => {
      const onChange = show();
      swipe(march(20), march(18), 300);
      expect(screen.getByRole('button', { name: /^March 2030/ })).toBeInTheDocument();
      expect(onChange.mock.calls).toEqual([
        [{ start: new CalendarDate(2030, 3, 18), end: new CalendarDate(2030, 3, 20) }],
      ]);
    });
  });

  it('pages month by month with monthLayout="paged"', async () => {
    render(
      <DateRangePicker
        monthLayout="paged"
        defaultValue={{ start: new CalendarDate(2030, 3, 3), end: new CalendarDate(2030, 3, 6) }}
      />,
    );
    expect(day(4).closest('td')).toHaveAttribute('data-range', 'middle');
    await userEvent.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('button', { name: /^April 2030/ })).toBeInTheDocument();
  });
});

describe('PickerDialog', () => {
  it('holds a picker with confirm and dismiss buttons', async () => {
    const onOpenChange = vi.fn();
    const { baseElement } = render(
      <PickerDialog
        aria-label="Select date"
        defaultOpen
        onOpenChange={onOpenChange}
        dismissButton={<Button variant="text">Cancel</Button>}
        confirmButton={<Button variant="text">OK</Button>}
      >
        <DatePicker defaultValue={march} />
      </PickerDialog>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Select date' });
    // The modal date picker's container tokens paint the panel.
    expect(dialog).toHaveAttribute('data-tokens', 'md-comp-date-picker-modal');
    expect(dialog).toHaveAttribute('data-variant', 'date');
    expect(dialog).toHaveClass(
      'rounded-[var(--_md-comp-date-picker-modal-container-shape)]',
      'bg-[var(--_md-comp-date-picker-modal-container-color)]',
      'shadow-[shadow:var(--_md-comp-date-picker-modal-container-elevation)]',
    );
    const ok = within(dialog).getByRole('button', { name: 'OK' });
    expect(ok.parentElement).toHaveClass('gap-[8px]');
    expect(screen.queryByRole('button', { name: 'Close' })).toBe(null);
    expect(await axeViolations(baseElement)).toEqual([]);
    await userEvent.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('lets a consumer panel class beat the container tokens, and puts className outermost', () => {
    render(
      <PickerDialog
        aria-label="Select date"
        defaultOpen
        className="static"
        classNames={{ panel: 'bg-tertiary rounded-corner-small shadow-elevation-1' }}
        confirmButton={<Button variant="text">OK</Button>}
      >
        <DatePicker defaultValue={march} />
      </PickerDialog>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Select date' });
    // The outermost element, around the positioner, takes className; its inline placement
    // keeps it over the window. The panel keeps its own classes.
    const root = dialog.parentElement!.parentElement!.parentElement!;
    expect(root).toHaveClass('static');
    expect(root).toHaveStyle({ position: 'fixed' });
    expect(dialog).not.toHaveClass('static');
    expect(dialog).toHaveClass('bg-tertiary', 'rounded-corner-small', 'shadow-elevation-1');
    expect(dialog).not.toHaveClass(
      'bg-[var(--_md-comp-date-picker-modal-container-color)]',
      'rounded-[var(--_md-comp-date-picker-modal-container-shape)]',
      'shadow-[shadow:var(--_md-comp-date-picker-modal-container-elevation)]',
    );
  });

  it('paints a time dialog with the time picker container tokens', () => {
    render(
      <PickerDialog
        aria-label="Select time"
        variant="time"
        defaultOpen
        confirmButton={<Button variant="text">OK</Button>}
      >
        <p>Time</p>
      </PickerDialog>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Select time' });
    expect(dialog).toHaveAttribute('data-tokens', 'md-comp-time-picker');
    expect(dialog).toHaveAttribute('data-variant', 'time');
    expect(dialog).toHaveClass(
      'rounded-[var(--_md-comp-time-picker-container-shape)]',
      'bg-[var(--_md-comp-time-picker-container-color)]',
      'shadow-elevation-3',
    );
  });

  it('moves with the M3 dialog motion, or the original scale with transition="scale"', () => {
    const { unmount } = render(
      <PickerDialog
        aria-label="Select date"
        defaultOpen
        confirmButton={<Button variant="text">OK</Button>}
      >
        <DatePicker defaultValue={march} />
      </PickerDialog>,
    );
    const reveal = screen.getByRole('dialog', { name: 'Select date' });
    expect(reveal.parentElement).toHaveClass('starting:[translate:var(--m3-dialog-slide)]');
    expect(reveal).toHaveClass('motion-safe:*:starting:opacity-0');
    unmount();

    render(
      <PickerDialog
        aria-label="Select date"
        defaultOpen
        transition="scale"
        confirmButton={<Button variant="text">OK</Button>}
      >
        <DatePicker defaultValue={march} />
      </PickerDialog>,
    );
    const scale = screen.getByRole('dialog', { name: 'Select date' });
    expect(scale.parentElement).toHaveClass('starting:scale-90', 'data-exiting:scale-95');
    expect(scale).not.toHaveClass('motion-safe:*:starting:opacity-0');
  });

  it('closes and saves on Enter with onConfirm', async () => {
    const saved = vi.fn();
    function Demo() {
      const [open, setOpen] = useState(true);
      const [draft, setDraft] = useState<CalendarDate | null>(march);
      return (
        <PickerDialog
          aria-label="Select date"
          open={open}
          onOpenChange={setOpen}
          onConfirm={() => saved(draft)}
          confirmButton={<Button variant="text">OK</Button>}
        >
          <DatePicker value={draft} onChange={setDraft} />
        </PickerDialog>
      );
    }
    render(<Demo />);
    screen.getByRole('button', { name: /March 10, 2030/ }).focus();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    await waitFor(() => expect(saved).toHaveBeenCalledWith(new CalendarDate(2030, 3, 11)));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
  });

  it('saves the day Enter is pressed on while the key is still down', async () => {
    const saved = vi.fn();
    const savedRange = vi.fn();
    function Demo() {
      const [open, setOpen] = useState(true);
      const [draft, setDraft] = useState<CalendarDate | null>(march);
      return (
        <PickerDialog
          aria-label="Select date"
          open={open}
          onOpenChange={setOpen}
          onConfirm={() => saved(draft)}
          confirmButton={<Button variant="text">OK</Button>}
        >
          <DatePicker value={draft} onChange={setDraft} />
        </PickerDialog>
      );
    }
    function RangeDemo() {
      const [open, setOpen] = useState(true);
      const [draft, setDraft] = useState<DateRange | null>(null);
      return (
        <PickerDialog
          aria-label="Select dates"
          open={open}
          onOpenChange={setOpen}
          onConfirm={() => savedRange(draft)}
          confirmButton={<Button variant="text">OK</Button>}
        >
          <DateRangePicker
            value={draft}
            onChange={setDraft}
            min={new CalendarDate(2030, 3, 1)}
            max={new CalendarDate(2030, 5, 31)}
          />
        </PickerDialog>
      );
    }
    // The grid's day picks on key up, which a person's key reaches long after the dialog
    // has saved: key down alone has to pick the day and save it.
    const { unmount } = render(<Demo />);
    screen.getByRole('button', { name: /March 10, 2030/ }).focus();
    await userEvent.keyboard('{ArrowRight}');
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
    expect(saved).toHaveBeenCalledExactlyOnceWith(new CalendarDate(2030, 3, 11));
    unmount();

    // A range: Enter on its first end starts it, saves nothing and leaves the dialog open;
    // Enter on its other end picks that end and saves.
    render(<RangeDemo />);
    act(() => screen.getByRole('button', { name: /March 10, 2030/ }).focus());
    await userEvent.keyboard('{Enter}');
    expect(savedRange).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Mar 10 – End date')).toBeInTheDocument();
    const end = screen.getByRole('button', { name: /March 13, 2030/ });
    act(() => end.focus());
    fireEvent.keyDown(end, { key: 'Enter' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
    expect(savedRange).toHaveBeenCalledExactlyOnceWith({
      start: new CalendarDate(2030, 3, 10),
      end: new CalendarDate(2030, 3, 13),
    });
  });

  it('fills a compact window with close and Save at the top', async () => {
    act(() => setMediaQueries({ [COMPACT_WINDOW]: true }));
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    const { baseElement } = render(
      <PickerDialog
        aria-label="Select dates"
        defaultOpen
        fullScreen="compact"
        onConfirm={onConfirm}
        onOpenChange={onOpenChange}
        confirmButton={<Button variant="text">OK</Button>}
      >
        <DateRangePicker />
      </PickerDialog>,
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('data-full-screen', 'true');
    // M3: the date picker's container is `surface-container-high`, full screen too, under the
    // full-screen dialog's 56px top row with an `on-surface` close icon.
    expect(dialog).toHaveClass(
      'size-full',
      'rounded-none',
      'bg-[var(--_md-comp-date-picker-modal-container-color)]',
    );
    expect(dialog.querySelector('div')).toHaveClass('h-[56px]');
    expect(within(dialog).getByRole('button', { name: 'Close' })).toHaveClass(
      '[--md-comp-icon-button-icon-color:var(--md-sys-color-on-surface)]',
    );
    expect(within(dialog).queryByRole('button', { name: 'OK' })).toBe(null);
    expect(await axeViolations(baseElement)).toEqual([]);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onConfirm).toHaveBeenCalled());
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe('date picker classNames', () => {
  it('puts each DatePicker slot on its part', async () => {
    render(
      <DatePicker
        defaultValue={march}
        classNames={{
          title: 'title-x',
          headline: 'headline-x',
          weekday: 'weekday-x',
          day: 'day-x',
          year: 'year-x',
        }}
      />,
    );
    expect(screen.getByText('Select date')).toHaveClass('title-x');
    expect(screen.getByText('Mar 10, 2030')).toHaveClass('headline-x');
    for (const weekday of screen.getAllByRole('columnheader')) {
      expect(weekday).toHaveClass('weekday-x');
    }
    expect(screen.getByRole('button', { name: /March 10, 2030/ })).toHaveClass('day-x');
    await userEvent.click(screen.getByRole('button', { name: /Switch to selecting a year/ }));
    expect(screen.getByRole('radio', { name: '2030' })).toHaveClass('year-x');
  });

  it("puts the range picker's weekday and month subhead slots on their parts", () => {
    render(
      <DateRangePicker
        min={new CalendarDate(2030, 3, 1)}
        max={new CalendarDate(2030, 5, 31)}
        classNames={{ weekday: 'weekday-x', monthSubhead: 'subhead-x' }}
      />,
    );
    const subhead = screen.getAllByText('March 2030').find((el) => el.ariaHidden === 'true');
    expect(subhead).toHaveClass('subhead-x');
    // The visible weekday row, and each month's weekday headers for assistive tech.
    for (const weekday of screen.getAllByTitle('Sunday')) expect(weekday).toHaveClass('weekday-x');
  });

  it("puts PickerDialog's title slot on the time dialog's title", () => {
    render(
      <PickerDialog
        aria-label="Select time"
        variant="time"
        title="Select time"
        defaultOpen
        classNames={{ title: 'title-x' }}
        confirmButton={<Button variant="text">OK</Button>}
      >
        <p>Time</p>
      </PickerDialog>,
    );
    expect(screen.getByRole('heading', { name: 'Select time' })).toHaveClass('title-x');
  });

  it("puts the range picker's rangeBand slot on the cells the band spans", () => {
    const { container } = render(
      <DateRangePicker
        min={new CalendarDate(2030, 3, 1)}
        max={new CalendarDate(2030, 5, 31)}
        defaultValue={{ start: new CalendarDate(2030, 3, 3), end: new CalendarDate(2030, 3, 5) }}
        classNames={{ rangeBand: 'band-x' }}
      />,
    );
    // The start, the day between and the end; no other cell.
    const banded = [...container.querySelectorAll('td[data-range]')];
    expect(banded.map((cell) => cell.getAttribute('data-range'))).toEqual([
      'start',
      'middle',
      'end',
    ]);
    for (const cell of banded) expect(cell).toHaveClass('band-x');
    expect(container.querySelectorAll('td.band-x')).toHaveLength(3);
  });
});

describe('DatePicker dateOrder', () => {
  it('types the input mode’s date in the order, from the prop or a LocaleProvider', async () => {
    const onChange = vi.fn();
    const { unmount } = render(
      <LocaleProvider locale="fr-FR" dateOrder="month-day-year">
        <DatePicker defaultMode="input" onChange={onChange} />
      </LocaleProvider>,
    );
    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('placeholder', 'MM/DD/YYYY');
    await userEvent.type(input, '3/14/2030{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(new CalendarDate(2030, 3, 14));
    unmount();
    render(<DateRangePicker defaultMode="input" dateOrder="year-month-day" />);
    for (const field of screen.getAllByRole('textbox')) {
      expect(field).toHaveAttribute('placeholder', 'YYYY/MM/DD');
    }
  });
});
