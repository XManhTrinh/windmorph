import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { useRef, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Button } from '../components/button/Button';
import { setMediaQueries } from '../../test/setup';
import { DateField } from '../components/date-picker/DateField';
import { PickerDialog } from '../components/date-picker/PickerDialog';
import { COMPACT_WINDOW } from '../components/date-picker/use-media-query';
import { Dialog, DialogContent, DialogTrigger } from '../components/dialog/Dialog';
import { NavigationRail, NavigationRailItem } from '../components/navigation/NavigationRail';
import { SearchBar } from '../components/search/SearchBar';
import { BottomSheet } from '../components/sheet/BottomSheet';
import { SheetTrigger } from '../components/sheet/SheetTrigger';
import { SideSheet } from '../components/sheet/SideSheet';
import { TimeField } from '../components/time-picker/TimeField';
import { resetCloseOnBackForTests } from './close-on-back';

// Each modal surface closes on Back through its own onOpenChange (docs/plans/close-on-back.md).

type Surface = (props: {
  onClose: (open: boolean) => void;
  closeOnBack?: boolean;
  none?: boolean;
}) => ReactElement;

const surfaces: Record<string, Surface> = {
  Dialog: ({ onClose, closeOnBack, none }) => (
    <Dialog
      open
      onOpenChange={onClose}
      closeOnBack={closeOnBack}
      closedBy={none ? 'none' : undefined}
      aria-label="Note"
    >
      <DialogContent>Text</DialogContent>
    </Dialog>
  ),
  BottomSheet: ({ onClose, closeOnBack, none }) => (
    <BottomSheet
      open
      onOpenChange={onClose}
      closeOnBack={closeOnBack}
      closedBy={none ? 'none' : undefined}
      aria-label="Share"
    >
      Text
    </BottomSheet>
  ),
  SideSheet: ({ onClose, closeOnBack, none }) => (
    <SideSheet
      open
      onOpenChange={onClose}
      closeOnBack={closeOnBack}
      closedBy={none ? 'none' : undefined}
      title="Filters"
    >
      Text
    </SideSheet>
  ),
  PickerDialog: ({ onClose, closeOnBack, none }) => (
    <PickerDialog
      open
      onOpenChange={onClose}
      closeOnBack={closeOnBack}
      closedBy={none ? 'none' : undefined}
      aria-label="Select date"
      confirmButton={<Button variant="text">OK</Button>}
    >
      Text
    </PickerDialog>
  ),
};

const back = async () => {
  const popped = new Promise((resolve) =>
    window.addEventListener('popstate', resolve, { once: true }),
  );
  history.back();
  await act(async () => {
    await popped;
  });
};

