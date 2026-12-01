import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import type { Key } from 'react-aria';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../../test/axe';
import { LabelsProvider } from '../labels/LabelsProvider';
import { LIVE_REGION_DELAY } from '../../utils/announce';
import { List, ListItem, ListSection, type ListProps } from './List';
import { useListItemReorder } from './list-reorder';
import type { ReorderMove } from '../../primitives/use-reorder';

const NAMES: Record<string, string> = { alex: 'Alex', sam: 'Sam', priya: 'Priya' };

type TeamProps = Omit<Partial<ListProps>, 'onReorder'> & {
  start?: string[];
  onReorder?: (keys: Key[], move: ReorderMove<Key>) => void;
  trailing?: (key: string) => ReactNode;
};

/** A reorderable list that renders its items in the order it's given back, as an app does. */
function Team({ start = ['alex', 'sam', 'priya'], onReorder, trailing, ...props }: TeamProps) {
  const [order, setOrder] = useState(start);
  return (
    <List
      aria-label="Team"
      {...(props as object)}
      onReorder={(keys, move) => {
        setOrder(keys as string[]);
        onReorder?.(keys, move);
      }}
    >
      {order.map((key) => (
        <ListItem key={key} trailing={trailing?.(key)}>
          {NAMES[key]}
        </ListItem>
      ))}
    </List>
  );
}

const handle = (name: string) => screen.getByRole('button', { name: `Reorder ${name}` });
/** Waits for the handles, whose module loads as a reorderable list mounts. */
const loaded = () => screen.findAllByRole('button', { name: /^Reorder / });
const rowNames = () => screen.getAllByRole('row').map((row) => row.textContent);
/** What the shared live region holds once its delay has passed. */
const announced = () => document.querySelector('[data-windmorph-announcer]')?.textContent ?? '';

afterEach(() => vi.useRealTimers());

