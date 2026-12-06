import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { type Selection } from 'react-stately';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../../test/axe';
import { labelInNameViolations } from '../../../test/label-in-name';
import { Button } from '../button/Button';
import { Menu, MenuGroup, MenuItem, MenuTrigger, preloadMenuInPlace, SubmenuTrigger } from './Menu';

beforeAll(() => preloadMenuInPlace());

/** Opens a menu from its trigger with the keyboard (as `Menu.test.tsx` does). */
async function openMenu(name: string) {
  screen.getByRole('button', { name }).focus();
  await userEvent.keyboard('{Enter}');
}

/** The trigger's `aria-expanded` turns `false` as its menu starts to close. */
const expectOpen = (trigger: string) =>
  expect(screen.getByRole('button', { name: trigger, hidden: true })).toHaveAttribute(
    'aria-expanded',
    'true',
  );

const closed = () =>
  waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument(), { timeout: 1500 });

const setting = () => screen.getByRole('menuitemcheckbox', { name: /^Active status/ });

/** An account menu: actions beside one on/off setting. */
function AccountMenu({
  item,
  ...props
}: Partial<React.ComponentProps<typeof Menu>> & {
  item?: Partial<React.ComponentProps<typeof MenuItem>>;
}) {
  return (
    <MenuTrigger>
      <Button>Account</Button>
      <Menu aria-label="Account" {...props}>
        <MenuItem key="profile">Profile</MenuItem>
        <MenuItem key="active" control="checkbox" {...item}>
          Active status
        </MenuItem>
        <MenuItem key="sign-out">Sign out</MenuItem>
      </Menu>
    </MenuTrigger>
  );
}

