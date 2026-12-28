import { Time } from '@internationalized/date';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { I18nProvider } from 'react-aria';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../../test/axe';
import { setMediaQueries } from '../../../test/setup';
import { LabelsProvider } from '../labels/LabelsProvider';
import { DirectionLocale } from '../../primitives/DomDirectionLocale';
import { TimePicker, TimePickerModeToggle, type TimePickerMode } from './TimePicker';

const SHORT = '(max-height: 567.98px)';
const NO_ROOM = '(max-height: 451.98px), (max-height: 567.98px) and (max-width: 639.98px)';

describe('TimePicker', () => {
  it('takes a density, which only its input mode reads', () => {
    const { rerender } = render(<TimePicker mode="input" density={-2} data-testid="picker" />);
    expect(screen.getByTestId('picker')).toHaveAttribute('data-density', '-2');
    rerender(<TimePicker mode="dial" density={-2} data-testid="picker" />);
    expect(screen.getByRole('textbox', { name: 'Hour' })).toHaveClass('h-[80px]');
  });

  // A region laid out the other way gives React Aria the locale in another script
  // (`ar-Latn-EG`), whose digits are Latin; the selectors and the dial write the page's.
  it('writes its digits in the page’s inside a region of the other direction', () => {
    render(
      <I18nProvider locale="ar-EG">
        <DirectionLocale direction="ltr">
          <TimePicker defaultValue={new Time(14, 5)} hourCycle={12} />
        </DirectionLocale>
      </I18nProvider>,
    );
    expect(screen.getByRole('textbox', { name: 'Hour' })).toHaveValue('٠٢');
    expect(screen.getByRole('textbox', { name: 'Minute' })).toHaveValue('٠٥');
    const dial = screen.getByRole('group', { name: 'Clock' });
    const numbers = within(dial)
      .getAllByRole('button')
      .map((button) => button.textContent);
    expect(numbers).toContain('١٢');
    expect(numbers.join('')).not.toMatch(/[0-9]/);
  });

  // The digits of a few scripts (Adlam, here) aren't read: one gave the app the time "NaN:05".
  it('takes no digit it can’t read', () => {
    const onChange = vi.fn();
    render(<TimePicker defaultValue={new Time(14, 5)} hourCycle={24} onChange={onChange} />);
    const hour = screen.getByRole('textbox', { name: 'Hour' });
    fireEvent.change(hour, { target: { value: '\u{1e955}' } });
    expect(onChange).not.toHaveBeenCalled();
    // It stays, refused, as the focus leaves the picker, and gives way within it.
    fireEvent.blur(hour);
    expect(hour).toBeInvalid();
    fireEvent.focus(screen.getByRole('textbox', { name: 'Minute' }));
    expect(hour).toHaveValue('14');
    expect(hour).not.toBeInvalid();
  });

  it('shows typeable selectors, AM / PM and a dial of number buttons', async () => {
    const { container } = render(
      <TimePicker defaultValue={new Time(14, 5)} hourCycle={12} data-testid="picker" />,
    );
    expect(screen.getByTestId('picker')).toHaveAttribute('data-layout', 'vertical');
    const hour = screen.getByRole('textbox', { name: 'Hour' });
    // Two digits on a 12-hour clock too (Compose).
    expect(hour).toHaveValue('02');
    expect(hour).toHaveAttribute('data-selected', 'true');
    expect(hour).toHaveClass('w-[96px]', 'h-[80px]', 'text-display-large');
    expect(screen.getByRole('textbox', { name: 'Minute' })).toHaveValue('05');
    expect(screen.getByRole('radio', { name: 'PM' })).toBeChecked();
    const dial = screen.getByRole('group', { name: 'Clock' });
    expect(dial).toHaveClass('size-[256px]', 'mt-[36px]');
    const numbers = within(dial).getAllByRole('button');
    expect(numbers).toHaveLength(12);
    const two = within(dial).getByRole('button', { name: '2 hours of 12' });
    expect(two).toHaveAttribute('aria-pressed', 'true');
    // Only the chosen number is a tab stop.
    expect(numbers.filter((n) => n.getAttribute('tabindex') === '0')).toEqual([two]);
    expect(await axeViolations(container)).toEqual([]);
  });

  it('reads the time picker tokens for the dial, the handle and the selectors', () => {
    const { container } = render(
      <TimePicker defaultValue={new Time(14, 5)} hourCycle={12} data-testid="picker" />,
    );
    expect(screen.getByTestId('picker')).toHaveAttribute('data-tokens', 'md-comp-time-picker');
    const hour = screen.getByRole('textbox', { name: 'Hour' });
    expect(hour).toHaveAttribute('data-slot', 'time-selector');
    expect(hour).toHaveClass(
      'bg-[var(--_md-comp-time-picker-time-selector-unselected-container-color)]',
      'data-selected:bg-[var(--_md-comp-time-picker-time-selector-selected-container-color)]',
    );
    expect(screen.getByRole('radiogroup')).toHaveClass(
      'border-[color:var(--_md-comp-time-picker-period-selector-outline-color)]',
    );
    expect(screen.getByRole('radio', { name: 'PM' })).toHaveClass(
      'data-selected:bg-[var(--_md-comp-time-picker-period-selector-selected-container-color)]',
    );
    expect(container.querySelector('[data-slot="clock-dial"]')).toHaveClass(
      'fill-[var(--_md-comp-time-picker-clock-dial-color)]',
    );
    expect(container.querySelector('[data-slot="clock-dial-selector-handle"]')).toHaveClass(
      'fill-[var(--_md-comp-time-picker-clock-dial-selector-handle-container-color)]',
    );
    expect(container.querySelector('line')).toHaveClass(
      'stroke-[color:var(--_md-comp-time-picker-clock-dial-selector-handle-container-color)]',
    );
  });

  it('moves between numbers with arrows; Enter picks the hour and moves on to minutes', async () => {
    const onChange = vi.fn();
    render(<TimePicker defaultValue={new Time(9, 30)} hourCycle={12} onChange={onChange} />);
    const dial = screen.getByRole('group', { name: 'Clock' });
    within(dial).getByRole('button', { name: '9 hours of 12' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(within(dial).getByRole('button', { name: '10 hours of 12' })).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(new Time(10, 30));
    expect(screen.getByRole('textbox', { name: 'Minute' })).toHaveAttribute(
      'data-selected',
      'true',
    );
    expect(within(dial).getByRole('button', { name: '30 minutes of 60' })).toHaveFocus();
    // The key still down: its repeat lands on the minute that took focus, and picks nothing
    // (it moved a time such as 10:07 to the nearest five).
    fireEvent.keyDown(document.activeElement!, { key: 'Enter', repeat: true });
    expect(onChange).toHaveBeenCalledOnce();
    await userEvent.keyboard('{ArrowLeft}{ }');
    expect(onChange).toHaveBeenLastCalledWith(new Time(10, 25));
    await userEvent.click(screen.getByRole('radio', { name: 'PM' }));
    expect(onChange).toHaveBeenLastCalledWith(new Time(22, 25));
  });

  // Compose `onTap`: the hand turns to the tapped hour, which shows for 100ms before the
  // minute face; focus on a tapped number moves on to the minutes instead of dropping.
  it('shows a tapped hour before switching to minutes, keeping focus on the dial', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const onChange = vi.fn();
      render(<TimePicker defaultValue={new Time(2, 7)} hourCycle={12} onChange={onChange} />);
      const dial = screen.getByRole('group', { name: 'Clock' });
      vi.spyOn(dial, 'getBoundingClientRect').mockReturnValue(
        DOMRect.fromRect({ x: 0, y: 0, width: 256, height: 256 }),
      );
      const minute = screen.getByRole('textbox', { name: 'Minute' });
      const four = within(dial).getByRole('button', { name: '4 hours of 12' });
      four.focus();
      // 4 o'clock on the outer ring: 120° clockwise from 12.
      const point = { clientX: 128 + 101 * Math.sin(Math.PI * (2 / 3)), clientY: 128 + 101 * 0.5 };
      fireEvent.pointerDown(dial, { ...point, pointerId: 1 });
      fireEvent.pointerUp(dial, { ...point, pointerId: 1 });
      expect(onChange).toHaveBeenLastCalledWith(new Time(4, 7));
      // Still on the hour face while the hand turns and rests.
      expect(minute).not.toHaveAttribute('data-selected');
      expect(four).toHaveFocus();
      await vi.waitFor(() => expect(minute).toHaveAttribute('data-selected', 'true'), {
        timeout: 3000,
      });
      expect(within(dial).getByRole('button', { name: '05 minutes of 60' })).toHaveFocus();
    } finally {
      vi.useRealTimers();
    }
  });

  it('takes typed digits in the dial selectors', async () => {
    const onChange = vi.fn();
    render(<TimePicker defaultValue={new Time(9, 30)} hourCycle={12} onChange={onChange} />);
    const hour = screen.getByRole('textbox', { name: 'Hour' });
    await userEvent.click(hour);
    await userEvent.keyboard('11');
    expect(onChange).toHaveBeenLastCalledWith(new Time(11, 30));
    const minute = screen.getByRole('textbox', { name: 'Minute' });
    await userEvent.click(minute);
    expect(minute).toHaveAttribute('data-selected', 'true');
    expect(screen.getByRole('button', { name: '30 minutes of 60' })).toBeInTheDocument();
    fireEvent.keyDown(minute, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith(new Time(11, 31));
    // The browser's own keys, and an input method's.
    for (const keys of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }, { keyCode: 229 }]) {
      expect(fireEvent.keyDown(minute, { key: 'ArrowUp', ...keys })).toBe(true);
    }
    expect(onChange).toHaveBeenLastCalledWith(new Time(11, 31));
  });

  it('names every dial number with the text it shows', async () => {
    // WCAG 2.5.3: a padded "05" is in its button's name, so someone who speaks to the page
    // can ask for the number as it is written.
    render(<TimePicker defaultValue={new Time(7, 5)} hourCycle={24} />);
    const dial = screen.getByRole('group', { name: 'Clock' });
    const numbers = () =>
      within(dial)
        .getAllByRole('button')
        .map((number) => [
          number.querySelector('text')?.textContent,
          number.getAttribute('aria-label'),
        ]);
    expect(numbers()).toHaveLength(24);
    for (const [shown, name] of numbers()) expect(name).toBe(`${shown} hours of 24`);
    expect(within(dial).getByRole('button', { name: '07 hours of 24' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await userEvent.click(screen.getByRole('textbox', { name: 'Minute' }));
    expect(numbers()).toHaveLength(12);
    for (const [shown, name] of numbers()) expect(name).toBe(`${shown} minutes of 60`);
    expect(within(dial).getByRole('button', { name: '05 minutes of 60' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('uses two rings and wider selectors for a 24-hour dial, but 96px input fields', () => {
    const { rerender } = render(<TimePicker defaultValue={new Time(18, 0)} hourCycle={24} />);
    expect(screen.getByRole('textbox', { name: 'Hour' })).toHaveClass('w-[114px]');
    expect(screen.queryByRole('radiogroup', { name: 'AM or PM' })).toBe(null);
    // Outer ring 00–11, inner ring 12–23.
    const dial = screen.getByRole('group', { name: 'Clock' });
    expect(within(dial).getAllByRole('button')).toHaveLength(24);
    expect(within(dial).getByRole('button', { name: '18 hours of 24' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    rerender(<TimePicker defaultValue={new Time(18, 0)} hourCycle={24} mode="input" />);
    expect(screen.getByRole('textbox', { name: 'Hour' })).toHaveClass(
      'w-[96px]',
      'h-[calc(72px+var(--md-sys-density,0)*4px)]',
    );
  });

  it('types the time in input mode', async () => {
    const onChange = vi.fn();
    render(
      <TimePicker defaultValue={new Time(9, 30)} hourCycle={12} mode="input" onChange={onChange} />,
    );
    const hour = screen.getByRole('textbox', { name: 'Hour' });
    expect(hour).toHaveClass('h-[calc(72px+var(--md-sys-density,0)*4px)]', 'text-display-medium');
    await userEvent.clear(hour);
    await userEvent.type(hour, '11');
    expect(onChange).toHaveBeenLastCalledWith(new Time(11, 30));
    const minute = screen.getByRole('textbox', { name: 'Minute' });
    fireEvent.keyDown(minute, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith(new Time(11, 31));
  });

  // The field shows the locale's digits, and typing them emptied it.
  it('takes the digits it shows, typed', async () => {
    const onChange = vi.fn();
    render(
      <I18nProvider locale="ar-EG">
        <TimePicker
          defaultValue={new Time(9, 30)}
          hourCycle={24}
          mode="input"
          onChange={onChange}
        />
      </I18nProvider>,
    );
    const hour = screen.getByRole('textbox', { name: 'Hour' });
    expect(hour).toHaveValue('٠٩');
    await userEvent.clear(hour);
    await userEvent.type(hour, '١');
    expect(hour).toHaveValue('١');
    expect(hour).not.toHaveAttribute('aria-invalid');
    await userEvent.type(hour, 'x٤');
    expect(hour).toHaveValue('١٤');
    expect(onChange).toHaveBeenLastCalledWith(new Time(14, 30));
  });

  // M3: AM / PM is a "Radio button (in list)": one Tab stop, the arrows move the choice.
  it('makes AM / PM one Tab stop moved with the arrow keys', async () => {
    const onChange = vi.fn();
    render(<TimePicker defaultValue={new Time(9, 30)} hourCycle={12} onChange={onChange} />);
    const am = screen.getByRole('radio', { name: 'AM' });
    const pm = screen.getByRole('radio', { name: 'PM' });
    expect(am).toHaveAttribute('tabindex', '0');
    expect(pm).toHaveAttribute('tabindex', '-1');
    screen.getByRole('textbox', { name: 'Minute' }).focus();
    await userEvent.tab();
    expect(am).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(pm).toHaveFocus();
    expect(pm).toBeChecked();
    expect(onChange).toHaveBeenLastCalledWith(new Time(21, 30));
    await userEvent.keyboard('{ArrowDown}');
    expect(am).toHaveFocus();
    expect(onChange).toHaveBeenLastCalledWith(new Time(9, 30));
    // With a modifier the arrows are the browser's, here and on the dial.
    const dial = screen.getByRole('button', { name: '30 minutes of 60' });
    for (const modifier of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }]) {
      expect(fireEvent.keyDown(am, { key: 'ArrowRight', ...modifier })).toBe(true);
      expect(fireEvent.keyDown(dial, { key: 'ArrowRight', ...modifier })).toBe(true);
    }
    expect(am).toHaveFocus();
    // Tab leaves the group for the dial.
    await userEvent.tab();
    expect(screen.getByRole('button', { name: '30 minutes of 60' })).toHaveFocus();
  });

  it('keeps the time left to right in a right-to-left layout', () => {
    render(
      <div dir="rtl">
        <TimePicker defaultValue={new Time(9, 30)} hourCycle={12} />
      </div>,
    );
    const hour = screen.getByRole('textbox', { name: 'Hour' });
    expect(hour.closest('[dir]')).toHaveAttribute('dir', 'ltr');
  });

  it('moves on to the minute once a typed hour is complete', async () => {
    render(<TimePicker defaultValue={new Time(9, 30)} hourCycle={12} mode="input" />);
    const hour = screen.getByRole('textbox', { name: 'Hour' });
    const minute = screen.getByRole('textbox', { name: 'Minute' });
    await userEvent.click(hour);
    await userEvent.keyboard('1');
    // "1" can still become 10, 11 or 12.
    expect(hour).toHaveFocus();
    await userEvent.keyboard('0');
    expect(minute).toHaveFocus();
    await userEvent.click(hour);
    await userEvent.keyboard('7');
    expect(minute).toHaveFocus();
  });

  it('gives the selectors hover and pressed state layers', () => {
    render(<TimePicker defaultValue={new Time(9, 30)} hourCycle={12} />);
    const minute = screen.getByRole('textbox', { name: 'Minute' });
    expect(minute).toHaveClass('state-layer');
    fireEvent.pointerDown(minute);
    expect(minute).toHaveAttribute('data-pressed', 'true');
    fireEvent.pointerUp(minute);
    expect(minute).not.toHaveAttribute('data-pressed');
  });

  it('draws the numbers under the handle in on-primary, clipped to the handle', () => {
    const { container } = render(<TimePicker defaultValue={new Time(14, 7)} hourCycle={12} />);
    const clip = container.querySelector('clipPath circle');
    const handle = container.querySelector('[data-slot="clock-dial-selector-handle"]');
    expect(clip?.getAttribute('cx')).toBe(handle?.getAttribute('cx'));
    expect(clip?.getAttribute('cy')).toBe(handle?.getAttribute('cy'));
    const copy = container.querySelector('g[clip-path]');
    expect(copy).toHaveAttribute('aria-hidden', 'true');
    expect(copy?.querySelectorAll('text.fill-on-primary')).toHaveLength(12);
  });

  it('turns horizontal on a short window and to input mode with no room for the dial', () => {
    function Demo() {
      const [mode, setMode] = useState<TimePickerMode>('dial');
      return (
        <>
          <TimePickerModeToggle mode={mode} onModeChange={setMode} />
          <TimePicker mode={mode} hourCycle={12} data-testid="picker" />
        </>
      );
    }
    render(<Demo />);
    const picker = screen.getByTestId('picker');
    act(() => setMediaQueries({ [SHORT]: true }));
    expect(picker).toHaveAttribute('data-layout', 'horizontal');
    expect(screen.getByRole('radiogroup', { name: 'AM or PM' })).toHaveClass(
      'w-[216px]',
      'min-h-[38px]',
    );
    expect(screen.getByRole('group', { name: 'Clock' })).toHaveClass('ms-[36px]');
    act(() => setMediaQueries({ [NO_ROOM]: true }));
    expect(picker).toHaveAttribute('data-mode', 'input');
    expect(screen.queryByRole('group', { name: 'Clock' })).toBe(null);
    expect(screen.queryByRole('button', { name: 'Toggle input picker' })).toBe(null);
  });

  it('toggles between the dial and the input with the keyboard and clock button', async () => {
    const onModeChange = vi.fn();
    function Demo() {
      const [mode, setMode] = useState<TimePickerMode>('dial');
      return (
        <>
          <TimePickerModeToggle
            mode={mode}
            onModeChange={(next) => {
              onModeChange(next);
              setMode(next);
            }}
          />
          <TimePicker mode={mode} hourCycle={12} />
        </>
      );
    }
    render(<Demo />);
    await userEvent.click(screen.getByRole('button', { name: 'Toggle input picker' }));
    expect(onModeChange).toHaveBeenLastCalledWith('input');
    expect(screen.queryByRole('group', { name: 'Clock' })).toBe(null);
    await userEvent.click(screen.getByRole('button', { name: 'Toggle dial picker' }));
    expect(screen.getByRole('group', { name: 'Clock' })).toBeInTheDocument();
  });

  it('names the mode toggle from the labels it shares with the picker', () => {
    const labels = { inputMode: 'Type the time', dialMode: 'Pick on the clock' };
    const { rerender } = render(
      <TimePickerModeToggle mode="dial" onModeChange={() => {}} labels={labels} />,
    );
    expect(screen.getByRole('button', { name: 'Type the time' })).toBeInTheDocument();
    rerender(<TimePickerModeToggle mode="input" onModeChange={() => {}} labels={labels} />);
    expect(screen.getByRole('button', { name: 'Pick on the clock' })).toBeInTheDocument();
  });
});

describe('TimePicker classNames', () => {
  it('puts each slot on its part, in dial and input modes', () => {
    const classNames = {
      field: 'field-x',
      fieldLabel: 'field-label-x',
      separator: 'separator-x',
      period: 'period-x',
      periodOption: 'option-x',
      dial: 'dial-x',
    };
    const { rerender } = render(
      <TimePicker defaultValue={new Time(9, 30)} hourCycle={12} classNames={classNames} />,
    );
    expect(screen.getByRole('group', { name: 'Clock' })).toHaveClass('dial-x', 'size-[256px]');
    expect(screen.getByRole('textbox', { name: 'Hour' })).toHaveClass('field-x');
    expect(screen.getByText(':')).toHaveClass('separator-x');
    const period = screen.getByRole('radiogroup', { name: 'AM or PM' });
    expect(period).toHaveClass('period-x');
    for (const option of within(period).getAllByRole('radio')) {
      expect(option).toHaveClass('option-x');
    }
    rerender(
      <TimePicker
        defaultValue={new Time(9, 30)}
        hourCycle={12}
        mode="input"
        classNames={classNames}
      />,
    );
    expect(screen.getByRole('textbox', { name: 'Minute' })).toHaveClass('field-x');
    expect(screen.getByText('Minute', { selector: 'span' })).toHaveClass('field-label-x');
  });

  it("names the dial's numbers with the app's words, given the number as shown", () => {
    const dialValue = (value: string, total: number, unit: 'hours' | 'minutes') =>
      `${unit === 'hours' ? 'Heure' : 'Minute'} ${value} sur ${total}`;
    const { unmount } = render(
      <TimePicker defaultValue={new Time(7, 5)} hourCycle={24} labels={{ dialValue }} />,
    );
    // The padded "07" of a 24-hour dial, not 7.
    expect(screen.getByRole('button', { name: 'Heure 07 sur 24' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    unmount();

    // The same words for every picker below a LabelsProvider; a 12-hour hour is shown unpadded.
    render(
      <LabelsProvider labels={{ TimePicker: { dialValue } }}>
        <TimePicker defaultValue={new Time(7, 5)} hourCycle={12} />
      </LabelsProvider>,
    );
    expect(screen.getByRole('button', { name: 'Heure 7 sur 12' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
