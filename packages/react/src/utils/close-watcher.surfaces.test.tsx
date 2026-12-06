import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Autocomplete } from '../components/autocomplete/Autocomplete';
import { DateField } from '../components/date-picker/DateField';
import { FabMenu, FabMenuItem } from '../components/fab-menu/FabMenu';
import { TimeField } from '../components/time-picker/TimeField';
import { Button } from '../components/button/Button';
import { Menu, MenuItem } from '../components/menu/Menu';
import { MenuTrigger } from '../components/menu/menu-trigger';
import { AutocompleteItem, SelectItem } from '../components/select/option-list';
import { Select } from '../components/select/Select';

// Menus and lists in place take Android's back gesture through a CloseWatcher, and
// closeOnBack={false} leaves it to the page (docs/plans/close-on-back.md).

let watchers: { onclose: (() => void) | null; destroy: () => void }[] = [];

// Set by hand: `vi.unstubAllGlobals` would also take away the globals the test setup stubs.
const scope = globalThis as { CloseWatcher?: unknown };
beforeEach(() => {
  watchers = [];
  scope.CloseWatcher = class {
    onclose: (() => void) | null = null;
    destroy = vi.fn();
    constructor() {
      watchers.push(this);
    }
  };
});
afterEach(() => {
  delete scope.CloseWatcher;
});

type Surface = {
  render: (closeOnBack?: boolean) => ReactElement;
  open: () => Promise<void>;
  isOpen: () => boolean;
};

const fabMenu = (presentation: 'list' | 'menu'): Surface => ({
  render: (closeOnBack) => (
    <FabMenu
      icon={<svg />}
      aria-label="Create"
      presentation={presentation}
      closeOnBack={closeOnBack}
    >
      <FabMenuItem>Reply</FabMenuItem>
      <FabMenuItem>Archive</FabMenuItem>
    </FabMenu>
  ),
  open: () => userEvent.click(screen.getByRole('button', { name: 'Create' })),
  isOpen: () =>
    screen.getByRole('button', { name: 'Create', hidden: true }).getAttribute('aria-expanded') ===
    'true',
});

const surfaces: Record<string, Surface> = {
  'FabMenu (list)': fabMenu('list'),
  'FabMenu (menu)': fabMenu('menu'),
  Menu: {
    render: (closeOnBack) => (
      <MenuTrigger>
        <Button>Edit</Button>
        <Menu aria-label="Edit" closeOnBack={closeOnBack}>
          <MenuItem key="copy">Copy</MenuItem>
        </Menu>
      </MenuTrigger>
    ),
    open: () => userEvent.click(screen.getByRole('button', { name: 'Edit' })),
    isOpen: () =>
      screen.getByRole('button', { name: 'Edit', hidden: true }).getAttribute('aria-expanded') ===
      'true',
  },
  Select: {
    render: (closeOnBack) => (
      <Select label="Sort by" closeOnBack={closeOnBack}>
        <SelectItem key="newest">Newest first</SelectItem>
      </Select>
    ),
    open: () => userEvent.click(screen.getByRole('button', { name: /Sort by/ })),
    isOpen: () =>
      screen
        .getByRole('button', { name: /Sort by/, hidden: true })
        .getAttribute('aria-expanded') === 'true',
  },
  Autocomplete: {
    render: (closeOnBack) => (
      <Autocomplete label="City" closeOnBack={closeOnBack}>
        <AutocompleteItem key="ldn">London</AutocompleteItem>
      </Autocomplete>
    ),
    open: async () => {
      await userEvent.click(screen.getByRole('combobox', { name: /City/ }));
      await userEvent.keyboard('Lon');
    },
    isOpen: () =>
      screen.getByRole('combobox', { name: /City/ }).getAttribute('aria-expanded') === 'true',
  },
  DateField: {
    render: (closeOnBack) => <DateField label="Date" closeOnBack={closeOnBack} />,
    open: async () => {
      await userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
      await screen.findByRole('dialog');
    },
    isOpen: () =>
      screen
        .getByRole('button', { name: 'Open calendar', hidden: true })
        .getAttribute('aria-expanded') === 'true',
  },
  TimeField: {
    render: (closeOnBack) => (
      <TimeField label="Opens at" presentation="docked" closeOnBack={closeOnBack} />
    ),
    open: async () => {
      await userEvent.click(screen.getByRole('button', { name: 'Open time picker' }));
      // The docked list loads on demand.
      await screen.findByRole('listbox');
    },
    isOpen: () =>
      screen
        .getByRole('button', { name: 'Open time picker', hidden: true })
        .getAttribute('aria-expanded') === 'true',
  },
};

describe('Android back gesture on menus and lists', () => {
  it('Menu: closeOnBack={false} reaches its sheet, which then adds no history entry', async () => {
    const before = history.length;
    render(
      <MenuTrigger>
        <Button>Edit</Button>
        <Menu aria-label="Edit" presentation="sheet" closeOnBack={false}>
          <MenuItem key="copy">Copy</MenuItem>
        </Menu>
      </MenuTrigger>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    await screen.findByRole('dialog', { name: 'Edit' });
    expect(history.length).toBe(before);
    // A sheet is modal, with no CloseWatcher of the menu's.
    expect(watchers).toHaveLength(0);
  });

  for (const [name, surface] of Object.entries(surfaces)) {
    it(`${name}: a close request closes it, and closeOnBack={false} leaves it to the page`, async () => {
      const { unmount } = render(surface.render());
      await surface.open();
      expect(surface.isOpen()).toBe(true);
      expect(watchers.length).toBeGreaterThan(0);
      act(() => watchers.at(-1)!.onclose?.());
      await waitFor(() => expect(surface.isOpen()).toBe(false));
      unmount();
      watchers = [];
      render(surface.render(false));
      await surface.open();
      expect(surface.isOpen()).toBe(true);
      expect(watchers).toHaveLength(0);
    });
  }
});
