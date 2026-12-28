import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { animate, useReducedMotion } from 'motion/react';
import { createRef, useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../../test/axe';
import { Badge } from '../badge/Badge';
import { LabelsProvider } from '../labels/LabelsProvider';
import { NavigationBar, NavigationBarItem } from './NavigationBar';
import {
  NavigationRail,
  NavigationRailItem,
  useNavigationRail,
  type NavigationRailProps,
  type NavigationRailState,
} from './NavigationRail';
import { navigationRailStyles } from './navigation-styles';

vi.mock('motion/react', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  animate: vi.fn(),
  useReducedMotion: vi.fn(() => false),
}));

const Icon = ({ id }: { id: string }) => <svg data-testid={id} viewBox="0 0 24 24" />;

function Rail(props: Partial<NavigationRailProps> & { onNavigate?: () => void }) {
  const { onNavigate, children, ...rest } = props;
  return (
    <NavigationRail
      aria-label="Main"
      header={({ toggle, expanded }) => (
        <button type="button" onClick={toggle}>
          {expanded ? 'Collapse' : 'Expand'}
        </button>
      )}
      {...(rest as object)}
    >
      {children ?? (
        <>
          <NavigationRailItem href="/inbox" icon={<Icon id="inbox" />} current>
            Inbox
          </NavigationRailItem>
          <NavigationRailItem icon={<Icon id="sent" />} onPress={onNavigate}>
            Sent
          </NavigationRailItem>
        </>
      )}
    </NavigationRail>
  );
}

