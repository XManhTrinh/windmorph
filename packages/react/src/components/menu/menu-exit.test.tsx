import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { useHeldWhileExiting } from '../../primitives/use-exit-in-place';
import { Button } from '../button/Button';
import type { Selection } from 'react-stately';
import { Menu, MenuItem, MenuTrigger } from './Menu';

describe('useHeldWhileExiting', () => {
  it('holds the value from before the exit until it ends', () => {
    const { result, rerender } = renderHook(
      ({ value, exiting, open }) => useHeldWhileExiting(value, exiting, open),
      { initialProps: { value: 'old', exiting: false, open: true } },
    );
    expect(result.current).toBe('old');
    // The update that closes it and starts the exit brings the new value with it.
    rerender({ value: 'new', exiting: true, open: false });
    expect(result.current).toBe('old');
    rerender({ value: 'newer', exiting: true, open: false });
    expect(result.current).toBe('old');
    rerender({ value: 'newer', exiting: false, open: false });
    expect(result.current).toBe('newer');
    rerender({ value: 'newest', exiting: false, open: true });
    expect(result.current).toBe('newest');
  });

  it('renders once for each render of its parent while open', () => {
    let renders = 0;
    const { rerender } = renderHook(
      ({ value }) => {
        renders += 1;
        return useHeldWhileExiting(value, false, true);
      },
      { initialProps: { value: ['Profile'] } },
    );
    expect(renders).toBe(1);
    // A new array on each render, as a menu's `children` are.
    rerender({ value: ['Profile'] });
    rerender({ value: ['Profile', 'Settings'] });
    expect(renders).toBe(3);
  });
});

const ACCOUNTS = {
  alex: ['Profile', 'Settings'],
  sam: ['Profile of Sam', 'Workshop settings', 'Shared libraries'],
};

function AccountMenu({ instant = false }: { instant?: boolean }) {
  const [account, setAccount] = useState<keyof typeof ACCOUNTS>('alex');
  const other = account === 'alex' ? 'sam' : 'alex';
  return (
    <MenuTrigger>
      <Button>{account}</Button>
      <Menu
        aria-label="Account"
        instant={instant}
        onAction={(key) => {
          if (key === 'switch') setAccount(other);
        }}
      >
        {[
          ...ACCOUNTS[account].map((label) => <MenuItem key={label}>{label}</MenuItem>),
          <MenuItem key="switch">{`Switch to ${other}`}</MenuItem>,
        ]}
      </Menu>
    </MenuTrigger>
  );
}

async function open(name: string) {
  screen.getByRole('button', { name }).focus();
  await userEvent.keyboard('{Enter}');
}

const items = () => screen.getAllByRole('menuitem').map((item) => item.textContent);
const placedBox = () => screen.getByRole('menu').closest<HTMLElement>('[data-overlay-placement]')!;

/** Ends the closing menu's fade. */
function endExit() {
  const reveal = document.querySelector('[data-exiting]');
  if (reveal) fireEvent.transitionEnd(reveal, { propertyName: 'opacity' });
}

describe('A closing menu', () => {
  it('shows the items it showed when it closed, then the new ones on the next open', async () => {
    render(<AccountMenu />);
    await open('alex');
    await userEvent.keyboard('{End}{Enter}');
    // Closed (the trigger already reads the new account), still fading with its old items.
    expect(screen.getByRole('button', { name: 'sam' })).toBeTruthy();
    expect(document.querySelector('[data-exiting]')).not.toBeNull();
    expect(items()).toEqual(['Profile', 'Settings', 'Switch to sam']);
    act(endExit);
    expect(screen.queryByRole('menu')).toBeNull();
    await open('sam');
    expect(items()).toEqual([
      'Profile of Sam',
      'Workshop settings',
      'Shared libraries',
      'Switch to alex',
    ]);
  });

  it('is fixed where it is while it fades, and handed back to React Aria on opening again', async () => {
    render(<AccountMenu />);
    await open('alex');
    expect(placedBox().style.position).toBe('absolute');
    await userEvent.keyboard('{End}{Enter}');
    expect(placedBox().style.position).toBe('fixed');
    // Opened again mid-exit: the new items, placed by React Aria again.
    await open('sam');
    expect(document.querySelector('[data-exiting]')).toBeNull();
    expect(placedBox().style.position).toBe('absolute');
    expect(items()).toContain('Workshop settings');
  });

  it("still shows the choice that closed it: only the items are held, not the menu's other props", async () => {
    function Sort() {
      const [sort, setSort] = useState<Selection>(new Set(['newest']));
      return (
        <MenuTrigger>
          <Button>Sort</Button>
          <Menu
            aria-label="Sort"
            selectionMode="single"
            selectedKeys={sort}
            onSelectionChange={setSort}
          >
            <MenuItem key="newest">Newest</MenuItem>
            <MenuItem key="oldest">Oldest</MenuItem>
          </Menu>
        </MenuTrigger>
      );
    }
    render(<Sort />);
    await open('Sort');
    await userEvent.keyboard('{End}{Enter}');
    expect(document.querySelector('[data-exiting]')).not.toBeNull();
    const checked = screen
      .getAllByRole('menuitemradio')
      .map((item) => [item.textContent, item.getAttribute('aria-checked')]);
    expect(checked).toEqual([
      ['Newest', 'false'],
      ['Oldest', 'true'],
    ]);
  });

  it('holds nothing when instant: it leaves at once', async () => {
    render(<AccountMenu instant />);
    await open('alex');
    await userEvent.keyboard('{End}{Enter}');
    expect(screen.queryByRole('menu')).toBeNull();
  });
});
