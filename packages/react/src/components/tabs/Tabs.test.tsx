import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../../test/axe';
import { ThemeScope } from '../../theme/ThemeScope';
import { Badge } from '../badge/Badge';
import { CalendarDate } from '@internationalized/date';
import { I18nProvider } from 'react-aria';
import { Button } from '../button/Button';
import { DateField } from '../date-picker/DateField';
import { DatePicker } from '../date-picker/DatePicker';
import { List, ListItem } from '../list/List';
import { BottomSheet } from '../sheet/BottomSheet';
import { SheetTrigger } from '../sheet/SheetTrigger';
import { SideSheet } from '../sheet/SideSheet';
import { Slider } from '../slider/Slider';
import { Tab, Tabs, type TabsProps } from './Tabs';

const Icon = ({ id }: { id: string }) => <svg data-testid={id} viewBox="0 0 24 24" />;

function Trip(props: Partial<TabsProps>) {
  return (
    <Tabs aria-label="Trip" {...props}>
      <Tab key="flights" title="Flights">
        Flight details
      </Tab>
      <Tab key="hotels" title="Hotels">
        Hotel details
      </Tab>
      <Tab key="cars" title="Cars">
        Car details
      </Tab>
    </Tabs>
  );
}

/**
 * A finger moving from `target` by `dx`. An element that captures the pointer takes the rest of
 * its events, and the one underneath hears that the finger left it, as in a browser.
 */
function swipeFrom(target: Element, dx: number, pointerType = 'touch') {
  const capture = vi.fn();
  const taken = () => capture.mock.contexts[0] as Element | undefined;
  HTMLElement.prototype.setPointerCapture = capture;
  const at = (x: number) => ({
    pointerId: 1,
    pointerType,
    isPrimary: true,
    button: 0,
    clientX: x,
    clientY: 100,
  });
  fireEvent.pointerDown(target, at(200));
  for (const step of [0.25, 0.5, 1]) {
    const before = taken();
    fireEvent.pointerMove(before ?? target, at(200 + dx * step));
    if (taken() && !before) fireEvent.pointerLeave(target, at(200 + dx * step));
  }
  fireEvent.pointerUp(taken() ?? target, at(200 + dx));
  Reflect.deleteProperty(HTMLElement.prototype, 'setPointerCapture');
  return capture;
}

/** Past the click a press on a touch screen waits for (80ms in React Aria). */
const afterPress = () => act(() => new Promise((resolve) => setTimeout(resolve, 120)));