describe('MenuItem on/off settings (control="checkbox")', () => {
  it('is a checkbox item beside actions, drawn as the selected item with its check while on', async () => {
    render(<AccountMenu />);
    await openMenu('Account');
    expect(screen.getAllByRole('menuitem')).toHaveLength(2);
    const item = setting();
    expect(item).toHaveAttribute('aria-checked', 'false');
    expect(item).not.toHaveAttribute('data-checked');
    expect(item).not.toHaveAttribute('data-selected');
    await userEvent.click(item);
    expect(setting()).toHaveAttribute('aria-checked', 'true');
    expect(setting()).toHaveAttribute('data-checked');
    // M3's selected item: the selected colours, 12px corners and the check expanding in.
    expect(setting()).toHaveAttribute('data-selected');
    expect(setting()).toHaveClass('data-selected:rounded-corner-medium');
    expect(setting().querySelector('svg')).toBeInTheDocument();
    expectOpen('Account');
  });

  it('toggles on a press, Enter and Space, keeping the menu open, then runs onAction', async () => {
    const onCheckedChange = vi.fn();
    const onAction = vi.fn();
    render(<AccountMenu onAction={onAction} item={{ onCheckedChange }} />);
    await openMenu('Account');
    await userEvent.click(setting());
    expect(onCheckedChange.mock.calls).toEqual([[true]]);
    expect(onAction.mock.calls.map(([key]) => key)).toEqual(['active']);
    expect(onCheckedChange.mock.invocationCallOrder[0]).toBeLessThan(
      onAction.mock.invocationCallOrder[0]!,
    );
    setting().focus();
    await userEvent.keyboard('{Enter}');
    expect(onCheckedChange.mock.lastCall).toEqual([false]);
    expectOpen('Account');
    await userEvent.keyboard(' ');
    expect(onCheckedChange.mock.lastCall).toEqual([true]);
    expect(onCheckedChange).toHaveBeenCalledTimes(3);
    expect(onAction).toHaveBeenCalledTimes(3);
    expectOpen('Account');
    // The actions beside it still close the menu.
    screen.getByRole('menuitem', { name: 'Profile' }).focus();
    await userEvent.keyboard('{Enter}');
    await closed();
  });

  it('follows checked (controlled) and starts from defaultChecked (uncontrolled)', async () => {
    function Controlled() {
      const [active, setActive] = useState(true);
      return (
        <>
          <span data-testid="state">{String(active)}</span>
          <AccountMenu item={{ checked: active, onCheckedChange: setActive }} />
        </>
      );
    }
    const { unmount } = render(<Controlled />);
    await openMenu('Account');
    expect(setting()).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(setting());
    expect(screen.getByTestId('state')).toHaveTextContent('false');
    expect(setting()).toHaveAttribute('aria-checked', 'false');
    unmount();

    // A controlled item the app doesn't update stays as it is.
    const { unmount: unmountFixed } = render(<AccountMenu item={{ checked: false }} />);
    await openMenu('Account');
    await userEvent.click(setting());
    expect(setting()).toHaveAttribute('aria-checked', 'false');
    unmountFixed();

    render(<AccountMenu item={{ defaultChecked: true }} />);
    await openMenu('Account');
    expect(setting()).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(setting());
    expect(setting()).toHaveAttribute('aria-checked', 'false');
  });

  it("keeps out of a single-select menu's selection: the choice stays and nothing is reported", async () => {
    const onSelectionChange = vi.fn();
    render(
      <MenuTrigger>
        <Button>View</Button>
        <Menu
          aria-label="View"
          selectionMode="single"
          defaultSelectedKeys={['list']}
          onSelectionChange={onSelectionChange}
        >
          <MenuGroup title="Layout">
            <MenuItem key="list">List</MenuItem>
            <MenuItem key="grid">Grid</MenuItem>
          </MenuGroup>
          <MenuGroup aria-label="Options">
            <MenuItem key="active" control="checkbox">
              Active status
            </MenuItem>
          </MenuGroup>
        </Menu>
      </MenuTrigger>,
    );
    await openMenu('View');
    expect(screen.getAllByRole('menuitemradio')).toHaveLength(2);
    await userEvent.click(setting());
    expect(setting()).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('menuitemradio', { name: 'List' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(onSelectionChange).not.toHaveBeenCalled();
    // Space toggles it too, and the menu stays open.
    setting().focus();
    await userEvent.keyboard(' ');
    expect(setting()).toHaveAttribute('aria-checked', 'false');
    expect(onSelectionChange).not.toHaveBeenCalled();
    expectOpen('View');
  });

  it("keeps out of a selectable group's selection", async () => {
    const onSelectionChange = vi.fn();
    render(
      <MenuTrigger>
        <Button>View</Button>
        <Menu aria-label="View">
          <MenuGroup
            title="Layout"
            selectionMode="single"
            defaultSelectedKeys={['list']}
            onSelectionChange={onSelectionChange}
          >
            <MenuItem key="list">List</MenuItem>
            <MenuItem key="grid">Grid</MenuItem>
            <MenuItem key="active" control="checkbox">
              Active status
            </MenuItem>
          </MenuGroup>
        </Menu>
      </MenuTrigger>,
    );
    await openMenu('View');
    await userEvent.click(setting());
    expect(setting()).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('menuitemradio', { name: 'List' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(onSelectionChange).not.toHaveBeenCalled();
    expectOpen('View');
  });

  it('never reports its key from a multiple group with every item selected', async () => {
    const onSelectionChange = vi.fn();
    render(
      <MenuTrigger>
        <Button>View</Button>
        <Menu aria-label="View">
          <MenuGroup
            title="Show"
            selectionMode="multiple"
            defaultSelectedKeys="all"
            onSelectionChange={onSelectionChange}
          >
            <MenuItem key="names">Names</MenuItem>
            <MenuItem key="sizes">Sizes</MenuItem>
            <MenuItem key="active" control="checkbox">
              Active status
            </MenuItem>
          </MenuGroup>
        </Menu>
      </MenuTrigger>,
    );
    await openMenu('View');
    expect(setting()).toHaveAttribute('aria-checked', 'false');
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Names' }));
    expect([...(onSelectionChange.mock.lastCall![0] as Set<string>)]).toEqual(['sizes']);
  });

  it("never reports its key in a multiple menu's selection, all of it included", async () => {
    const onSelectionChange = vi.fn();
    function View() {
      const [keys, setKeys] = useState<Selection>('all');
      return (
        <MenuTrigger>
          <Button>View</Button>
          <Menu
            aria-label="View"
            selectionMode="multiple"
            selectedKeys={keys}
            onSelectionChange={(next) => {
              onSelectionChange(next);
              setKeys(next);
            }}
          >
            <MenuItem key="names">Names</MenuItem>
            <MenuItem key="sizes">Sizes</MenuItem>
            <MenuItem key="active" control="checkbox">
              Active status
            </MenuItem>
          </Menu>
        </MenuTrigger>
      );
    }
    render(<View />);
    await openMenu('View');
    // Its own state, not the menu's 'all'.
    expect(setting()).toHaveAttribute('aria-checked', 'false');
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Names' }));
    expect([...(onSelectionChange.mock.lastCall![0] as Set<string>)]).toEqual(['sizes']);
    await userEvent.click(setting());
    expect(onSelectionChange).toHaveBeenCalledTimes(1);
    expect(setting()).toHaveAttribute('aria-checked', 'true');
    // Select-all (`'all'`) leaves its own state alone.
    await userEvent.click(setting());
    screen.getByRole('menuitemcheckbox', { name: 'Sizes' }).focus();
    await userEvent.keyboard('{Control>}a{/Control}');
    expect(onSelectionChange.mock.lastCall![0]).toBe('all');
    expect(setting()).toHaveAttribute('aria-checked', 'false');
    // Spelt out again from `'all'` as an item is unchecked, the selection still leaves it out.
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Sizes' }));
    expect([...(onSelectionChange.mock.lastCall![0] as Set<string>)]).toEqual(['names']);
  });

  it('never reports its key from a plain group in a multiple menu, all of it spelt out', async () => {
    const onSelectionChange = vi.fn();
    render(
      <MenuTrigger>
        <Button>View</Button>
        <Menu
          aria-label="View"
          selectionMode="multiple"
          defaultSelectedKeys="all"
          onSelectionChange={onSelectionChange}
        >
          <MenuItem key="names">Names</MenuItem>
          <MenuGroup aria-label="Options">
            <MenuItem key="sizes">Sizes</MenuItem>
            <MenuItem key="active" control="checkbox">
              Active status
            </MenuItem>
          </MenuGroup>
        </Menu>
      </MenuTrigger>,
    );
    await openMenu('View');
    expect(setting()).toHaveAttribute('aria-checked', 'false');
    // Unchecking an item spells the menu's 'all' out over its items, the group's included.
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Names' }));
    expect([...(onSelectionChange.mock.lastCall![0] as Set<string>)]).toEqual(['sizes']);
  });

  it('leaves an item without control as it is, checked or not', async () => {
    const onCheckedChange = vi.fn();
    const onAction = vi.fn();
    render(
      <MenuTrigger>
        <Button>Account</Button>
        <Menu aria-label="Account" onAction={onAction}>
          <MenuItem key="profile">Profile</MenuItem>
          <MenuItem key="active" checked onCheckedChange={onCheckedChange}>
            Active status
          </MenuItem>
        </Menu>
      </MenuTrigger>,
    );
    await openMenu('Account');
    expect(screen.queryByRole('menuitemcheckbox')).not.toBeInTheDocument();
    const item = screen.getByRole('menuitem', { name: 'Active status' });
    expect(item).not.toHaveAttribute('aria-checked');
    expect(item).not.toHaveAttribute('data-checked');
    expect(item).not.toHaveAttribute('data-selected');
    // An action: it closes the menu and never toggles.
    await userEvent.click(item);
    expect(onAction.mock.calls.map(([key]) => key)).toEqual(['active']);
    expect(onCheckedChange).not.toHaveBeenCalled();
    await closed();
  });

  it.each(['replace', 'popover'] as const)(
    'starts again from defaultChecked when its submenu opens again (%s)',
    async (submenuPresentation) => {
      render(
        <MenuTrigger>
          <Button>Settings</Button>
          <Menu aria-label="Settings" submenuPresentation={submenuPresentation}>
            <SubmenuTrigger openDelay={0}>
              <MenuItem key="status">Status</MenuItem>
              <Menu>
                <MenuItem key="active" control="checkbox" defaultChecked={false}>
                  Active status
                </MenuItem>
              </Menu>
            </SubmenuTrigger>
          </Menu>
        </MenuTrigger>,
      );
      const openStatus = async () => {
        screen.getByRole('menuitem', { name: 'Status' }).focus();
        await userEvent.keyboard('{ArrowRight}');
        await screen.findByRole('menu', { name: /^Status/ });
      };
      await openMenu('Settings');
      await openStatus();
      await userEvent.click(setting());
      expect(setting()).toHaveAttribute('aria-checked', 'true');
      // The submenu's items unmount as it closes, the root menu still open: the TSDoc says so.
      setting().focus();
      await userEvent.keyboard('{ArrowLeft}');
      await waitFor(() => expect(screen.queryByRole('menu', { name: /^Status/ })).toBeNull());
      await openStatus();
      expect(setting()).toHaveAttribute('aria-checked', 'false');
    },
  );

  it('takes focus but never toggles while disabled', async () => {
    const onCheckedChange = vi.fn();
    render(<AccountMenu disabledKeys={['active']} item={{ onCheckedChange }} />);
    await openMenu('Account');
    await userEvent.keyboard('{ArrowDown}');
    expect(setting()).toHaveFocus();
    await userEvent.keyboard(' ');
    await userEvent.click(setting());
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(setting()).toHaveAttribute('aria-checked', 'false');
  });

  it('stays on a page that goes back after a choice (afterSelect="back")', async () => {
    render(
      <MenuTrigger>
        <Button>Settings</Button>
        <Menu aria-label="Settings" submenuPresentation="replace">
          <SubmenuTrigger openDelay={0}>
            <MenuItem key="status">Status</MenuItem>
            <Menu afterSelect="back">
              <MenuItem key="active" control="checkbox">
                Active status
              </MenuItem>
            </Menu>
          </SubmenuTrigger>
        </Menu>
      </MenuTrigger>,
    );
    await openMenu('Settings');
    screen.getByRole('menuitem', { name: 'Status' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    await screen.findByRole('menu', { name: /^Status/ });
    await userEvent.click(setting());
    expect(setting()).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('menu', { name: /^Status/ })).toBeVisible();
  });

  it('is named by its label then its description, and has no axe violations off or on', async () => {
    const { baseElement } = render(
      <AccountMenu item={{ description: 'Others see when you are online' }} />,
    );
    await openMenu('Account');
    expect(setting()).toHaveAccessibleName(/^Active status\s*Others see when you are online$/);
    expect(setting().querySelectorAll('input, button, [tabindex="0"]')).toHaveLength(0);
    expect(await labelInNameViolations(baseElement)).toEqual([]);
    expect(await axeViolations(baseElement)).toEqual([]);
    await userEvent.click(setting());
    expect(await axeViolations(baseElement)).toEqual([]);
  });

  it('fails in development as a link or the item of a submenu, naming what to use', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const open = (item: React.ReactNode) =>
      render(
        <MenuTrigger defaultOpen>
          <Button>Account</Button>
          <Menu aria-label="Account">{item as never}</Menu>
        </MenuTrigger>,
      );
    expect(() =>
      open(
        <MenuItem key="a" control="checkbox" href="/status">
          Active status
        </MenuItem>,
      ),
    ).toThrow(/control.*link/);
    expect(() =>
      open(
        <SubmenuTrigger>
          <MenuItem key="a" control="checkbox">
            Active status
          </MenuItem>
          <Menu>
            <MenuItem key="b">Away</MenuItem>
          </Menu>
        </SubmenuTrigger>,
      ),
    ).toThrow(/control.*submenu/);
    error.mockRestore();
  });
});