describe('Back closes each modal surface', () => {
  beforeEach(() => {
    resetCloseOnBackForTests();
    history.pushState({}, '');
  });
  afterEach(() => resetCloseOnBackForTests());

  for (const [name, Surface] of Object.entries(surfaces)) {
    it(`${name}: Back closes it`, async () => {
      const onClose = vi.fn();
      render(<Surface onClose={onClose} />);
      await back();
      expect(onClose).toHaveBeenCalledWith(false);
    });

    it(`${name}: closeOnBack={false} and closedBy="none" add no entry`, () => {
      const before = history.length;
      const { unmount } = render(<Surface onClose={() => {}} closeOnBack={false} />);
      unmount();
      render(<Surface onClose={() => {}} none />);
      expect(history.length).toBe(before);
    });
  }

  for (const [name, Surface] of Object.entries(surfaces)) {
    it(`${name}: with closedBy="none", closeOnBack keeps Back on the page and the surface open`, async () => {
      const before = history.length;
      const onClose = vi.fn();
      render(<Surface onClose={onClose} closeOnBack none />);
      expect(history.length).toBe(before + 1);
      await back();
      // The person may not close it: Back holds it, and onOpenChange isn't called.
      expect(onClose).not.toHaveBeenCalled();
      // The entry is back, for the next Back.
      await waitFor(() => expect(history.length).toBe(before + 1));
      expect((history.state as Record<string, unknown>).__windmorphOverlay).toMatchObject({
        open: [expect.any(String)],
      });
    });
  }

  it('closes the inner one first of two dialogs open from the start', async () => {
    const closed: string[] = [];
    render(
      <Dialog open onOpenChange={() => closed.push('outer')} aria-label="Trip">
        <DialogContent>
          <Dialog open onOpenChange={() => closed.push('inner')} aria-label="New name">
            <DialogContent>Text</DialogContent>
          </Dialog>
        </DialogContent>
      </Dialog>,
    );
    await back();
    expect(closed).toEqual(['inner']);
  });

  it('with closedBy="none" and closeOnBack, Back holds a dialog its trigger opened', async () => {
    const onOpenChange = vi.fn();
    const { getByRole, queryByRole } = render(
      <DialogTrigger onOpenChange={onOpenChange}>
        <Button>Open</Button>
        <Dialog closedBy="none" closeOnBack aria-label="Note">
          <DialogContent>Text</DialogContent>
        </Dialog>
      </DialogTrigger>,
    );
    act(() => getByRole('button', { name: 'Open' }).click());
    onOpenChange.mockClear();
    await back();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(queryByRole('alertdialog')).not.toBeNull();
  });

  it('with closedBy="none" and closeOnBack, Back holds an uncontrolled dialog open from the start', async () => {
    const before = history.length;
    const onClosed = vi.fn();
    render(
      <Dialog defaultOpen closedBy="none" closeOnBack onClosed={onClosed} aria-label="Note">
        <DialogContent>Text</DialogContent>
      </Dialog>,
    );
    await back();
    // Still open: its entry is added again, and it never starts leaving.
    await waitFor(() => expect(history.length).toBe(before + 1));
    expect((history.state as Record<string, unknown>).__windmorphOverlay).toMatchObject({
      open: [expect.any(String)],
    });
    expect(document.querySelector('[role="alertdialog"]')?.closest('[data-exiting]')).toBeNull();
  });

  it('a dialog in a DialogTrigger hears its own opening, Escape and Back through its onOpenChange', async () => {
    const onOpenChange = vi.fn();
    const { getByRole } = render(
      <DialogTrigger>
        <Button>Open</Button>
        <Dialog onOpenChange={onOpenChange} aria-label="Note">
          <DialogContent>Text</DialogContent>
        </Dialog>
      </DialogTrigger>,
    );
    expect(onOpenChange).not.toHaveBeenCalled();
    act(() => getByRole('button', { name: 'Open' }).click());
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    act(() => {
      fireEvent.keyDown(getByRole('alertdialog'), { key: 'Escape' });
    });
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    act(() => getByRole('button', { name: 'Open' }).click());
    await back();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(onOpenChange).toHaveBeenCalledTimes(4);
  });

  it('a wrapper that marks its own close before closing never hears it as a cancel', () => {
    const onCancel = vi.fn();
    function Confirm() {
      const confirmed = useRef(false);
      return (
        <DialogTrigger>
          <Button>Delete</Button>
          <Dialog
            aria-label="Delete note"
            onOpenChange={(next) => {
              if (!next && !confirmed.current) onCancel();
              if (next) confirmed.current = false;
            }}
          >
            {({ close }) => (
              <DialogContent>
                <Button
                  onPress={() => {
                    confirmed.current = true;
                    close();
                  }}
                >
                  Confirm
                </Button>
              </DialogContent>
            )}
          </Dialog>
        </DialogTrigger>
      );
    }
    const { getByRole } = render(<Confirm />);
    act(() => getByRole('button', { name: 'Delete' }).click());
    act(() => getByRole('button', { name: 'Confirm' }).click());
    expect(onCancel).not.toHaveBeenCalled();
    act(() => getByRole('button', { name: 'Delete' }).click());
    act(() => {
      fireEvent.keyDown(getByRole('alertdialog'), { key: 'Escape' });
    });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('a modal sheet in a SheetTrigger hears its own opening and Back through its onOpenChange', async () => {
    const onOpenChange = vi.fn();
    const { getByRole } = render(
      <SheetTrigger>
        <Button>Share</Button>
        <BottomSheet onOpenChange={onOpenChange} aria-label="Share">
          Text
        </BottomSheet>
      </SheetTrigger>,
    );
    act(() => getByRole('button', { name: 'Share' }).click());
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    await back();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(onOpenChange).toHaveBeenCalledTimes(2);
  });

  it('SearchBar: Back closes the full-screen view', async () => {
    const onExpandedChange = vi.fn();
    render(
      <SearchBar
        aria-label="Search notes"
        view="full-screen"
        expanded
        onExpandedChange={onExpandedChange}
      />,
    );
    await back();
    expect(onExpandedChange).toHaveBeenCalledWith(false);
  });

  it('SearchBar: the docked view and closeOnBack={false} add no entry', () => {
    const before = history.length;
    const { unmount } = render(<SearchBar aria-label="Search notes" view="docked" expanded />);
    unmount();
    render(<SearchBar aria-label="Search notes" view="full-screen" expanded closeOnBack={false} />);
    expect(history.length).toBe(before);
  });

  it('NavigationRail: Back collapses the modal rail', async () => {
    const onExpandedChange = vi.fn();
    render(
      <NavigationRail modal expanded onExpandedChange={onExpandedChange} aria-label="Main">
        <NavigationRailItem icon={<span />} href="/">
          Home
        </NavigationRailItem>
      </NavigationRail>,
    );
    await back();
    expect(onExpandedChange).toHaveBeenCalledWith(false);
  });

  it('NavigationRail: an inline rail adds no entry', () => {
    const before = history.length;
    render(
      <NavigationRail expanded aria-label="Main">
        <NavigationRailItem icon={<span />} href="/">
          Home
        </NavigationRailItem>
      </NavigationRail>,
    );
    expect(history.length).toBe(before);
  });
});

describe("Back closes a field's picker dialog", () => {
  beforeEach(() => {
    resetCloseOnBackForTests();
    history.pushState({}, '');
  });
  afterEach(() => {
    resetCloseOnBackForTests();
    setMediaQueries({ [COMPACT_WINDOW]: false });
  });

  const fields = {
    // A compact window: the date field's full-screen picker dialog.
    DateField: (props: { onOpenChange: (open: boolean) => void; closeOnBack?: boolean }) => (
      <DateField label="Date" open {...props} />
    ),
    TimeField: (props: { onOpenChange: (open: boolean) => void; closeOnBack?: boolean }) => (
      <TimeField label="Opens at" open {...props} />
    ),
  };

  for (const [name, Field] of Object.entries(fields)) {
    it(`${name}: Back closes it`, async () => {
      setMediaQueries({ [COMPACT_WINDOW]: true });
      const onOpenChange = vi.fn();
      const { findByRole } = render(<Field onOpenChange={onOpenChange} />);
      // The dialog loads on demand.
      await findByRole('dialog');
      await waitFor(() =>
        expect((history.state as Record<string, unknown>).__windmorphOverlay).toMatchObject({
          open: [expect.any(String)],
        }),
      );
      await back();
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it(`${name}: closeOnBack={false} adds no entry`, async () => {
      setMediaQueries({ [COMPACT_WINDOW]: true });
      const before = history.length;
      const { findByRole } = render(<Field onOpenChange={() => {}} closeOnBack={false} />);
      await findByRole('dialog');
      expect(history.length).toBe(before);
      expect((history.state as Record<string, unknown>).__windmorphOverlay).toBeUndefined();
    });
  }
});