describe('Tabs', () => {
  // A panel holding nothing focusable is a Tab stop of its own; its ring never showed (2026-12-26).
  it('marks its panel focused by the keyboard, and only then, for its ring', async () => {
    render(
      <Tabs aria-label="Trip">
        <Tab key="flights" title="Flights">
          Flight details
        </Tab>
        <Tab key="hotels" title="Hotels">
          <button type="button">Book</button>
        </Tab>
      </Tabs>,
    );
    await userEvent.tab();
    const panel = screen.getByRole('tabpanel');
    expect(panel).toHaveClass('focus-ring-inset');
    expect(panel).not.toHaveAttribute('data-focus-visible');
    await userEvent.tab();
    expect(panel).toHaveFocus();
    expect(panel).toHaveAttribute('data-focus-visible', 'true');
    await userEvent.tab({ shift: true });
    expect(panel).not.toHaveAttribute('data-focus-visible');
    await userEvent.click(screen.getByRole('tab', { name: 'Hotels' }));
    await userEvent.tab();
    // The button's focus is its own, not the panel's.
    expect(screen.getByRole('button', { name: 'Book' })).toHaveFocus();
    expect(screen.getByRole('tabpanel')).not.toHaveAttribute('data-focus-visible');
  });

  it('renders a tab list with the first tab selected and its panel', async () => {
    const { container } = render(<Trip />);
    const list = screen.getByRole('tablist', { name: 'Trip' });
    const tabs = within(list).getAllByRole('tab');
    expect(tabs).toHaveLength(3);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(tabs[0]).toHaveAttribute('data-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Flight details');
    expect(tabs[0]).toHaveAttribute('aria-controls', screen.getByRole('tabpanel').id);
    expect(list).toHaveClass(
      'auto-cols-fr',
      'bg-[var(--_md-comp-tabs-container-color)]',
      'shadow-[inset_0_-1px_0_var(--_md-comp-tabs-divider-color)]',
    );
    expect(tabs[1]).toHaveAttribute('data-tokens', 'md-comp-tabs');
    expect(tabs[1]).toHaveAttribute('data-variant', 'primary');
    expect(tabs[1]).toHaveClass(
      'min-h-[calc(48px+var(--md-sys-density,0)*4px)]',
      'text-title-small',
      'text-[color:var(--_md-comp-tabs-with-label-text-inactive-label-text-color)]',
      'data-selected:text-[color:var(--_md-comp-tabs-with-label-text-active-label-text-color)]',
      'px-[16px]',
    );
    expect(tabs[1]).toHaveStyle({ gridColumnStart: '2' });
    expect(await axeViolations(container)).toEqual([]);
  });

  it('selects with a press; arrows move focus and Space / Enter select (the M3 keyboard)', async () => {
    const onSelectionChange = vi.fn();
    render(<Trip onChange={onSelectionChange} />);
    await userEvent.click(screen.getByRole('tab', { name: 'Hotels' }));
    expect(onSelectionChange).toHaveBeenLastCalledWith('hotels');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Hotel details');
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Cars' })).toHaveFocus();
    expect(screen.getByRole('tab', { name: 'Hotels' })).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{Enter}');
    expect(onSelectionChange).toHaveBeenLastCalledWith('cars');
    await userEvent.keyboard('{Home}{ }');
    expect(screen.getByRole('tab', { name: 'Flights' })).toHaveAttribute('aria-selected', 'true');
  });

  it('selects on focus with keyboardActivation="automatic"', async () => {
    render(<Trip keyboardActivation="automatic" />);
    await userEvent.click(screen.getByRole('tab', { name: 'Flights' }));
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Hotels' })).toHaveAttribute('aria-selected', 'true');
  });

  it('draws a 3px indicator with top corners on primary tabs and a 2px one on secondary', () => {
    const { container, unmount } = render(<Trip />);
    const indicator = () => container.querySelector('[role="tablist"] > span[aria-hidden]');
    expect(indicator()).toHaveClass('h-[3px]', 'rounded-t-[3px]');
    unmount();
    const { container: secondary } = render(<Trip variant="secondary" />);
    const line = secondary.querySelector('[role="tablist"] > span[aria-hidden]');
    expect(line).toHaveClass('h-[2px]');
    expect(line).not.toHaveClass('h-[3px]', 'rounded-t-[3px]');
  });

  it('aligns fixed tabs as wide as the widest at the start or centre', () => {
    const { rerender } = render(<Trip align="center" />);
    const list = screen.getByRole('tablist');
    expect(list).toHaveClass('auto-cols-fr', 'w-max', 'max-w-full', 'mx-auto');
    expect(list.parentElement).toHaveClass('bg-[var(--_md-comp-tabs-container-color)]');
    rerender(<Trip align="start" />);
    expect(screen.getByRole('tablist')).not.toHaveClass('mx-auto');
    rerender(<Trip align="center" scrollable />);
    expect(screen.getByRole('tablist')).not.toHaveClass('max-w-full');
  });

  it('shows badges after the label or on a stacked icon, and describes the tab with them', async () => {
    const { container, unmount } = render(
      <Tabs aria-label="Mail">
        <Tab key="inbox" title="Inbox" badge={<Badge>3</Badge>} />
        <Tab key="sent" title="Sent" />
      </Tabs>,
    );
    const inbox = screen.getByRole('tab', { name: 'Inbox' });
    expect(inbox).toHaveAccessibleDescription('3');
    // The badge (inside the describing wrapper) follows the label, 4px away.
    const described = document.getElementById(inbox.getAttribute('aria-describedby')!)!;
    expect(described).toContainElement(screen.getByText('3'));
    expect(described.parentElement).toHaveClass('gap-[4px]');
    expect(await axeViolations(container)).toEqual([]);
    unmount();
    render(
      <Tabs aria-label="Mail">
        <Tab key="inbox" title="Inbox" icon={<Icon id="i" />} badge={<Badge>12</Badge>} />
        <Tab key="sent" title="Sent" icon={<Icon id="s" />} />
      </Tabs>,
    );
    expect(screen.getByRole('tab', { name: 'Inbox' })).toHaveAccessibleDescription('12');
    // BadgedBox hangs the badge from the icon's top end.
    expect(screen.getByTestId('i').parentElement?.parentElement).toContainElement(
      screen.getByText('12'),
    );
  });

  it('changes tab with a horizontal swipe on a swipeable panel', () => {
    const onSelectionChange = vi.fn();
    render(<Trip swipeable disabledKeys={['hotels']} onChange={onSelectionChange} />);
    const swipe = (dx: number, dy = 0, pointerType = 'touch') => {
      const panel = screen.getByRole('tabpanel');
      fireEvent.pointerDown(panel, {
        pointerId: 1,
        pointerType,
        isPrimary: true,
        clientX: 200,
        clientY: 100,
      });
      fireEvent.pointerUp(panel, {
        pointerId: 1,
        pointerType,
        clientX: 200 + dx,
        clientY: 100 + dy,
      });
    };
    expect(screen.getByRole('tabpanel')).toHaveClass('touch-pan-y');
    onSelectionChange.mockClear();
    swipe(-30);
    swipe(-80, 120);
    swipe(-120, 0, 'mouse');
    expect(onSelectionChange).not.toHaveBeenCalled();
    // Swiping towards the start shows the next tab, skipping the disabled one.
    swipe(-80);
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Car details');
    swipe(-80);
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Car details');
    swipe(80);
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Flight details');
  });

  it('leaves the swipes of whatever is opened from a swipeable panel alone', async () => {
    const onChange = vi.fn();
    render(
      <Tabs aria-label="Trip" swipeable defaultValue="hotels" onChange={onChange}>
        <Tab key="flights" title="Flights">
          Flight details
        </Tab>
        <Tab key="hotels" title="Hotels">
          <DateField label="Arrival" defaultValue={new CalendarDate(2030, 3, 10)} />
          <SheetTrigger>
            <Button>Filters</Button>
            <SideSheet title="Filters" swipeable>
              <p>Stars</p>
            </SideSheet>
          </SheetTrigger>
          <SheetTrigger>
            <Button>Price</Button>
            <BottomSheet aria-label="Price">
              <p>Up to 200</p>
            </BottomSheet>
          </SheetTrigger>
        </Tab>
        <Tab key="cars" title="Cars">
          Car details
        </Tab>
      </Tabs>,
    );
    onChange.mockClear();
    // A swipe in the calendar pages its month.
    await userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
    swipeFrom(screen.getByRole('button', { name: /March 12, 2030/ }), -120);
    expect(screen.getByRole('button', { name: /April 12, 2030/ })).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Filters' }));
    swipeFrom(screen.getByText('Stars'), 120);
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Price', hidden: true }));
    swipeFrom(screen.getByText('Up to 200'), 120);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('leaves a sideways drag to content that takes it, such as a slider', () => {
    const onChange = vi.fn();
    render(
      <Tabs aria-label="Sound" swipeable onChange={onChange}>
        <Tab key="volume" title="Volume">
          <Slider aria-label="Volume" defaultValue={50} />
          <p>Louder to the right</p>
        </Tab>
        <Tab key="balance" title="Balance">
          Left and right
        </Tab>
      </Tabs>,
    );
    onChange.mockClear();
    swipeFrom(screen.getByRole('slider').closest('[style*="touch-action"]')!, -120);
    expect(onChange).not.toHaveBeenCalled();
    swipeFrom(screen.getByText('Louder to the right'), -120);
    expect(onChange).toHaveBeenCalledWith('balance');
  });

  it('changes tab with a swipe that starts on a button or a row, which isn’t pressed', async () => {
    const onPress = vi.fn();
    const onAction = vi.fn();
    render(
      <Tabs aria-label="Mail" swipeable>
        <Tab key="inbox" title="Inbox">
          <Button onPress={onPress}>Write</Button>
        </Tab>
        <Tab key="sent" title="Sent">
          <List aria-label="Sent" onAction={onAction}>
            <ListItem key="hello">Hello</ListItem>
          </List>
        </Tab>
        <Tab key="drafts" title="Drafts">
          No drafts
        </Tab>
      </Tabs>,
    );
    const write = screen.getByRole('button', { name: 'Write' });
    // There is no tab before the first, but it was still a swipe.
    swipeFrom(write, 120);
    await afterPress();
    expect(onPress).not.toHaveBeenCalled();
    swipeFrom(write, -120);
    expect(screen.getByRole('tab', { name: 'Sent' })).toHaveAttribute('aria-selected', 'true');
    swipeFrom(screen.getByRole('row', { name: 'Hello' }), -120);
    expect(screen.getByRole('tab', { name: 'Drafts' })).toHaveAttribute('aria-selected', 'true');
    await afterPress();
    expect(onPress).not.toHaveBeenCalled();
    expect(onAction).not.toHaveBeenCalled();
    // A tap, with a finger's few px of movement, still presses.
    swipeFrom(screen.getByRole('tabpanel'), 120);
    expect(swipeFrom(screen.getByRole('row', { name: 'Hello' }), 6)).not.toHaveBeenCalled();
    await afterPress();
    expect(onAction).toHaveBeenCalledWith('hello');
  });

  it.each(['touch', 'pen'])(
    'leaves a swipe (%s) to content whose app stops its pointerdown, and to nothing else',
    (pointerType) => {
      const onChange = vi.fn();
      render(
        <Tabs aria-label="Trip" swipeable defaultValue="map" onChange={onChange}>
          <Tab key="list" title="List">
            Two stays
          </Tab>
          <Tab key="map" title="Map">
            <div onPointerDown={(event) => event.stopPropagation()}>
              <p>The harbour</p>
            </div>
            <p>Drag to look around</p>
            <Button>Directions</Button>
            <List aria-label="Stays">
              <ListItem key="mill" href="#mill">
                The Old Mill
              </ListItem>
            </List>
          </Tab>
          <Tab key="notes" title="Notes">
            Nothing yet
          </Tab>
        </Tabs>,
      );
      onChange.mockClear();
      expect(swipeFrom(screen.getByText('The harbour'), -120, pointerType)).not.toHaveBeenCalled();
      swipeFrom(screen.getByText('The harbour'), 120, pointerType);
      expect(onChange).not.toHaveBeenCalled();
      for (const from of [
        () => screen.getByText('Drag to look around'),
        () => screen.getByRole('button', { name: 'Directions' }),
        () => screen.getByRole('link', { name: 'The Old Mill' }),
      ]) {
        swipeFrom(from(), -120, pointerType);
        expect(onChange).toHaveBeenLastCalledWith('notes');
        swipeFrom(screen.getByText('Nothing yet'), 120, pointerType);
        expect(onChange).toHaveBeenLastCalledWith('map');
      }
    },
  );

  it('changes no tab with two fingers, which zoom the page', () => {
    const onChange = vi.fn();
    render(<Trip swipeable defaultValue="hotels" onChange={onChange} />);
    onChange.mockClear();
    const panel = screen.getByRole('tabpanel');
    expect(panel).toHaveClass('touch-pan-y', 'touch-pinch-zoom');
    const finger = (pointerId: number, clientX: number) => ({
      pointerId,
      pointerType: 'touch',
      isPrimary: pointerId === 1,
      clientX,
      clientY: 100,
    });
    fireEvent.pointerDown(panel, finger(1, 200));
    fireEvent.pointerDown(panel, finger(2, 240));
    fireEvent.pointerUp(panel, finger(2, 360));
    fireEvent.pointerUp(panel, finger(1, 80));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('mirrors the swipe in right-to-left layouts', () => {
    render(
      <div dir="rtl" style={{ direction: 'rtl' }}>
        <Trip swipeable />
      </div>,
    );
    const panel = screen.getByRole('tabpanel');
    const finger = { pointerId: 1, pointerType: 'touch', isPrimary: true, clientY: 0 };
    fireEvent.pointerDown(panel, { ...finger, clientX: 100 });
    fireEvent.pointerUp(panel, { ...finger, clientX: 200 });
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Hotel details');
  });

  it('can be controlled and disable tabs', async () => {
    render(<Trip value="cars" disabledKeys={['hotels']} />);
    expect(screen.getByRole('tab', { name: 'Cars' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Hotels' })).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(screen.getByRole('tab', { name: 'Flights' }));
    expect(screen.getByRole('tab', { name: 'Cars' })).toHaveAttribute('aria-selected', 'true');
  });

  it('keeps a disabled tab focusable with the arrow keys, but never selects it', async () => {
    const onChange = vi.fn();
    render(<Trip disabledKeys={['hotels']} keyboardActivation="automatic" onChange={onChange} />);
    const hotels = screen.getByRole('tab', { name: 'Hotels' });
    await userEvent.tab();
    expect(screen.getByRole('tab', { name: 'Flights' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(hotels).toHaveFocus();
    expect(hotels).toHaveAttribute('aria-disabled', 'true');
    expect(hotels).toHaveAttribute('aria-selected', 'false');
    await userEvent.click(hotels);
    expect(hotels).toHaveAttribute('aria-selected', 'false');
    expect(onChange).not.toHaveBeenCalledWith('hotels');
  });

  it('warns once in development about mixed icons and unnamed icon-only tabs', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <Tabs aria-label="Media">
        <Tab key="photos" title="Photos" icon={<Icon id="p" />} />
        <Tab key="videos" title="Videos" />
        <Tab key="music" icon={<Icon id="m" />} />
      </Tabs>,
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('every Tab an icon, or none'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('icon-only Tab needs an aria-label'));
    warn.mockClear();
    render(<Trip />);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  // The core's prop names: `disabled`, not React Aria's `isDisabled` (2026-10-17).
  it('disables every tab with `disabled`, and takes no `isDisabled`', () => {
    render(<Trip disabled />);
    for (const tab of screen.getAllByRole('tab')) {
      expect(tab).toHaveAttribute('aria-disabled', 'true');
    }
    // @ts-expect-error React Aria's name is not part of the API.
    void (<Trip isDisabled />);
  });

  it('uses 64px tabs (the M3 token) for icons above labels and 48px for icons before them', () => {
    const { unmount } = render(
      <Tabs aria-label="Media">
        <Tab key="photos" title="Photos" icon={<Icon id="p" />} />
        <Tab key="videos" title="Videos" icon={<Icon id="v" />} />
      </Tabs>,
    );
    expect(screen.getByRole('tab', { name: 'Photos' })).toHaveClass(
      'min-h-[calc(64px+var(--md-sys-density,0)*4px)]',
      'flex-col',
      'justify-center',
      'gap-[2px]',
    );
    expect(screen.getByTestId('p').parentElement).toHaveAttribute('aria-hidden', 'true');
    unmount();
    render(
      <Tabs aria-label="Media" iconPlacement="start" variant="secondary">
        <Tab key="photos" title="Photos" icon={<Icon id="p" />} />
      </Tabs>,
    );
    expect(screen.getByRole('tab', { name: 'Photos' })).toHaveClass(
      'min-h-[calc(48px+var(--md-sys-density,0)*4px)]',
      'gap-[8px]',
      'text-[color:var(--_md-comp-tabs-inactive-label-text-color)]',
      'data-selected:text-[color:var(--_md-comp-tabs-active-label-text-color)]',
    );
    expect(screen.getByRole('tab', { name: 'Photos' })).toHaveAttribute(
      'data-variant',
      'secondary',
    );
  });

  it('omits the panel and aria-controls for navigation-only tabs', async () => {
    const { container } = render(
      <Tabs aria-label="Sections">
        <Tab key="a" title="Overview" />
        <Tab key="b" title="Specs" />
      </Tabs>,
    );
    expect(screen.queryByRole('tabpanel')).toBeNull();
    expect(screen.getByRole('tab', { name: 'Overview' })).not.toHaveAttribute('aria-controls');
    expect(await axeViolations(container)).toEqual([]);
  });

  it('scrolls when scrollable', () => {
    render(<Trip scrollable />);
    const list = screen.getByRole('tablist');
    expect(list).toHaveClass('auto-cols-max', 'ps-[52px]');
    expect(list.parentElement).toHaveClass('overflow-x-auto');
    expect(screen.getByRole('tab', { name: 'Flights' })).toHaveClass('min-w-[90px]');
  });

  it("places the indicator in the list's own pixels while an ancestor scales in (a dialog opening)", () => {
    // The row is laid out 300px wide with 100px tabs, but drawn at half size.
    const tabs = ['flights', 'hotels', 'cars'];
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const index = tabs.indexOf(this.dataset.key ?? '');
      const box =
        this.getAttribute('role') === 'tab' && index >= 0
          ? { left: index * 50, width: 50 }
          : { left: 0, width: 150 };
      return DOMRect.fromRect({ x: box.left, y: 0, width: box.width, height: 24 });
    });
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.getAttribute('role') === 'tab' ? 100 : 300;
    });
    const { container } = render(<Trip variant="secondary" defaultValue="hotels" />);
    const indicator = container.querySelector<HTMLElement>('[data-ready]');
    expect(indicator?.style.translate).toBe('100px');
    expect(indicator?.style.width).toBe('100px');
    vi.restoreAllMocks();
  });

  it('moves the indicator with its tab when tabs are added (the row keeps its width)', () => {
    // Fixed tabs split the 300px row evenly, so each new tab narrows the others.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const list = this.closest('[role="tablist"]');
      const tabs = list ? [...list.querySelectorAll('[role="tab"]')] : [];
      const index = tabs.indexOf(this);
      const width = 300 / Math.max(tabs.length, 1);
      const box =
        this.getAttribute('role') === 'tab' && index >= 0
          ? { left: index * width, width }
          : { left: 0, width: 300 };
      return DOMRect.fromRect({ x: box.left, y: 0, width: box.width, height: 24 });
    });
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.getAttribute('role') === 'tab' ? 100 : 300;
    });
    const Row = ({ keys }: { keys: string[] }) => (
      <Tabs aria-label="Trip" variant="secondary" defaultValue="all">
        {keys.map((key) => (
          <Tab key={key} title={key} />
        ))}
      </Tabs>
    );
    const { container, rerender } = render(<Row keys={['all']} />);
    const indicator = () => container.querySelector<HTMLElement>('[data-ready]');
    expect(indicator()?.style.width).toBe('300px');
    rerender(<Row keys={['all', 'flights', 'hotels']} />);
    expect(indicator()?.style.translate).toBe('0px');
    expect(indicator()?.style.width).toBe('100px');
    vi.restoreAllMocks();
  });

  it('animates only selection changes: the first placement appears in place', async () => {
    const tabs = ['flights', 'hotels', 'cars'];
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const index = tabs.indexOf(this.dataset.key ?? '');
      const box =
        this.getAttribute('role') === 'tab' && index >= 0
          ? { left: index * 100, width: 100 }
          : { left: 0, width: 300 };
      return DOMRect.fromRect({ x: box.left, y: 0, width: box.width, height: 48 });
    });
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.getAttribute('role') === 'tab' ? 100 : 300;
    });
    const { container } = render(<Trip variant="secondary" />);
    const list = screen.getByRole('tablist');
    const indicator = container.querySelector<HTMLElement>('[data-ready]')!;
    // Transitions are gated on the row's data-animate.
    expect(indicator).toHaveClass('group-data-animate/tabs:[transition-property:translate,width]');
    // Colour fades are gated on data-recolour.
    expect(screen.getByRole('tab', { name: 'Flights' })).toHaveClass(
      'group-data-recolour/tabs:[--m3-transition-property:color]',
    );
    expect(indicator.style.translate).toBe('0px');
    expect(list).not.toHaveAttribute('data-animate');
    expect(list).not.toHaveAttribute('data-recolour');
    await userEvent.click(screen.getByRole('tab', { name: 'Hotels' }));
    expect(indicator.style.translate).toBe('100px');
    expect(list).toHaveAttribute('data-animate', 'true');
    vi.restoreAllMocks();
  });

  it('gives unselected primary tabs an on-surface state layer, the selected one primary', () => {
    render(<Trip />);
    const selected = screen.getByRole('tab', { selected: true });
    expect(selected).toHaveClass(
      '[--m3-state-layer-color:var(--md-sys-color-on-surface)]',
      'data-selected:[--m3-state-layer-color:var(--md-sys-color-primary)]',
    );
    expect(selected).toHaveAttribute('data-selected');
  });

  it('reveals the row at the nearest position, so arrow keys never centre the page on it', () => {
    const scrollIntoView = vi.fn();
    const original = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollIntoView');
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      value: scrollIntoView,
    });
    render(<Trip scrollable />);
    const list = screen.getByRole('tablist');
    // React Aria's call when keyboard focus moves to a tab the row has to scroll to.
    list.scrollIntoView({ block: 'center', inline: 'center' });
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
    expect(scrollIntoView.mock.contexts[0]).toBe(list);
    if (original) Object.defineProperty(Element.prototype, 'scrollIntoView', original);
    else Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
  });

  it('turns the colour fade on in the render that changes the selection', async () => {
    // The indicator's measuring reads layout, which commits the tabs' new colours: the fade
    // must already be on then, or the first selection recolours in one frame.
    const seen: (string | undefined)[] = [];
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      if (this.getAttribute('role') === 'tab' && this.hasAttribute('data-selected')) {
        seen.push(this.closest<HTMLElement>('[role="tablist"]')!.dataset.recolour);
      }
      return DOMRect.fromRect({ x: 0, y: 0, width: 100, height: 48 });
    });
    render(<Trip variant="secondary" />);
    expect(seen.every((value) => value === undefined)).toBe(true);
    seen.length = 0;
    await userEvent.click(screen.getByRole('tab', { name: 'Hotels' }));
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every((value) => value === 'true')).toBe(true);
    vi.restoreAllMocks();
  });

  it('re-measures the indicator when the selected tab’s content resizes on its own', () => {
    const observed: Element[] = [];
    let notify = () => {};
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          notify = callback;
        }
        observe(element: Element) {
          observed.push(element);
        }
        disconnect() {
          observed.length = 0;
        }
      },
    );
    let labelWidth = 40;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      if (this.hasAttribute('data-tab-part'))
        return DOMRect.fromRect({ x: 50 - labelWidth / 2, y: 0, width: labelWidth, height: 20 });
      const tab = this.getAttribute('role') === 'tab';
      return DOMRect.fromRect({ x: 0, y: 0, width: tab ? 100 : 300, height: 48 });
    });
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.getAttribute('role') === 'tab' ? 100 : 300;
    });
    const { container } = render(<Trip />);
    const flights = screen.getByRole('tab', { name: 'Flights' });
    expect(observed).toContain(flights.querySelector('[data-tab-part]'));
    const indicator = container.querySelector<HTMLElement>('[data-ready]')!;
    expect(indicator.style.width).toBe('40px');
    // A web font loads: the label widens but the row doesn't resize.
    labelWidth = 48;
    act(() => notify());
    expect(indicator.style.width).toBe('48px');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('puts className, style and data-* on the root', () => {
    render(<Trip className="w-80" style={{ marginTop: 4 }} data-testid="tabs" />);
    const root = screen.getByTestId('tabs');
    expect(root).toHaveClass('w-80', 'flex-col');
    expect(root).toHaveStyle({ marginTop: '4px' });
    expect(root).toContainElement(screen.getByRole('tablist'));
  });
});