describe('NavigationRail', () => {
  it('is a collapsed navigation landmark with stacked items', async () => {
    const { container } = render(<Rail />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    // As written: computed, a `var()` without the stylesheet's value is empty.
    expect(nav.style.getPropertyValue('--m3-rail-width')).toBe('var(--m3-rail-collapsed-width)');
    expect(nav).toHaveAttribute('data-tokens', 'md-comp-nav-rail');
    expect(nav).toHaveClass(
      'bg-[var(--_md-comp-nav-rail-collapsed-container-color)]',
      'data-expanded:bg-[var(--_md-comp-nav-rail-expanded-container-color)]',
      'w-(--m3-rail-width)',
    );
    const inbox = screen.getByRole('link', { name: 'Inbox' });
    expect(inbox).toHaveAttribute('aria-current', 'page');
    expect(inbox).toHaveAttribute('data-current', 'true');
    // As wide as the collapsed rail, never the animated width, so the icon stays put.
    expect(inbox).toHaveClass('min-h-[64px]', 'w-(--m3-rail-collapsed-width)');
    expect(inbox).not.toHaveClass('w-full');
    expect(screen.getByRole('button', { name: 'Sent' })).not.toHaveAttribute('aria-current');
    // The label sits below the 56×32 pill.
    const pill = screen.getByTestId('inbox').closest('[class*="w-[56px]"]')!;
    expect(pill).toHaveClass('h-[32px]', 'w-[56px]', 'rounded-full');
    expect(pill.nextElementSibling).toHaveTextContent('Inbox');
    expect(pill.nextElementSibling).toHaveClass('text-label-medium');
    expect(screen.getByTestId('inbox').parentElement).toHaveAttribute('aria-hidden', 'true');
    expect(await axeViolations(container)).toEqual([]);
  });

  it('hands its `<nav>` to an object or a function ref', () => {
    const object = createRef<HTMLElement>();
    const { rerender, unmount } = render(<Rail ref={object} />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(object.current).toBe(nav);
    const seen: (HTMLElement | null)[] = [];
    // The expanded rail measures its labels, and a new function on each render is no reason to
    // measure them again.
    const measured = vi.spyOn(document, 'createRange');
    const items = <NavigationRailItem icon={<Icon id="inbox" />}>Inbox</NavigationRailItem>;
    const rail = () => (
      <Rail expanded ref={(element: HTMLElement | null) => void seen.push(element)}>
        {items}
      </Rail>
    );
    rerender(rail());
    expect(object.current).toBe(null);
    expect(seen.at(-1)).toBe(nav);
    const before = measured.mock.calls.length;
    expect(before).toBeGreaterThan(0);
    rerender(rail());
    expect(seen.at(-1)).toBe(nav);
    expect(measured).toHaveBeenCalledTimes(before);
    unmount();
    expect(seen.at(-1)).toBe(null);
    measured.mockRestore();
  });

  it('expands from its header, moving labels beside the icons', async () => {
    const onExpandedChange = vi.fn();
    render(<Rail onExpandedChange={onExpandedChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Expand' }));
    expect(onExpandedChange).toHaveBeenCalledWith(true);
    const nav = screen.getByRole('navigation');
    expect(nav).toHaveAttribute('data-expanded', 'true');
    // jsdom measures 0px labels, so the width is the 220px minimum.
    expect(nav).toHaveStyle({ '--m3-rail-width': '220px' });
    const label = screen.getByText('Inbox');
    expect(label).toHaveClass('text-label-large', 'starting:opacity-0');
    expect(label.parentElement).toHaveClass('gap-[8px]', 'ps-[16px]');
    // The item inset puts the icon on the collapsed rail's centre line.
    expect(screen.getByRole('link', { name: 'Inbox' })).toHaveClass('px-(--m3-rail-item-inset)');
    expect(screen.getByRole('button', { name: 'Collapse' })).toBeInTheDocument();
  });

  it('keeps labels on one line while it widens, then lets them wrap', async () => {
    let finishWidth = () => {};
    // jsdom has no Web Animations: a running width transition stands in for the spring.
    Object.defineProperty(HTMLElement.prototype, 'getAnimations', {
      configurable: true,
      value(this: HTMLElement) {
        if (this.tagName !== 'NAV' || !this.hasAttribute('data-expanded')) return [];
        finishWidth = () => {
          const event = new Event('transitionend') as TransitionEvent;
          Object.defineProperty(event, 'propertyName', { value: 'width' });
          this.dispatchEvent(event);
        };
        return [{ transitionProperty: 'width' }];
      },
    });
    render(<Rail />);
    const nav = screen.getByRole('navigation');
    expect(nav).toHaveClass('[&[data-widening]_[data-nav-label]]:text-nowrap');
    expect(nav).not.toHaveAttribute('data-widening');
    await userEvent.click(screen.getByRole('button', { name: 'Expand' }));
    expect(nav).toHaveAttribute('data-widening', 'true');
    act(() => finishWidth());
    expect(nav).not.toHaveAttribute('data-widening');
    await userEvent.click(screen.getByRole('button', { name: 'Collapse' }));
    expect(nav).not.toHaveAttribute('data-widening');
    Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations');
  });

  it('doesn’t hold labels on one line when the width doesn’t animate', async () => {
    render(<Rail />);
    await userEvent.click(screen.getByRole('button', { name: 'Expand' }));
    // jsdom runs no transitions (as under reduced motion).
    expect(screen.getByRole('navigation')).not.toHaveAttribute('data-widening');
  });

  it('keeps its header on the icon line in both states', async () => {
    render(<Rail />);
    const header = () => screen.getByRole('button', { name: /Expand|Collapse/ }).parentElement!;
    const anchored = ['grid-cols-[56px]', 'justify-items-center-safe', 'ps-(--m3-rail-item-inset)'];
    expect(header()).toHaveClass(...anchored);
    expect(header()).not.toHaveClass('items-center');
    await userEvent.click(screen.getByRole('button', { name: 'Expand' }));
    expect(header()).toHaveClass(...anchored);
  });

  it('derives its insets from --m3-rail-collapsed-width', () => {
    render(<Rail />);
    expect(screen.getByRole('navigation')).toHaveClass(
      '[--m3-rail-item-inset:calc((var(--m3-rail-collapsed-width)_-_56px)/2)]',
    );
  });

  it('gives the modal sheet the collapsed width set on the rail', async () => {
    function Modal() {
      const [expanded, setExpanded] = useState(false);
      return (
        <Rail
          modal
          expanded={expanded}
          onExpandedChange={setExpanded}
          style={{ '--m3-rail-collapsed-width': '80px' } as React.CSSProperties}
        />
      );
    }
    render(<Modal />);
    await userEvent.click(screen.getByRole('button', { name: 'Expand' }));
    const sheet = screen.getByRole('dialog', { name: 'Main' });
    expect(sheet.style.getPropertyValue('--m3-rail-collapsed-width')).toBe('80px');
    expect(sheet).toHaveClass('motion-safe:starting:w-(--m3-rail-collapsed-width)');
  });

  it('expands the expanded rail’s pill from the centre of the icon', async () => {
    function Selectable() {
      const [current, setCurrent] = useState('inbox');
      return (
        <NavigationRail aria-label="Main" expanded>
          {['inbox', 'sent'].map((id) => (
            <NavigationRailItem
              key={id}
              icon={<Icon id={id} />}
              current={current === id}
              onPress={() => setCurrent(id)}
            >
              {id}
            </NavigationRailItem>
          ))}
        </NavigationRail>
      );
    }
    render(<Selectable />);
    const sent = screen.getByRole('button', { name: 'sent' });
    const pill = sent.querySelector('[data-slot="indicator"]')!;
    // Collapsed to the icon's centre (16px padding + 12px) until current, then it opens and
    // fades in on the default spatial spring; nothing slides between items.
    expect(pill).toHaveClass(
      '[clip-path:inset(0_calc(100%_-_28px)_0_28px_round_9999px)]',
      'group-data-current/nav:[clip-path:inset(0_0_round_9999px)]',
      '[transition-property:clip-path,opacity]',
      '[transition-duration:var(--md-sys-motion-spring-spatial-default-duration)]',
    );
    await userEvent.click(sent);
    expect(sent).toHaveAttribute('data-current', 'true');
    expect(animate).not.toHaveBeenCalled();
  });

  it('hugs the expanded pill to its content, with the whole row as the target', () => {
    render(<Rail expanded />);
    const inbox = screen.getByRole('link', { name: 'Inbox' });
    expect(inbox).toHaveClass('w-full', 'justify-items-start');
    expect(inbox).not.toHaveClass('justify-items-stretch');
    expect(inbox.firstElementChild).toHaveClass('min-h-[56px]', 'max-w-full');
  });

  it('can still stretch an item’s pill across the row', () => {
    render(
      <NavigationRail aria-label="Main" expanded>
        <NavigationRailItem
          icon={<Icon id="inbox" />}
          classNames={{ root: 'justify-items-stretch' }}
        >
          Inbox
        </NavigationRailItem>
      </NavigationRail>,
    );
    const inbox = screen.getByRole('button', { name: 'Inbox' });
    expect(inbox).toHaveClass('justify-items-stretch');
    expect(inbox).not.toHaveClass('justify-items-start');
  });

  it('grows the collapsed pill from its centre', async () => {
    function Selectable() {
      const [current, setCurrent] = useState('inbox');
      return (
        <NavigationRail aria-label="Main">
          {['inbox', 'sent'].map((id) => (
            <NavigationRailItem
              key={id}
              icon={<Icon id={id} />}
              current={current === id}
              onPress={() => setCurrent(id)}
            >
              {id}
            </NavigationRailItem>
          ))}
        </NavigationRail>
      );
    }
    render(<Selectable />);
    await userEvent.click(screen.getByRole('button', { name: 'sent' }));
    expect(animate).not.toHaveBeenCalled();
    const pill = screen
      .getByRole('button', { name: 'sent' })
      .querySelector('[data-slot="indicator"]')!;
    expect(pill).toHaveClass('[transition-property:clip-path,opacity]');
  });

  it('can be controlled', () => {
    render(<Rail expanded />);
    expect(screen.getByRole('navigation')).toHaveAttribute('data-expanded', 'true');
  });

  it('opens a modal sheet that closes on Escape and after navigating', async () => {
    const onNavigate = vi.fn();
    function Modal() {
      const [expanded, setExpanded] = useState(false);
      return (
        <Rail modal expanded={expanded} onExpandedChange={setExpanded} onNavigate={onNavigate} />
      );
    }
    const { container } = render(<Modal />);
    await userEvent.click(screen.getByRole('button', { name: 'Expand' }));
    const sheet = screen.getByRole('dialog', { name: 'Main' });
    expect(sheet).toHaveAttribute('data-tokens', 'md-comp-nav-rail');
    expect(sheet).toHaveAttribute('data-modal');
    expect(sheet).toHaveClass(
      'bg-[var(--_md-comp-nav-rail-expanded-modal-container-color)]',
      'shadow-elevation-2',
      'rounded-e-[var(--_md-comp-nav-rail-expanded-modal-container-shape)]',
    );
    expect(within(sheet).getByRole('link', { name: 'Inbox' })).toBeInTheDocument();
    // The in-flow rail stays collapsed.
    expect(container.querySelector('nav')).not.toHaveAttribute('data-expanded');

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), { timeout: 1500 });

    await userEvent.click(screen.getByRole('button', { name: 'Expand' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sent' }));
    expect(onNavigate).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), { timeout: 1500 });
  });

  it('keeps the modal sheet until its own exit motion ends, not the scrim’s fade', async () => {
    const end = (el: Element, propertyName: string) => {
      const event = new Event('transitionend', { bubbles: true }) as TransitionEvent;
      Object.defineProperty(event, 'propertyName', { value: propertyName });
      act(() => {
        el.dispatchEvent(event);
      });
    };
    function Modal() {
      const [expanded, setExpanded] = useState(true);
      return <Rail modal expanded={expanded} onExpandedChange={setExpanded} />;
    }
    render(<Modal />);
    const sheet = screen.getByRole('dialog', { name: 'Main' });
    await userEvent.keyboard('{Escape}');
    expect(sheet).toHaveAttribute('data-exiting');
    const scrim = sheet.previousElementSibling!;
    expect(scrim).toHaveAttribute('data-exiting');
    // The scrim's shorter fade ends first: the sheet is still shrinking back.
    end(scrim, 'opacity');
    expect(screen.getByRole('dialog', { name: 'Main' })).toBe(sheet);
    end(sheet, 'width');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('fades the modal scrim in and out on the default effects spring (Compose)', () => {
    const scrim = navigationRailStyles().scrim();
    expect(scrim).toContain(
      '[transition-duration:var(--md-sys-motion-spring-effects-default-duration)]',
    );
    expect(scrim).not.toContain('effects-fast');
  });

  it('slides the hidden rail’s modal sheet in on the default spatial spring (Compose)', () => {
    const sheet = navigationRailStyles({ sheetEntry: 'slide' }).sheet();
    expect(sheet).toContain(
      '[transition-duration:var(--md-sys-motion-spring-spatial-default-duration)]',
    );
    expect(sheet).not.toContain('spatial-fast');
    expect(navigationRailStyles({ sheetEntry: 'grow' }).sheet()).toContain(
      '[transition-duration:var(--md-sys-motion-spring-spatial-fast-duration)]',
    );
  });

  it('lets classNames.body replace the top inset', () => {
    render(<Rail classNames={{ body: 'pt-2' }} />);
    const body = screen.getByRole('navigation').firstElementChild!;
    expect(body).toHaveClass('pt-2');
    expect(body).not.toHaveClass('pt-[44px]');
  });

  it('keeps the collapsed rail in the page below a window size with hideOnCollapse="compact"', () => {
    const { container } = render(<Rail modal hideOnCollapse="compact" />);
    expect(container.querySelector('nav')).toHaveClass('max-medium:hidden');
  });

  it('is positioned, so a column placed against it escapes its scrolling, and a consumer position wins', () => {
    const { container, rerender } = render(<Rail />);
    expect(container.querySelector('nav')).toHaveClass('relative');
    rerender(<Rail className="fixed" />);
    expect(container.querySelector('nav')).toHaveClass('fixed');
    expect(container.querySelector('nav')).not.toHaveClass('relative');
  });

  it('lets an explicit aria-current win over a selected item', () => {
    render(
      <NavigationRail aria-label="Main">
        <NavigationRailItem href="/a" icon={<span />} current aria-current="false">
          A group
        </NavigationRailItem>
      </NavigationRail>,
    );
    const link = screen.getByRole('link', { name: 'A group' });
    expect(link).toHaveAttribute('aria-current', 'false');
    expect(link).toHaveAttribute('data-current');
  });

  it('tells a custom destination about the rail around it', async () => {
    const seen: NavigationRailState[] = [];
    function Destination() {
      seen.push(useNavigationRail());
      return null;
    }
    const { rerender } = render(
      <NavigationRail aria-label="Main">
        <Destination />
      </NavigationRail>,
    );
    expect(seen.at(-1)).toMatchObject({ expanded: false, modal: false });
    seen.length = 0;
    rerender(
      <NavigationRail aria-label="Main" modal hideOnCollapse expanded>
        <Destination />
      </NavigationRail>,
    );
    await waitFor(() => expect(seen.at(-1)).toMatchObject({ expanded: true, modal: true }));
  });

  it('refuses useNavigationRail outside a rail', () => {
    function Destination() {
      useNavigationRail();
      return null;
    }
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Destination />)).toThrow(/inside a NavigationRail/);
    spy.mockRestore();
  });

  it('hides the collapsed rail with hideOnCollapse', () => {
    render(<Rail modal hideOnCollapse />);
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('wraps long labels between words, never breaks a word bare, and keeps the weight of the current one', () => {
    const { rerender } = render(<Rail />);
    const label = screen.getByText('Inbox');
    // Lines break between words or at a hyphenation point; a word still wider than the item
    // ends its line with an ellipsis instead of breaking bare.
    expect(label).toHaveClass(
      'text-balance',
      'hyphens-auto',
      'wrap-normal',
      'overflow-hidden',
      'text-ellipsis',
    );
    expect(label.className).not.toMatch(/truncate|wrap-break-word|wrap-anywhere|break-all/);
    expect(label.className).not.toContain('emphasized');
    rerender(<Rail expanded />);
    expect(screen.getByText('Inbox').className).not.toContain('emphasized');
    // The expanded pill grows taller with a wrapped label.
    expect(screen.getByRole('link', { name: 'Inbox' }).firstElementChild).not.toHaveClass(
      'h-[56px]',
    );
  });

  it('measures expanded labels on one line', () => {
    let seen = '';
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      if (this.hasAttribute('data-nav-label')) seen = this.style.whiteSpace;
      return this.hasAttribute('data-nav-label') && this.style.whiteSpace === 'nowrap' ? 200 : 0;
    });
    render(<Rail expanded />);
    // 200px + 104px of chrome.
    expect(screen.getByRole('navigation')).toHaveStyle({ '--m3-rail-width': '304px' });
    expect(seen).toBe('nowrap');
    expect(screen.getByText('Inbox').style.whiteSpace).toBe('');
    vi.restoreAllMocks();
  });

  it('renders expanded where a Range has no layout, as in some test environments', () => {
    const measure = Range.prototype.getBoundingClientRect;
    // @ts-expect-error -- removed, as jsdom leaves it out.
    delete Range.prototype.getBoundingClientRect;
    try {
      expect(() => render(<Rail expanded />)).not.toThrow();
    } finally {
      Range.prototype.getBoundingClientRect = measure;
    }
  });

  it('measures a label to the fraction of a pixel, rounding up', () => {
    // 199.3px of text, which `scrollWidth` rounds down to 199.
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(199);
    vi.spyOn(Range.prototype, 'getBoundingClientRect').mockReturnValue({ width: 199.3 } as DOMRect);
    render(<Rail expanded />);
    expect(screen.getByRole('navigation')).toHaveStyle({ '--m3-rail-width': '304px' });
    vi.restoreAllMocks();
  });

  it('centres its items with itemAlign, keeping the header at the top', () => {
    render(<Rail itemAlign="center" />);
    const items = screen.getByRole('link', { name: 'Inbox' }).parentElement!;
    expect(items).toHaveAttribute('data-item-align', 'center');
    expect(items).toHaveClass('my-auto');
    expect(screen.getByRole('button', { name: 'Expand' }).parentElement).not.toHaveClass('my-auto');
  });

  it('draws a divider on its content edge', () => {
    const { rerender } = render(<Rail />);
    expect(screen.getByRole('navigation')).not.toHaveClass('border-e');
    rerender(<Rail divider />);
    expect(screen.getByRole('navigation')).toHaveClass('border-e', 'border-outline-variant');
  });

  it('moves focus between items with the arrow keys without changing the selection', async () => {
    const onNavigate = vi.fn();
    render(<Rail onNavigate={onNavigate} />);
    const inbox = screen.getByRole('link', { name: 'Inbox' });
    const sent = screen.getByRole('button', { name: 'Sent' });
    // Tab moves from the header to the items.
    await userEvent.tab();
    await userEvent.tab();
    expect(inbox).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(sent).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(inbox).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(sent).toHaveFocus();
    await userEvent.keyboard('{Home}');
    expect(inbox).toHaveFocus();
    await userEvent.keyboard('{End}');
    expect(sent).toHaveFocus();
    expect(onNavigate).not.toHaveBeenCalled();
    expect(inbox).toHaveAttribute('aria-current', 'page');
  });

  it('focuses the modal sheet’s first interactive element when it opens', async () => {
    function Modal() {
      const [expanded, setExpanded] = useState(false);
      return <Rail modal expanded={expanded} onExpandedChange={setExpanded} />;
    }
    render(<Modal />);
    await userEvent.click(screen.getByRole('button', { name: 'Expand' }));
    const sheet = screen.getByRole('dialog', { name: 'Main' });
    // The header's menu button comes first.
    await waitFor(() =>
      expect(within(sheet).getByRole('button', { name: 'Collapse' })).toHaveFocus(),
    );
  });

  it('focuses the first element that shows as the modal sheet opens', async () => {
    // jsdom has no layout: the header's button is `display: none`, as from a responsive class.
    Object.defineProperty(HTMLElement.prototype, 'checkVisibility', {
      configurable: true,
      value(this: HTMLElement) {
        return this.textContent !== 'Collapse';
      },
    });
    try {
      render(<Rail modal defaultExpanded />);
      const sheet = screen.getByRole('dialog', { name: 'Main' });
      await waitFor(() => expect(within(sheet).getByRole('link', { name: 'Inbox' })).toHaveFocus());
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, 'checkVisibility');
    }
  });

  it('places badges on the icon collapsed and after the label expanded', async () => {
    function Badged({ expanded }: { expanded?: boolean }) {
      return (
        <NavigationRail aria-label="Main" expanded={expanded}>
          <NavigationRailItem
            icon={<Icon id="inbox" />}
            badge={<Badge>3</Badge>}
            badgeLabel="3 new messages"
          >
            Inbox
          </NavigationRailItem>
          <NavigationRailItem icon={<Icon id="chat" />} badge={<Badge />}>
            Chat
          </NavigationRailItem>
          <NavigationRailItem
            icon={<Icon id="posts" />}
            badge={<Badge labels={{ newNotification: 'New reply' }} />}
          >
            Posts
          </NavigationRailItem>
          <NavigationRailItem icon={<Icon id="sent" />} badge={<Badge>12</Badge>}>
            Sent
          </NavigationRailItem>
        </NavigationRail>
      );
    }
    const { container, rerender } = render(<Badged />);
    const inbox = screen.getByRole('button', { name: 'Inbox' });
    expect(inbox).toHaveAccessibleDescription('3 new messages');
    // Collapsed: the badge hangs from the icon, inside the hidden icon.
    expect(within(inbox).getByText('3').closest('[aria-hidden="true"]')).toHaveClass('size-[24px]');
    // A small badge reads "New notification" (M3: "Non-counting badges will simply announce
    // New notification"), in the badge's own words when it has them; a count reads itself.
    expect(screen.getByRole('button', { name: 'Chat' })).toHaveAccessibleDescription(
      'New notification',
    );
    expect(screen.getByRole('button', { name: 'Posts' })).toHaveAccessibleDescription('New reply');
    expect(screen.getByRole('button', { name: 'Sent' })).toHaveAccessibleDescription('12');
    expect(await axeViolations(container)).toEqual([]);
    rerender(<Badged expanded />);
    const badge = within(screen.getByRole('button', { name: 'Inbox' }))
      .getByText('3')
      .closest('[data-size]')!;
    expect(badge.parentElement).toHaveClass('-ms-[4px]');
    expect(badge.parentElement!.previousElementSibling).toHaveTextContent('Inbox');
  });

  it('calls onReselect when the current item is pressed again', async () => {
    const onReselect = vi.fn();
    render(
      <NavigationRail aria-label="Main">
        <NavigationRailItem icon={<Icon id="inbox" />} current onReselect={onReselect}>
          Inbox
        </NavigationRailItem>
        <NavigationRailItem icon={<Icon id="sent" />} onReselect={onReselect}>
          Sent
        </NavigationRailItem>
      </NavigationRail>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Sent' }));
    expect(onReselect).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Inbox' }));
    expect(onReselect).toHaveBeenCalledOnce();
  });

  it('requires items inside a rail', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() =>
      render(<NavigationRailItem icon={<Icon id="x" />}>Lost</NavigationRailItem>),
    ).toThrow(/inside a NavigationRail/);
  });
});

describe('Navigation items under a LabelsProvider', () => {
  it("describes a small badge in the provider's words, and the badge's own above them", () => {
    render(
      <LabelsProvider labels={{ Badge: { newNotification: 'Neue Benachrichtigung' } }}>
        <NavigationBar aria-label="Main">
          <NavigationBarItem icon={<Icon id="chat" />} badge={<Badge />}>
            Chat
          </NavigationBarItem>
          <NavigationBarItem
            icon={<Icon id="posts" />}
            badge={<Badge labels={{ newNotification: 'Neue Antwort' }} />}
          >
            Posts
          </NavigationBarItem>
        </NavigationBar>
      </LabelsProvider>,
    );
    expect(screen.getByRole('button', { name: 'Chat' })).toHaveAccessibleDescription(
      'Neue Benachrichtigung',
    );
    expect(screen.getByRole('button', { name: 'Posts' })).toHaveAccessibleDescription(
      'Neue Antwort',
    );
  });
});

describe('NavigationRail indicatorMotion="slide"', () => {
  /** jsdom has no layout: each item's pill sits 56px below the one before. */
  function layOut(boxes: Record<string, { top: number; width: number }>) {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const box = boxes[this.closest('a, button')?.textContent ?? ''] ?? { top: 0, width: 0 };
      return DOMRect.fromRect({ x: 0, y: box.top, width: box.width, height: 56 });
    });
  }

  function SlideRail({
    names = ['Inbox', 'Sent'],
    ...props
  }: Partial<NavigationRailProps> & { names?: string[] }) {
    const [current, setCurrent] = useState(names[0]);
    return (
      <NavigationRail aria-label="Main" indicatorMotion="slide" {...(props as object)}>
        {names.map((name) => (
          <NavigationRailItem
            key={name}
            icon={<Icon id={name} />}
            current={current === name}
            onPress={() => setCurrent(name)}
          >
            {name}
          </NavigationRailItem>
        ))}
      </NavigationRail>
    );
  }

  const pillOf = (item: HTMLElement) => item.querySelector<HTMLElement>('[data-slot="indicator"]')!;

  afterEach(() => {
    vi.mocked(animate).mockReset();
    vi.mocked(useReducedMotion).mockReturnValue(false);
    vi.restoreAllMocks();
  });

  it('slides the expanded pill from the previous current item on the fast spatial spring', async () => {
    layOut({ Inbox: { top: 0, width: 110 }, Sent: { top: 56, width: 110 } });
    const { container } = render(<SlideRail expanded />);
    // Nothing slides on the first render.
    expect(animate).not.toHaveBeenCalled();
    const sent = screen.getByRole('button', { name: 'Sent' });
    const pill = pillOf(sent);
    // Whole while current, with no clip or fade to run: Motion moves it.
    expect(pill).toHaveClass(
      'group-data-current/nav:[clip-path:inset(0_0_round_9999px)]',
      '[transition-property:none]',
    );
    expect(pill).not.toHaveClass('[transition-property:clip-path,opacity]');
    await userEvent.click(sent);
    // Sent's pill starts at Inbox's, 56px up, and springs home; the old pill goes at once.
    expect(animate).toHaveBeenCalledExactlyOnceWith(
      pill,
      { y: [-56, 0] },
      expect.objectContaining({ type: 'spring' }),
    );
    expect(pill.style.transform).toBe('translateY(-56px)');
    expect(pillOf(screen.getByRole('button', { name: 'Inbox' }))).toHaveClass(
      '[transition-property:none]',
    );
    // Labels and icons sit above every pill in the isolated list.
    expect(sent.querySelector('.z-\\[1\\]')).not.toBeNull();
    expect(screen.getByRole('navigation').querySelector('.isolate')).not.toBeNull();
    expect(await axeViolations(container)).toEqual([]);
  });

  it('changes the pill’s width on the way between labels of different lengths', async () => {
    layOut({ Inbox: { top: 0, width: 110 }, 'Sent mail': { top: 56, width: 140 } });
    vi.mocked(animate).mockReturnValue(Promise.resolve() as unknown as ReturnType<typeof animate>);
    render(<SlideRail expanded names={['Inbox', 'Sent mail']} />);
    const sent = screen.getByRole('button', { name: 'Sent mail' });
    const pill = pillOf(sent);
    await userEvent.click(sent);
    expect(animate).toHaveBeenCalledExactlyOnceWith(
      pill,
      { y: [-56, 0], width: [110, 140] },
      expect.objectContaining({ type: 'spring' }),
    );
    // Once settled, the pill sizes itself to its content again.
    await waitFor(() => expect(pill.style.width).toBe(''));
  });

  it('slides in the modal expanded rail too', async () => {
    layOut({ Inbox: { top: 0, width: 110 }, Sent: { top: 56, width: 110 } });
    render(<SlideRail modal expanded />);
    const sheet = screen.getByRole('dialog');
    const sent = within(sheet).getByRole('button', { name: 'Sent' });
    await userEvent.click(sent);
    expect(animate).toHaveBeenCalledExactlyOnceWith(
      pillOf(sent),
      { y: [-56, 0] },
      expect.objectContaining({ type: 'spring' }),
    );
  });

  it('keeps the centre expand in the collapsed rail', async () => {
    render(<SlideRail />);
    const sent = screen.getByRole('button', { name: 'Sent' });
    expect(pillOf(sent)).toHaveClass(
      '[clip-path:inset(0_50%_round_9999px)]',
      '[transition-property:clip-path,opacity]',
    );
    expect(screen.getByRole('navigation').querySelector('.isolate')).toBeNull();
    await userEvent.click(sent);
    expect(animate).not.toHaveBeenCalled();
  });

  it('fades the pill in place under reduced motion', async () => {
    vi.mocked(useReducedMotion).mockReturnValue(true);
    layOut({ Inbox: { top: 0, width: 110 }, Sent: { top: 56, width: 110 } });
    render(<SlideRail expanded />);
    const sent = screen.getByRole('button', { name: 'Sent' });
    expect(pillOf(sent)).toHaveClass('motion-reduce:[transition-property:opacity]');
    await userEvent.click(sent);
    expect(sent).toHaveAttribute('data-current', 'true');
    expect(animate).not.toHaveBeenCalled();
    expect(pillOf(sent).style.transform).toBe('');
  });
});

