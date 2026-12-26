import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Autocomplete } from '../components/autocomplete/Autocomplete';
import { Button } from '../components/button/Button';
import { PickerDialog } from '../components/date-picker/PickerDialog';
import { Dialog } from '../components/dialog/Dialog';
import { Menu, MenuItem } from '../components/menu/Menu';
import { MenuTrigger } from '../components/menu/menu-trigger';
import { NavigationRail, NavigationRailItem } from '../components/navigation/NavigationRail';
import { SearchBar } from '../components/search/SearchBar';
import { SearchField } from '../components/search/SearchField';
import { AutocompleteItem } from '../components/select/option-list';
import { BottomSheet } from '../components/sheet/BottomSheet';
import { SideSheet } from '../components/sheet/SideSheet';
import { RichTooltip, RichTooltipTrigger } from '../components/tooltip/Tooltip';

// The Escape that cancels a word in Safari comes after the composition's end, with the key code
// 229 alone, which React Aria's overlays and fields don't read.
const CANCEL = { key: 'Escape', keyCode: 229 };

type Surface = (props: { onOpenChange: (open: boolean) => void }) => ReactElement;

const box = <input aria-label="Name" />;

const surfaces: Record<string, Surface> = {
  Dialog: (props) => (
    <Dialog open aria-label="Note" {...props}>
      {box}
    </Dialog>
  ),
  BottomSheet: (props) => (
    <BottomSheet open aria-label="Share" {...props}>
      {box}
    </BottomSheet>
  ),
  SideSheet: (props) => (
    <SideSheet open title="Filters" {...props}>
      {box}
    </SideSheet>
  ),
  PickerDialog: (props) => (
    <PickerDialog
      open
      aria-label="Select date"
      confirmButton={<Button variant="text">OK</Button>}
      {...props}
    >
      {box}
    </PickerDialog>
  ),
  NavigationRail: ({ onOpenChange }) => (
    <NavigationRail aria-label="Main" modal expanded onExpandedChange={onOpenChange}>
      <NavigationRailItem icon={<svg />}>Home</NavigationRailItem>
      {box}
    </NavigationRail>
  ),
  RichTooltip: (props) => (
    <RichTooltipTrigger persistent open {...props}>
      <Button>Rename</Button>
      <RichTooltip title="New name">{box}</RichTooltip>
    </RichTooltipTrigger>
  ),
  'the docked SearchBar': ({ onOpenChange }) => (
    <SearchBar aria-label="Search" view="docked" expanded onExpandedChange={onOpenChange}>
      {box}
    </SearchBar>
  ),
  'the full-screen SearchBar': ({ onOpenChange }) => (
    <SearchBar aria-label="Search" view="full-screen" expanded onExpandedChange={onOpenChange}>
      {box}
    </SearchBar>
  ),
};

describe('an Escape that cancels a word in an input method', () => {
  it.each(Object.entries(surfaces))('leaves %s open, and reaches the app', (_, Surface) => {
    const onOpenChange = vi.fn();
    const onKeyDown = vi.fn();
    render(
      <div onKeyDown={onKeyDown}>
        <Surface onOpenChange={onOpenChange} />
      </div>,
    );
    const field = screen.getByRole('textbox', { name: 'Name' });
    act(() => field.focus());
    onOpenChange.mockClear();
    expect(fireEvent.keyDown(field, CANCEL)).toBe(true);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(field, { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
  });

  it('leaves a menu open', async () => {
    const onOpenChange = vi.fn();
    render(
      <MenuTrigger onOpenChange={onOpenChange}>
        <Button>Edit</Button>
        <Menu aria-label="Edit">
          <MenuItem key="copy">Copy</MenuItem>
        </Menu>
      </MenuTrigger>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    onOpenChange.mockClear();
    fireEvent.keyDown(screen.getByRole('menuitem', { name: 'Copy' }), CANCEL);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('leaves an open list and the dialog around it as they are', async () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange} aria-label="Trip">
        <Autocomplete label="City">
          <AutocompleteItem key="ldn">London</AutocompleteItem>
        </Autocomplete>
      </Dialog>,
    );
    const input = screen.getByRole('combobox', { name: /City/ });
    await userEvent.click(input);
    await userEvent.keyboard('Lon');
    expect(input).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(input, CANCEL);
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(input).toHaveValue('Lon');
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('leaves a search field its text, and the dialog around it open', () => {
    const onOpenChange = vi.fn();
    const onChange = vi.fn();
    const onKeyDown = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange} aria-label="Settings">
        <SearchField
          aria-label="Search settings"
          value="Privacy"
          onChange={onChange}
          inputProps={{ onKeyDown }}
        />
      </Dialog>,
    );
    const field = screen.getByRole('searchbox');
    fireEvent.keyDown(field, CANCEL);
    expect(onChange).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    // The app hears it, once.
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    // Any other Escape clears the text, and is the field's alone.
    fireEvent.keyDown(field, { key: 'Escape' });
    expect(onChange).toHaveBeenCalledExactlyOnceWith('');
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