describe('List with onReorder', () => {
  it('leaves a list without onReorder as it was: no handles', () => {
    render(
      <List aria-label="Team">
        <ListItem key="alex">Alex</ListItem>
        <ListItem key="sam">Sam</ListItem>
      </List>,
    );
    expect(screen.getByRole('list')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('is a grid list whose items each have a handle that opens a menu, named after the item', async () => {
    render(<Team />);
    await loaded();
    expect(screen.getByRole('grid', { name: 'Team' })).toHaveAttribute('data-reorderable');
    for (const name of ['Alex', 'Sam', 'Priya']) {
      expect(handle(name)).toHaveAttribute('aria-haspopup');
      expect(handle(name)).toHaveAttribute('data-slot', 'handle');
    }
  });

  it('puts the handle at the end by default, or first with reorderHandle="leading"', async () => {
    const { unmount } = render(<Team />);
    await loaded();
    expect(handle('Alex').closest('[data-slot]:not([data-slot="handle"])')).toHaveAttribute(
      'data-slot',
      'trailing',
    );
    unmount();
    render(<Team reorderHandle="leading" />);
    await loaded();
    expect(handle('Alex').closest('[data-slot]:not([data-slot="handle"])')).toHaveAttribute(
      'data-slot',
      'leading',
    );
  });

  it('renders each handle’s icon in its place on the server, before the handle loads', () => {
    const html = renderToString(<Team />);
    expect(html.match(/data-slot="handle-placeholder"/g)).toHaveLength(3);
    expect(html).not.toContain('<button');
  });

  it('has no handle with one item: there is nothing to order', () => {
    render(<Team start={['alex']} />);
    expect(screen.getByRole('grid')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('moves an item from its handle’s menu, once, keeps focus in its row and says so', async () => {
    const user = userEvent.setup();
    const onReorder = vi.fn();
    render(<Team onReorder={onReorder} />);
    await loaded();
    await user.click(handle('Alex'));
    const menu = await screen.findByRole('menu', { name: 'Reorder Alex' });
    // At the top: up and to the top lead nowhere.
    expect(within(menu).getByRole('menuitem', { name: 'Move up' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(within(menu).getByRole('menuitem', { name: 'Move to top' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await user.click(within(menu).getByRole('menuitem', { name: 'Move down' }));
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(onReorder).toHaveBeenCalledWith(['sam', 'alex', 'priya'], {
      key: 'alex',
      from: 0,
      to: 1,
    });
    expect(rowNames()).toEqual(['Sam', 'Alex', 'Priya']);
    // Focus comes back with the menu closing, inside the moved row, never on the page.
    await vi.waitFor(() =>
      expect(screen.getAllByRole('row')[1]!.contains(document.activeElement)).toBe(true),
    );
    await vi.waitFor(() => expect(announced()).toContain('Alex moved to position 2 of 3'));
  });

  it('opens the menu with Enter, and moves to the bottom', async () => {
    const user = userEvent.setup();
    render(<Team />);
    await loaded();
    handle('Alex').focus();
    await user.keyboard('{Enter}');
    const menu = await screen.findByRole('menu');
    await user.click(within(menu).getByRole('menuitem', { name: 'Move to bottom' }));
    expect(rowNames()).toEqual(['Sam', 'Priya', 'Alex']);
  });

  it('keeps ↑ and ↓ on a handle for moving between rows, not opening its menu', async () => {
    const user = userEvent.setup();
    render(<Team />);
    await loaded();
    handle('Sam').focus();
    await user.keyboard('{ArrowDown}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.getAllByRole('row')[2]).toHaveFocus();
  });

  it('keeps a disabled item in place: its handle is disabled and no item passes it', async () => {
    const user = userEvent.setup();
    render(<Team disabledKeys={['sam']} />);
    await loaded();
    expect(handle('Sam')).toBeDisabled();
    await user.click(handle('Alex'));
    const menu = await screen.findByRole('menu');
    expect(within(menu).getByRole('menuitem', { name: 'Move down' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('gives an item’s own controls its moves through useListItemReorder', async () => {
    const user = userEvent.setup();
    const onReorder = vi.fn();
    function Down({ name }: { name: string }) {
      const { move, canMove } = useListItemReorder();
      return (
        <button type="button" disabled={!canMove('down')} onClick={() => move('down')}>
          {`Lower ${name}`}
        </button>
      );
    }
    render(<Team onReorder={onReorder} trailing={(key) => <Down name={NAMES[key]!} />} />);
    await loaded();
    expect(screen.getByRole('button', { name: 'Lower Priya' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Lower Alex' }));
    expect(onReorder).toHaveBeenCalledWith(['sam', 'alex', 'priya'], expect.anything());
    // Focus stays on the control that moved it.
    expect(screen.getByRole('button', { name: 'Lower Alex' })).toHaveFocus();
  });

  it('throws outside a reorderable list’s item', () => {
    function Stray() {
      useListItemReorder();
      return null;
    }
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Stray />)).toThrow(/inside a reorderable List item/);
  });

  it('drags an item by its handle past 4px, the others sliding aside, and drops it', async () => {
    const onReorder = vi.fn();
    render(<Team onReorder={onReorder} />);
    await loaded();
    const rows = screen.getAllByRole('row');
    rows.forEach((row, index) => {
      vi.spyOn(row, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, index * 56, 320, 56));
    });
    const grab = handle('Alex');
    fireEvent.pointerDown(grab, { pointerId: 1, button: 0, isPrimary: true, clientY: 28 });
    // Under the threshold, nothing lifts.
    act(() => {
      window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientY: 30 }));
    });
    expect(rows[0]).not.toHaveAttribute('data-dragged');
    act(() => {
      window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientY: 100 }));
    });
    expect(rows[0]).toHaveAttribute('data-dragged');
    expect(rows[0]).toHaveAttribute('data-shape', 'active');
    act(() => {
      window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, clientY: 100 }));
    });
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(onReorder).toHaveBeenCalledWith(['sam', 'alex', 'priya'], {
      key: 'alex',
      from: 0,
      to: 1,
    });
    // A drag isn't a press: no menu opens.
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('puts a dragged item back on Escape, calls nothing and says so', async () => {
    const onReorder = vi.fn();
    render(<Team onReorder={onReorder} />);
    await loaded();
    const rows = screen.getAllByRole('row');
    rows.forEach((row, index) => {
      vi.spyOn(row, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, index * 56, 320, 56));
    });
    fireEvent.pointerDown(handle('Sam'), { pointerId: 1, button: 0, isPrimary: true, clientY: 84 });
    act(() => {
      window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientY: 150 }));
    });
    expect(rows[1]).toHaveAttribute('data-dragged');
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(rows[1]).not.toHaveAttribute('data-dragged');
    expect(onReorder).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(announced()).toContain('Sam was put back'), {
      timeout: LIVE_REGION_DELAY * 20,
    });
  });

  it('takes its words from labels and from a LabelsProvider', async () => {
    const user = userEvent.setup();
    render(
      <LabelsProvider labels={{ List: { moveDown: 'Lower', handle: (name) => `Move ${name}` } }}>
        <Team labels={{ moveUp: 'Raise' }} />
      </LabelsProvider>,
    );
    await user.click(await screen.findByRole('button', { name: 'Move Sam' }));
    const menu = await screen.findByRole('menu');
    expect(within(menu).getByRole('menuitem', { name: 'Raise' })).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: 'Lower' })).toBeInTheDocument();
  });

  it('keeps selection in a selectable list, as a grid list rather than a list box', async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();
    render(<Team selectionMode="multiple" onSelectionChange={onSelectionChange} />);
    await loaded();
    expect(screen.queryByRole('listbox')).toBeNull();
    await user.click(screen.getByText('Sam'));
    expect([...(onSelectionChange.mock.calls[0]![0] as Set<Key>)]).toEqual(['sam']);
    // Pressing a handle doesn't select its row.
    await user.click(handle('Alex'));
    expect(onSelectionChange).toHaveBeenCalledTimes(1);
  });

  it('styles the handle and its menu through classNames', async () => {
    const user = userEvent.setup();
    render(<Team classNames={{ handle: 'my-handle', reorderMenu: 'my-menu' }} />);
    await loaded();
    expect(handle('Alex')).toHaveClass('my-handle');
    await user.click(handle('Alex'));
    const menu = await screen.findByRole('menu');
    expect(menu.closest('.my-menu')).not.toBeNull();
  });

  it('refuses a radio list, nested items and sections', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() =>
      render(
        <List aria-label="Size" value="s" onChange={() => {}} onReorder={() => {}}>
          <ListItem key="s" value="s">
            Small
          </ListItem>
        </List>,
      ),
    ).toThrow(/radio list .* can't be reordered/);
    expect(() =>
      render(
        <List aria-label="Files" onReorder={() => {}}>
          <ListItem key="docs" childItems={<ListItem key="a">A</ListItem>}>
            Docs
          </ListItem>
        </List>,
      ),
    ).toThrow(/childItems can't be reordered/);
    expect(() =>
      render(
        <List aria-label="Settings" onReorder={() => {}}>
          <ListSection key="network" title="Network">
            <ListItem key="wifi">Wi‑Fi</ListItem>
          </ListSection>
        </List>,
      ),
    ).toThrow(/can't hold ListSections yet/);
  });

  it('has no axe violations, menu open or shut', async () => {
    const user = userEvent.setup();
    const { container } = render(<Team variant="segmented" />);
    await loaded();
    expect(await axeViolations(container)).toEqual([]);
    await user.click(handle('Sam'));
    await screen.findByRole('menu');
    expect(await axeViolations(document.body)).toEqual([]);
  });
});