describe('NavigationBar', () => {
  // A test that fails part-way leaves the window scrolled and its mocks in place: the next
  // one starts from the top either way.
  afterEach(() => {
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
    vi.restoreAllMocks();
  });

  function Bar(props: Partial<React.ComponentProps<typeof NavigationBar>>) {
    return (
      <NavigationBar aria-label="Main" {...(props as object)}>
        <NavigationBarItem
          href="/"
          icon={<Icon id="home" />}
          currentIcon={<Icon id="home-filled" />}
          current
        >
          Home
        </NavigationBarItem>
        <NavigationBarItem href="/search" icon={<Icon id="search" />}>
          Search
        </NavigationBarItem>
        <NavigationBarItem href="/library" icon={<Icon id="library" />}>
          Library
        </NavigationBarItem>
        <NavigationBarItem href="/you" icon={<Icon id="you" />}>
          You
        </NavigationBarItem>
      </NavigationBar>
    );
  }

  it('warns once in development outside 3 to 5 destinations', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <NavigationBar aria-label="Two">
        <NavigationBarItem icon={<Icon id="a" />}>Home</NavigationBarItem>
        <NavigationBarItem icon={<Icon id="b" />}>Search</NavigationBarItem>
      </NavigationBar>,
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('3 to 5 destinations'));
    warn.mockClear();
    render(<Bar />);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('shares the width equally with stacked items', async () => {
    const { container } = render(<Bar />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(nav).toHaveAttribute('data-tokens', 'md-comp-nav-bar');
    expect(nav).toHaveClass('min-h-[64px]', 'bg-[var(--_md-comp-nav-bar-container-color)]');
    const home = screen.getByRole('link', { name: 'Home' });
    expect(home).toHaveClass('flex-1', 'py-[6px]');
    expect(home).toHaveAttribute('aria-current', 'page');
    // The outline and filled icons share a cell and cross-fade; the selected one shows.
    expect(screen.getByTestId('home-filled').parentElement).toHaveAttribute('data-shown', 'true');
    expect(screen.getByTestId('home').parentElement).not.toHaveAttribute('data-shown');
    expect(screen.getByTestId('home').parentElement).toHaveClass('col-start-1', 'row-start-1');
    expect(await axeViolations(container)).toEqual([]);
  });

  it('puts icons beside labels in 40px pills, centred and sized to their content', () => {
    render(<Bar iconPlacement="start" />);
    const label = screen.getByText('Search');
    expect(label).toHaveClass('text-label-medium');
    expect(label.parentElement).toHaveClass('gap-[4px]', 'ps-[16px]');
    expect(label.parentElement!.parentElement).toHaveClass('min-h-[40px]');
    const nav = screen.getByRole('navigation');
    expect(nav).toHaveClass('justify-center');
    // No side padding: the extra space goes to the bar's ends.
    expect(nav.style.paddingInline).toBe('');
    const search = screen.getByRole('link', { name: 'Search' });
    expect(search).toHaveClass('flex-initial');
    expect(search).not.toHaveClass('flex-1');
  });

  it('stacks inline items when their labels don’t fit on one line side by side', () => {
    let barWidth = 300;
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.tagName === 'NAV' ? barWidth : 0;
    });
    // Each label is 60px on one line: 4 × (60 + 68px of item chrome) = 512px.
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.hasAttribute('data-nav-label') ? 60 : 0;
    });
    const { rerender } = render(<Bar iconPlacement="start" />);
    const nav = screen.getByRole('navigation');
    expect(nav).toHaveAttribute('data-stacked', 'true');
    expect(screen.getByRole('link', { name: 'Search' })).toHaveAttribute('data-layout', 'bar-top');
    expect(screen.getByRole('link', { name: 'Search' })).toHaveClass('flex-1');
    barWidth = 600;
    rerender(<Bar iconPlacement="start" key="wide" />);
    expect(screen.getByRole('navigation')).not.toHaveAttribute('data-stacked');
    expect(screen.getByRole('link', { name: 'Search' })).toHaveAttribute(
      'data-layout',
      'bar-start',
    );
    vi.restoreAllMocks();
  });

  it('stretches items to the bar height, so the whole bar is the touch target', () => {
    const { rerender } = render(<Bar />);
    const home = () => screen.getByRole('link', { name: 'Home' });
    expect(home()).toHaveClass('self-stretch', 'content-start');
    expect(home()).not.toHaveClass('h-full');
    rerender(<Bar iconPlacement="start" />);
    expect(home()).toHaveClass('self-stretch', 'content-center');
    expect(home()).not.toHaveClass('h-full');
  });

  it('ripples through the pill from the press point', async () => {
    render(<Bar />);
    const search = screen.getByRole('link', { name: 'Search' });
    const stateLayer = search.querySelector<HTMLElement>('.state-layer')!;
    expect(stateLayer.parentElement).toHaveClass('rounded-full');
    expect(stateLayer).toHaveClass(
      '[--m3-state-layer-color:var(--md-sys-color-on-secondary-container)]',
    );
    vi.spyOn(stateLayer, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ x: 100, y: 10, width: 56, height: 32 }),
    );
    fireEvent.pointerDown(search, { button: 0, clientX: 110, clientY: 20, pointerId: 1 });
    expect(stateLayer).toHaveAttribute('data-rippling', 'true');
    // The origin is in the pill's own box, not the item's.
    expect(stateLayer.style.getPropertyValue('--m3-ripple-origin-x')).toBe('10px');
    expect(stateLayer.style.getPropertyValue('--m3-ripple-origin-y')).toBe('10px');
    fireEvent.pointerUp(search, { button: 0, clientX: 110, clientY: 20, pointerId: 1 });
    await waitFor(() => expect(stateLayer).not.toHaveAttribute('data-rippling'));
  });

  it('can still share the width equally with icons beside labels', () => {
    render(<Bar iconPlacement="start" arrangement="equal" />);
    expect(screen.getByRole('link', { name: 'Search' })).toHaveClass('flex-1');
  });

  it('wraps labels and keeps the weight of the current one', () => {
    render(<Bar />);
    const label = screen.getByText('Home');
    expect(label).toHaveClass(
      'text-balance',
      'hyphens-auto',
      'wrap-normal',
      'overflow-hidden',
      'text-ellipsis',
    );
    expect(label.className).not.toContain('emphasized');
    expect(label.className).not.toMatch(/truncate|wrap-break-word|wrap-anywhere|break-all/);
    // An ellipsis is only painted: the text stays whole, so the name is the full label.
    expect(screen.getByRole('link', { name: 'Home' })).toContainElement(label);
    expect(screen.getByRole('navigation')).toHaveClass('min-h-[64px]');
  });

  it('moves focus along the bar with the arrow keys, mirrored right to left', async () => {
    const { rerender } = render(<Bar />);
    const home = screen.getByRole('link', { name: 'Home' });
    const search = screen.getByRole('link', { name: 'Search' });
    const you = screen.getByRole('link', { name: 'You' });
    act(() => home.focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(search).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(you).toHaveFocus();
    rerender(
      <div dir="rtl" style={{ direction: 'rtl' }}>
        <Bar />
      </div>,
    );
    const rtlHome = screen.getByRole('link', { name: 'Home' });
    act(() => rtlHome.focus());
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByRole('link', { name: 'Search' })).toHaveFocus();
  });

  it('skips a hidden item with the arrow keys, Home and End', async () => {
    render(<Bar />);
    const [home, search, library, you] = ['Home', 'Search', 'Library', 'You'].map((name) =>
      screen.getByRole('link', { name }),
    ) as [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
    // jsdom has no layout: `display: none`, as from a responsive class.
    search.checkVisibility = () => false;
    act(() => home.focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(library).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(home).toHaveFocus();
    you.checkVisibility = () => false;
    await userEvent.keyboard('{End}');
    expect(library).toHaveFocus();
  });

  it('hides on scroll down and returns on scroll up', () => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 0;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(64);
    render(<Bar scrollBehavior="hide-on-scroll" />);
    const nav = screen.getByRole('navigation');
    expect(nav).toHaveClass('sticky', 'bottom-(--m3-nav-bar-offset)');
    expect(nav.style.getPropertyValue('--m3-nav-bar-offset')).toBe('0px');
    const scrollTo = (y: number) => {
      Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
      fireEvent.scroll(window);
    };
    scrollTo(40);
    expect(nav.style.getPropertyValue('--m3-nav-bar-offset')).toBe('-40px');
    scrollTo(200);
    expect(nav.style.getPropertyValue('--m3-nav-bar-offset')).toBe('-64px');
    // Fully hidden, it leaves the Tab order and the accessibility tree.
    expect(nav).toHaveAttribute('inert');
    scrollTo(180);
    expect(nav.style.getPropertyValue('--m3-nav-bar-offset')).toBe('-44px');
    expect(nav).not.toHaveAttribute('inert');
    // Keyboard focus on an item brings the bar back and keeps it there while scrolling. The
    // test DOM guesses `:focus-visible` from the events it has seen, differently from one
    // version to the next, so the focused element is said to show its focus outright.
    const matches = Element.prototype.matches;
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector) {
      return selector === ':focus-visible'
        ? this === document.activeElement
        : matches.call(this, selector);
    });
    fireEvent.keyDown(document.body, { key: 'Tab' });
    act(() => screen.getByRole('link', { name: 'Home' }).focus());
    expect(nav.style.getPropertyValue('--m3-nav-bar-offset')).toBe('0px');
    scrollTo(400);
    expect(nav.style.getPropertyValue('--m3-nav-bar-offset')).toBe('0px');
    expect(nav).not.toHaveAttribute('inert');
    scrollTo(0);
    vi.restoreAllMocks();
  });

  it('settles shown or hidden when the scroll ends part-way', () => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 0;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(64);
    render(<Bar scrollBehavior="hide-on-scroll" />);
    const nav = screen.getByRole('navigation');
    expect(nav).toHaveClass('data-settling:[transition-property:bottom]');
    const scrollTo = (y: number) => {
      Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
      fireEvent.scroll(window);
    };
    const offset = () => nav.style.getPropertyValue('--m3-nav-bar-offset');
    scrollTo(20);
    expect(offset()).toBe('-20px');
    fireEvent(window, new Event('scrollend'));
    // Nearer shown: it eases back, and stays reachable.
    expect(offset()).toBe('0px');
    expect(nav).toHaveAttribute('data-settling');
    scrollTo(60);
    expect(nav).not.toHaveAttribute('data-settling');
    expect(offset()).toBe('-40px');
    fireEvent(window, new Event('scrollend'));
    expect(offset()).toBe('-64px');
    expect(nav).toHaveAttribute('inert');
    scrollTo(0);
    vi.restoreAllMocks();
  });

  // `scrollend` can come in the frame of the last scroll event, before its update: the
  // bar settled from the old offset, then rested part-hidden (2026-10-17).
  it('settles after an instant scroll whose end comes before its frame', () => {
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
      frames[id - 1] = () => {};
    });
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(64);
    render(<Bar scrollBehavior="hide-on-scroll" />);
    const nav = screen.getByRole('navigation');
    Object.defineProperty(window, 'scrollY', { value: 24, configurable: true });
    fireEvent.scroll(window);
    fireEvent(window, new Event('scrollend'));
    frames.splice(0).forEach((callback) => callback(0));
    expect(nav.style.getPropertyValue('--m3-nav-bar-offset')).toBe('0px');
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
    vi.restoreAllMocks();
  });

  it('follows a scroll container that mounts later, or is replaced by another', () => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 0;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(64);
    function Mail({ list }: { list?: string }) {
      const scrollRef = useRef<HTMLElement>(null);
      return (
        <>
          {list && <section key={list} aria-label={list} ref={scrollRef} />}
          <Bar scrollBehavior="hide-on-scroll" scrollRef={scrollRef} />
        </>
      );
    }
    const scrollList = (name: string, y: number) => {
      const list = screen.getByRole('region', { name });
      list.scrollTop = y;
      fireEvent.scroll(list);
    };
    const { rerender } = render(<Mail />);
    const nav = screen.getByRole('navigation');
    rerender(<Mail list="Inbox" />);
    scrollList('Inbox', 200);
    expect(nav.style.getPropertyValue('--m3-nav-bar-offset')).toBe('-64px');
    rerender(<Mail list="Sent" />);
    expect(nav.style.getPropertyValue('--m3-nav-bar-offset')).toBe('0px');
    expect(nav).not.toHaveAttribute('inert');
    scrollList('Sent', 40);
    expect(nav.style.getPropertyValue('--m3-nav-bar-offset')).toBe('-40px');
    vi.restoreAllMocks();
  });

  it('isn’t made inert while focus from a press is in it, so focus never drops', () => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 0;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(64);
    render(
      <>
        <Bar scrollBehavior="hide-on-scroll" />
        <button type="button">Elsewhere</button>
      </>,
    );
    const nav = screen.getByRole('navigation');
    const scrollTo = (y: number) => {
      Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
      fireEvent.scroll(window);
    };
    // Pointer focus (not focus-visible): the bar still hides, but keeps the focus.
    const matches = Element.prototype.matches;
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (
      this: Element,
      selector: string,
    ) {
      return selector === ':focus-visible' ? false : matches.call(this, selector);
    });
    act(() => screen.getByRole('link', { name: 'Search' }).focus());
    scrollTo(200);
    expect(nav.style.getPropertyValue('--m3-nav-bar-offset')).toBe('-64px');
    expect(nav).not.toHaveAttribute('inert');
    expect(screen.getByRole('link', { name: 'Search' })).toHaveFocus();
    // Once focus leaves, the hidden bar becomes inert.
    act(() => screen.getByRole('button', { name: 'Elsewhere' }).focus());
    expect(nav).toHaveAttribute('inert');
    scrollTo(0);
    vi.restoreAllMocks();
  });

  it('stays pinned by default', () => {
    render(<Bar />);
    const nav = screen.getByRole('navigation');
    expect(nav).not.toHaveClass('sticky');
    expect(nav.style.getPropertyValue('--m3-nav-bar-offset')).toBe('');
  });

  it('centres items within Compose’s side padding', () => {
    render(<Bar arrangement="centered" />);
    // 4 items: (100 − 10 × 7) / 2 = 15%.
    expect(screen.getByRole('navigation')).toHaveStyle({ paddingInline: '15%' });
  });
});