describe('Tabs in a region of the other direction', () => {
  // Tabs give React Aria the locale in another script for their arrow keys (`en-Arab-GB` here,
  // which writes dates as plain `en`); what their panels hold keeps the page's locale.
  it('keeps the page’s locale for what their panels hold', () => {
    render(
      <I18nProvider locale="en-GB">
        <div dir="rtl" style={{ direction: 'rtl' }}>
          <Tabs aria-label="Trip">
            <Tab key="dates" title="Dates">
              <DatePicker defaultValue={new CalendarDate(2030, 9, 4)} />
            </Tab>
          </Tabs>
        </div>
      </I18nProvider>,
    );
    expect(screen.getByText('4 Sept 2030')).toBeInTheDocument();
  });
});

describe('Tabs ids', () => {
  it('gives each Tabs its own tab and panel ids, linked both ways, with no warning', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <>
        <Tabs aria-label="Trip">
          <Tab key="flights" title="Flights">
            Flights panel
          </Tab>
        </Tabs>
        <Tabs aria-label="Stay">
          <Tab key="flights" title="Flights">
            Hotels panel
          </Tab>
        </Tabs>
      </>,
    );
    const tabs = screen.getAllByRole('tab');
    const panels = screen.getAllByRole('tabpanel');
    expect(tabs[0]!.id).not.toMatch(/^undefined-/);
    expect(tabs[0]!.id).not.toBe(tabs[1]!.id);
    for (const [index, tab] of tabs.entries()) {
      expect(tab).toHaveAttribute('aria-controls', panels[index]!.id);
      expect(panels[index]).toHaveAttribute('aria-labelledby', tab.id);
    }
    expect(error.mock.calls.filter(([message]) => /no tab id/.test(String(message)))).toEqual([]);
    error.mockRestore();
  });
});