describe('Navigation component tokens', () => {
  it("marks each item with its bar's or rail's tokens and its layout", () => {
    render(
      <>
        <NavigationBar aria-label="Bar" iconPlacement="start">
          <NavigationBarItem icon={<svg />} current>
            Home
          </NavigationBarItem>
        </NavigationBar>
        <NavigationRail aria-label="Rail">
          <NavigationRailItem icon={<svg />}>Inbox</NavigationRailItem>
        </NavigationRail>
      </>,
    );
    const home = screen.getByRole('button', { name: 'Home' });
    expect(home).toHaveAttribute('data-tokens', 'md-comp-nav-bar');
    expect(home).toHaveAttribute('data-layout', 'bar-start');
    expect(home.querySelector('[data-slot="label"]')).toHaveClass(
      'group-data-current/nav:text-[color:var(--_md-comp-nav-bar-item-active-label-text-color)]',
    );
    const inbox = screen.getByRole('button', { name: 'Inbox' });
    expect(inbox).toHaveAttribute('data-tokens', 'md-comp-nav-rail');
    expect(inbox).toHaveAttribute('data-layout', 'rail-top');
    expect(inbox.querySelector('[data-slot="indicator"]')).toHaveClass(
      'bg-[var(--_md-comp-nav-rail-item-active-indicator-color)]',
    );
  });
});

describe('NavItem classNames', () => {
  it('puts the stateLayer slot on the state layer inside the pill', () => {
    render(
      <NavigationBar aria-label="Main">
        <NavigationBarItem
          href="/"
          icon={<Icon id="home" />}
          classNames={{ pill: 'pill-x', stateLayer: 'layer-x' }}
        >
          Home
        </NavigationBarItem>
      </NavigationBar>,
    );
    const layer = document.querySelector('.layer-x')!;
    expect(layer).toHaveAttribute('aria-hidden', 'true');
    expect(layer.parentElement).toHaveClass('pill-x');
  });
});