describe('Tabs component tokens', () => {
  it('marks the root and each tab, and lets consumer classes replace the token classes', () => {
    render(
      <Tabs
        aria-label="Trip"
        data-testid="tabs"
        classNames={{ list: 'bg-tertiary', tab: 'text-on-tertiary' }}
      >
        <Tab key="flights" title="Flights" icon={<svg data-testid="icon" />} />
        <Tab key="hotels" title="Hotels" />
      </Tabs>,
    );
    const root = screen.getByTestId('tabs');
    expect(root).toHaveAttribute('data-tokens', 'md-comp-tabs');
    expect(root).toHaveAttribute('data-variant', 'primary');
    const list = screen.getByRole('tablist');
    expect(list).toHaveClass('bg-tertiary');
    expect(list).not.toHaveClass('bg-[var(--_md-comp-tabs-container-color)]');
    const tab = screen.getByRole('tab', { name: 'Hotels' });
    expect(tab).toHaveClass('text-on-tertiary');
    expect(tab).not.toHaveClass(
      'text-[color:var(--_md-comp-tabs-with-label-text-inactive-label-text-color)]',
    );
    expect(screen.getByTestId('icon').parentElement).toHaveClass(
      'text-[color:var(--m3-tab-icon-color)]',
    );
  });
});

describe('Tabs classNames', () => {
  it('puts the scroller, icon and label slots on their parts', () => {
    render(
      <Tabs
        aria-label="Trips"
        classNames={{ scroller: 'scroller-x', icon: 'icon-x', label: 'label-x' }}
      >
        <Tab key="flights" title="Flights" icon={<svg data-testid="icon" />} />
        <Tab key="hotels" title="Hotels" />
      </Tabs>,
    );
    expect(screen.getByRole('tablist').parentElement).toHaveClass('scroller-x');
    expect(screen.getByTestId('icon').parentElement).toHaveClass('icon-x');
    expect(screen.getByText('Hotels')).toHaveClass('label-x');
  });
});

describe('Tabs density', () => {
  it('sets density on the tab row, not on the panels', async () => {
    const { container } = render(
      <ThemeScope density={-1}>
        <Tabs aria-label="Inbox" density={-3}>
          <Tab key="a" title="All">
            <p>Everything</p>
          </Tab>
          <Tab key="b" title="Sent">
            <p>Sent mail</p>
          </Tab>
        </Tabs>
      </ThemeScope>,
    );
    const list = screen.getByRole('tablist');
    expect(list.parentElement).toHaveAttribute('data-density', '-3');
    expect(screen.getByRole('tabpanel').closest('[data-density="-3"]')).toBeNull();
    expect(screen.getByRole('tab', { name: 'All' })).toHaveClass(
      'min-h-[calc(48px+var(--md-sys-density,0)*4px)]',
    );
    expect(await axeViolations(container)).toEqual([]);
  });

  it("follows its scope's density when it sets none", () => {
    render(
      <ThemeScope density={-2}>
        <Tabs aria-label="Inbox">
          <Tab key="a" title="All" />
        </Tabs>
      </ThemeScope>,
    );
    expect(screen.getByRole('tablist').closest('[data-density]')).toHaveAttribute(
      'data-density',
      '-2',
    );
  });
});
