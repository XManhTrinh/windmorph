import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../../test/axe';
import { LIVE_REGION_DELAY, prepareAnnouncer } from '../../utils/announce';
import { Button } from '../button/Button';
import { Dialog, DialogActions, DialogContent, DialogTitle, DialogTrigger } from '../dialog/Dialog';
import { Menu, MenuItem, MenuTrigger } from '../menu/Menu';
import { useState } from 'react';
import { Snackbar, SnackbarHost } from './Snackbar';
import { durationMillis, SnackbarHostState } from './snackbar-state';

describe('SnackbarHostState', () => {
  it('shows snackbars one at a time and resolves how each ended', async () => {
    const state = new SnackbarHostState();
    const first = state.showSnackbar({ message: 'One', actionLabel: 'Undo' });
    const second = state.showSnackbar('Two');
    expect(state.currentSnackbarData?.visuals.message).toBe('One');
    state.currentSnackbarData!.performAction();
    await expect(first).resolves.toBe('action-performed');
    expect(state.currentSnackbarData?.visuals.message).toBe('Two');
    state.currentSnackbarData!.dismiss();
    await expect(second).resolves.toBe('dismissed');
    expect(state.currentSnackbarData).toBeNull();
  });

  it('uses Compose’s durations, and never times out a snackbar with an action', () => {
    expect(durationMillis({ message: 'a' })).toBe(4000);
    expect(durationMillis({ message: 'a', duration: 'long' })).toBe(10000);
    expect(durationMillis({ message: 'a', actionLabel: 'Undo' })).toBe(Infinity);
    expect(durationMillis({ message: 'a', actionLabel: 'Undo', duration: 'short' })).toBe(Infinity);
  });

  it('can replace the snackbar on screen instead of queueing', async () => {
    const state = new SnackbarHostState();
    const first = state.showSnackbar('Uploading 1 file');
    const later = state.showSnackbar('Queued');
    const second = state.showSnackbar('Uploading 2 files', { replace: true });
    await expect(first).resolves.toBe('dismissed');
    expect(state.currentSnackbarData?.visuals.message).toBe('Uploading 2 files');
    state.currentSnackbarData!.dismiss();
    await expect(second).resolves.toBe('dismissed');
    expect(state.currentSnackbarData?.visuals.message).toBe('Queued');
    state.currentSnackbarData!.dismiss();
    await later;
  });
});

describe('Snackbar', () => {
  it('lets consumer classes replace the token classes', () => {
    render(
      <Snackbar
        actionLabel="Undo"
        data-testid="bar"
        className="bg-surface-container text-on-surface rounded-corner-small shadow-elevation-1"
        classNames={{ action: 'text-primary' }}
      >
        Message archived
      </Snackbar>,
    );
    const bar = screen.getByTestId('bar');
    expect(bar).toHaveClass(
      'bg-surface-container',
      'text-on-surface',
      'rounded-corner-small',
      'shadow-elevation-1',
    );
    expect(bar).not.toHaveClass(
      'bg-[var(--_md-comp-snackbar-container-color)]',
      'text-[color:var(--_md-comp-snackbar-supporting-text-color)]',
      'rounded-[var(--_md-comp-snackbar-container-shape)]',
      'shadow-[shadow:var(--_md-comp-snackbar-container-elevation)]',
    );
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveClass('text-primary');
  });

  it('shows a message with an action and a dismiss button', async () => {
    const onAction = vi.fn();
    const onClose = vi.fn();
    const { container } = render(
      <Snackbar actionLabel="Undo" onAction={onAction} onClose={onClose} data-testid="bar">
        Message archived
      </Snackbar>,
    );
    const bar = screen.getByTestId('bar');
    expect(bar).toHaveClass(
      'bg-[var(--_md-comp-snackbar-container-color)]',
      'text-[color:var(--_md-comp-snackbar-supporting-text-color)]',
      'text-body-medium',
      'rounded-[var(--_md-comp-snackbar-container-shape)]',
      'shadow-[shadow:var(--_md-comp-snackbar-container-elevation)]',
      'min-h-[48px]',
      'max-w-[600px]',
      'ps-[16px]',
    );
    expect(bar).not.toHaveClass('pe-[8px]');
    expect(bar).toHaveAttribute('data-tokens', 'md-comp-snackbar');
    const action = screen.getByRole('button', { name: 'Undo' });
    expect(action).toHaveAttribute('data-slot', 'action');
    expect(action).toHaveClass('text-[color:var(--_md-comp-snackbar-action-label-text-color)]');
    const dismiss = screen.getByRole('button', { name: 'Dismiss' });
    expect(dismiss).toHaveAttribute('data-slot', 'dismiss');
    expect(dismiss).toHaveClass('text-[color:var(--_md-comp-snackbar-icon-color)]');
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onAction).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onClose).toHaveBeenCalledOnce();
    screen.getByRole('button', { name: 'Undo' }).focus();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(await axeViolations(container)).toEqual([]);
  });

  it('names the dismiss button from labels', () => {
    const { rerender } = render(<Snackbar onClose={() => {}}>Draft kept</Snackbar>);
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeInTheDocument();
    rerender(
      <Snackbar onClose={() => {}} labels={{ dismiss: 'Close message' }}>
        Draft kept
      </Snackbar>,
    );
    expect(screen.getByRole('button', { name: 'Close message' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull();
  });

  it('pads 8px after the action without a dismiss button, and can stack the action', () => {
    const { rerender } = render(
      <Snackbar actionLabel="Retry" data-testid="bar">
        Connection lost
      </Snackbar>,
    );
    expect(screen.getByTestId('bar')).toHaveClass('pe-[8px]', 'items-center');
    rerender(
      <Snackbar actionLabel="Open settings" actionOnNewLine data-testid="bar">
        Connection lost
      </Snackbar>,
    );
    expect(screen.getByTestId('bar')).toHaveClass('flex-col');
    expect(screen.getByRole('button', { name: 'Open settings' }).parentElement).toHaveClass(
      'self-end',
      'pb-[4px]',
      'pe-[8px]',
    );
  });
});

/** Lets a newly mounted host's live region settle, as it does before showing snackbars. */
async function hostReady() {
  if (vi.isFakeTimers()) act(() => vi.advanceTimersByTime(LIVE_REGION_DELAY));
  else await act(() => new Promise((resolve) => setTimeout(resolve, LIVE_REGION_DELAY)));
}

describe('SnackbarHost', () => {
  afterEach(() => vi.useRealTimers());

  it('shows the current snackbar in a polite live region and resolves the action', async () => {
    const state = new SnackbarHostState();
    render(<SnackbarHost state={state} data-testid="host" />);
    await hostReady();
    expect(screen.getByTestId('host')).toHaveAttribute('aria-live', 'polite');
    let result: Promise<string> | undefined;
    act(() => {
      result = state.showSnackbar({ message: 'Archived', actionLabel: 'Undo' });
    });
    expect(screen.getByText('Archived')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await expect(result).resolves.toBe('action-performed');
    // The leaving snackbar is inert while it fades out.
    expect(screen.getByText('Archived').closest('[inert]')).not.toBeNull();
  });

  it('dismisses a short snackbar after 4s, pausing while hovered', async () => {
    vi.useFakeTimers();
    const state = new SnackbarHostState();
    render(<SnackbarHost state={state} />);
    await hostReady();
    const done = vi.fn();
    act(() => {
      void state.showSnackbar('Saved').then(done);
    });
    const item = screen.getByText('Saved').closest('[class*="p-[12px]"]')!;
    fireEvent.pointerEnter(item);
    act(() => vi.advanceTimersByTime(5000));
    expect(state.currentSnackbarData).not.toBeNull();
    fireEvent.pointerLeave(item);
    act(() => vi.advanceTimersByTime(3999));
    expect(state.currentSnackbarData).not.toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(state.currentSnackbarData).toBeNull();
  });

  it('passes its labels to each default snackbar', async () => {
    const state = new SnackbarHostState();
    render(<SnackbarHost state={state} labels={{ dismiss: 'Close message' }} />);
    await hostReady();
    act(() => {
      void state.showSnackbar({ message: 'Photo uploaded', withDismissAction: true });
    });
    expect(screen.getByRole('button', { name: 'Close message' })).toBeInTheDocument();
  });

  it('dismisses on Escape even without the × button', async () => {
    const state = new SnackbarHostState();
    render(<SnackbarHost state={state} />);
    await hostReady();
    let result: Promise<string> | undefined;
    act(() => {
      result = state.showSnackbar({ message: 'Archived', actionLabel: 'Undo' });
    });
    expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull();
    act(() => screen.getByRole('button', { name: 'Undo' }).focus());
    await userEvent.keyboard('{Escape}');
    await expect(result).resolves.toBe('dismissed');
  });

  it('moves focus to an actionable snackbar with F6 and returns it when it leaves', async () => {
    const state = new SnackbarHostState();
    const { container } = render(
      <>
        <button type="button">Archive</button>
        <SnackbarHost state={state} data-testid="host" />
      </>,
    );
    await hostReady();
    const archive = screen.getByRole('button', { name: 'Archive' });
    archive.focus();
    act(() => {
      void state.showSnackbar({ message: 'Archived', actionLabel: 'Undo' });
    });
    const item = screen.getByText('Archived').closest('[data-snackbar-id]')!;
    expect(item).toHaveAttribute('aria-keyshortcuts', 'F6');
    fireEvent.keyDown(document, { key: 'F6', code: 'F6' });
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveFocus();
    expect(await axeViolations(container)).toEqual([]);
    await userEvent.keyboard('{Enter}');
    expect(archive).toHaveFocus();
  });

  it('returns focus without scrolling the page to the element', async () => {
    const state = new SnackbarHostState();
    render(
      <>
        <button type="button">Archive</button>
        <SnackbarHost state={state} />
      </>,
    );
    await hostReady();
    const archive = screen.getByRole('button', { name: 'Archive' });
    archive.focus();
    act(() => {
      void state.showSnackbar({ message: 'Archived', actionLabel: 'Undo' });
    });
    fireEvent.keyDown(document, { key: 'F6', code: 'F6' });
    const focus = vi.spyOn(archive, 'focus');
    await userEvent.keyboard('{Escape}');
    expect(archive).toHaveFocus();
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('falls back to the next control in Tab order when the one focus came from is gone', async () => {
    const state = new SnackbarHostState();
    const List = ({ rows }: { rows: string[] }) => (
      <>
        <button type="button">Compose</button>
        {rows.map((row) => (
          <button key={row} type="button">
            {row}
          </button>
        ))}
        <SnackbarHost state={state} />
      </>
    );
    const { rerender } = render(<List rows={['Alex', 'Sam']} />);
    await hostReady();
    act(() => screen.getByRole('button', { name: 'Alex' }).focus());
    act(() => {
      void state.showSnackbar({ message: 'Archived', actionLabel: 'Undo' });
    });
    fireEvent.keyDown(document, { key: 'F6', code: 'F6' });
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveFocus();
    rerender(<List rows={['Sam']} />);
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Sam' })).toHaveFocus();

    // With nothing after it, the control before it.
    act(() => screen.getByRole('button', { name: 'Sam' }).focus());
    act(() => {
      void state.showSnackbar({ message: 'Archived', actionLabel: 'Undo' });
    });
    fireEvent.keyDown(document, { key: 'F6', code: 'F6' });
    rerender(<List rows={[]} />);
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Compose' })).toHaveFocus();
  });

  it('can change or turn off the shortcut, and leaves snackbars without actions alone', async () => {
    const state = new SnackbarHostState();
    const { rerender } = render(<SnackbarHost state={state} focusShortcut={false} />);
    await hostReady();
    act(() => {
      void state.showSnackbar({ message: 'Archived', actionLabel: 'Undo' });
    });
    fireEvent.keyDown(document, { key: 'F6', code: 'F6' });
    expect(screen.getByRole('button', { name: 'Undo' })).not.toHaveFocus();
    rerender(<SnackbarHost state={state} focusShortcut="Control+Shift+S" />);
    fireEvent.keyDown(document, { key: 'S', code: 'KeyS', ctrlKey: true, shiftKey: true });
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveFocus();
    act(() => state.currentSnackbarData!.dismiss());
    act(() => {
      void state.showSnackbar('Saved');
    });
    expect(screen.getByText('Saved').closest('[data-snackbar-id]')).not.toHaveAttribute(
      'aria-keyshortcuts',
    );
  });

  it('expands upward with a clip instead of scaling', async () => {
    const state = new SnackbarHostState();
    render(<SnackbarHost state={state} />);
    await hostReady();
    act(() => {
      void state.showSnackbar('Saved');
    });
    const item = screen.getByText('Saved').closest('[data-snackbar-id]')!;
    expect(item.className).toContain('starting:[clip-path:inset(100%_-32px_-32px_-32px)]');
    expect(item.className).not.toMatch(/scale/);
  });

  it('removes a snackbar once it has faded out', async () => {
    vi.useFakeTimers();
    const state = new SnackbarHostState();
    render(<SnackbarHost state={state} />);
    await hostReady();
    act(() => {
      void state.showSnackbar({ message: 'Bye', withDismissAction: true });
    });
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.getByText('Bye')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.queryByText('Bye')).toBeNull();
  });

  it('renders its live region empty first, so a snackbar shown before it mounts is announced', () => {
    vi.useFakeTimers();
    const state = new SnackbarHostState();
    // Shown at launch, before the host is on the page.
    void state.showSnackbar('Welcome back');
    render(<SnackbarHost state={state} data-testid="host" />);
    const host = screen.getByTestId('host');
    expect(host).toHaveAttribute('aria-live', 'polite');
    expect(host).toBeEmptyDOMElement();
    act(() => vi.advanceTimersByTime(LIVE_REGION_DELAY - 1));
    expect(host).toBeEmptyDOMElement();
    act(() => vi.advanceTimersByTime(1));
    expect(host).toHaveTextContent('Welcome back');
    // Its 4s starts once it's shown.
    act(() => vi.advanceTimersByTime(3999));
    expect(state.currentSnackbarData).not.toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(state.currentSnackbarData).toBeNull();
  });

  it('announces through its own region, not a second one', async () => {
    document.querySelector('[data-windmorph-announcer]')?.remove();
    const state = new SnackbarHostState();
    render(<SnackbarHost state={state} />);
    await hostReady();
    act(() => {
      void state.showSnackbar('Saved');
    });
    await new Promise((resolve) => setTimeout(resolve, LIVE_REGION_DELAY + 50));
    expect(document.querySelector('[data-windmorph-announcer]')?.textContent ?? '').toBe('');
  });
});

/** The element's nearest ancestor (or itself) that an open overlay hid, as `inert` or `aria-hidden`. */
const hiddenBy = (element: Element) => element.closest('[inert], [aria-hidden="true"]');

describe('SnackbarHost beside an open overlay', () => {
  it('stays announced and reachable while a modal dialog is open', async () => {
    const state = new SnackbarHostState();
    render(
      <>
        <Button>Behind</Button>
        <Dialog defaultOpen>
          <DialogTitle>Rename file</DialogTitle>
          <DialogContent>
            <input aria-label="Name" autoFocus />
          </DialogContent>
          <DialogActions>
            <Button variant="text">Save</Button>
          </DialogActions>
        </Dialog>
        <SnackbarHost state={state} data-testid="host" />
      </>,
    );
    await hostReady();
    const name = await screen.findByRole('textbox', { name: 'Name' });
    await waitFor(() => expect(name).toHaveFocus());
    // The page behind the dialog is hidden, so the checks below aren't empty.
    expect(hiddenBy(screen.getByText('Behind'))).not.toBeNull();

    act(() => {
      void state.showSnackbar({ message: 'Couldn’t rename the file', actionLabel: 'Retry' });
    });
    const host = screen.getByTestId('host');
    expect(host).toHaveAttribute('aria-live', 'polite');
    expect(hiddenBy(host)).toBeNull();
    expect(hiddenBy(screen.getByText('Couldn’t rename the file'))).toBeNull();

    // F6 reaches the action, and the dialog's focus trap lets it stay there.
    const retry = screen.getByRole('button', { name: 'Retry' });
    await userEvent.keyboard('{F6}');
    expect(retry).toHaveFocus();
    // Escape dismisses only the snackbar; focus goes back into the dialog.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(name).toHaveFocus());
    expect(screen.getByRole('alertdialog', { name: 'Rename file' })).toBeInTheDocument();
  });

  it("returns focus to the dialog's trigger when the dialog closed while focus was in the snackbar", async () => {
    const state = new SnackbarHostState();
    let setOpen: (open: boolean) => void = () => {};
    function Page() {
      const [open, setOpenState] = useState(false);
      setOpen = setOpenState;
      return (
        <>
          <DialogTrigger open={open} onOpenChange={setOpenState}>
            <Button>Rename</Button>
            <Dialog aria-label="Rename file">
              <DialogContent>
                <Button variant="text">Clear</Button>
                <input aria-label="Name" autoFocus />
                <Button variant="text">Save</Button>
                {Array.from({ length: 10 }, (_, index) => (
                  <input key={index} aria-label={`Tag ${index + 1}`} />
                ))}
              </DialogContent>
            </Dialog>
          </DialogTrigger>
          <SnackbarHost state={state} />
        </>
      );
    }
    render(<Page />);
    await hostReady();
    const rename = screen.getByRole('button', { name: 'Rename' });
    await userEvent.click(rename);
    const name = await screen.findByRole('textbox', { name: 'Name' });
    await waitFor(() => expect(name).toHaveFocus());
    // Focus moves through more controls inside the dialog than the host remembers: the
    // trigger, hidden behind the dialog, is never the one forgotten.
    for (let i = 0; i < 11; i++) await userEvent.tab();
    expect(screen.getByRole('textbox', { name: 'Tag 10' })).toHaveFocus();
    act(() => {
      void state.showSnackbar({ message: 'Couldn’t rename the file', actionLabel: 'Retry' });
    });
    const retry = screen.getByRole('button', { name: 'Retry' });
    await userEvent.keyboard('{F6}');
    expect(retry).toHaveFocus();
    // The dialog closes (Back, say) while focus is in the snackbar: its focus scope doesn't
    // restore focus, since focus isn't inside it, and the element focus came from and its
    // neighbours in the Tab order (Clear and Save) went with the dialog.
    act(() => setOpen(false));
    await waitFor(() => expect(name).not.toBeInTheDocument());
    expect(retry).toHaveFocus();
    // Escape dismisses the snackbar, and focus goes to the dialog's trigger, not the page.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(rename).toHaveFocus());
  });

  it('never returns focus into a dialog that is still animating out', async () => {
    const state = new SnackbarHostState();
    let setOpen: (open: boolean) => void = () => {};
    function Page() {
      const [open, setOpenState] = useState(false);
      setOpen = setOpenState;
      return (
        <>
          <DialogTrigger open={open} onOpenChange={setOpenState}>
            <Button>Rename</Button>
            <Dialog aria-label="Rename file">
              <DialogContent>
                <input aria-label="Name" autoFocus />
              </DialogContent>
            </Dialog>
          </DialogTrigger>
          <SnackbarHost state={state} />
        </>
      );
    }
    render(<Page />);
    await hostReady();
    const rename = screen.getByRole('button', { name: 'Rename' });
    await userEvent.click(rename);
    const name = await screen.findByRole('textbox', { name: 'Name' });
    await waitFor(() => expect(name).toHaveFocus());
    act(() => {
      void state.showSnackbar({ message: 'Couldn’t rename the file', actionLabel: 'Retry' });
    });
    await userEvent.keyboard('{F6}');
    expect(screen.getByRole('button', { name: 'Retry' })).toHaveFocus();
    act(() => setOpen(false));
    // Escape while the dialog fades out: the field focus came from is still in the page, but
    // leaving, so focus goes to the dialog's trigger rather than into the closing dialog.
    await userEvent.keyboard('{Escape}');
    expect(name.closest('[data-exiting]')).not.toBeNull();
    expect(rename).toHaveFocus();
  });

  it('skips an element of the history that won’t take focus', async () => {
    const state = new SnackbarHostState();
    let close: () => void = () => {};
    function Page() {
      const [open, setOpen] = useState(false);
      const [toolbar, setToolbar] = useState(true);
      close = () => {
        setOpen(false);
        setToolbar(false);
      };
      return (
        <>
          <Button>Search</Button>
          <div style={toolbar ? undefined : { display: 'none' }}>
            <DialogTrigger open={open} onOpenChange={setOpen}>
              <Button>Rename</Button>
              <Dialog aria-label="Rename file" instant>
                <DialogContent>
                  <input aria-label="Name" autoFocus />
                </DialogContent>
              </Dialog>
            </DialogTrigger>
          </div>
          <SnackbarHost state={state} />
        </>
      );
    }
    render(<Page />);
    await hostReady();
    const search = screen.getByRole('button', { name: 'Search' });
    act(() => search.focus());
    await userEvent.click(screen.getByRole('button', { name: 'Rename' }));
    const name = await screen.findByRole('textbox', { name: 'Name' });
    await waitFor(() => expect(name).toHaveFocus());
    act(() => {
      void state.showSnackbar({ message: 'Couldn’t rename the file', actionLabel: 'Retry' });
    });
    await userEvent.keyboard('{F6}');
    expect(screen.getByRole('button', { name: 'Retry' })).toHaveFocus();
    // The dialog closes and hides the bar holding its trigger: the trigger, the latest element
    // focused outside the dialog, is still in the page but can't take focus.
    act(() => close());
    await waitFor(() => expect(name).not.toBeInTheDocument());
    await userEvent.keyboard('{Escape}');
    expect(search).toHaveFocus();
  });

  it('stays announced while a menu is open, and pressing its action leaves the menu open', async () => {
    const state = new SnackbarHostState();
    render(
      <>
        <MenuTrigger>
          <Button>View</Button>
          <Menu
            aria-label="View"
            selectionMode="multiple"
            onSelectionChange={() =>
              void state.showSnackbar({ message: 'Couldn’t save the view', actionLabel: 'Retry' })
            }
          >
            <MenuItem key="sizes">Show sizes</MenuItem>
            <MenuItem key="dates">Show dates</MenuItem>
          </Menu>
        </MenuTrigger>
        <SnackbarHost state={state} data-testid="host" />
      </>,
    );
    await hostReady();
    await userEvent.click(screen.getByRole('button', { name: 'View' }));
    const menu = await screen.findByRole('menu', { name: 'View' });
    expect(hiddenBy(screen.getByText('View', { selector: 'button *, button' }))).not.toBeNull();

    await userEvent.click(within(menu).getByRole('menuitemcheckbox', { name: 'Show sizes' }));
    const host = screen.getByTestId('host');
    expect(hiddenBy(host)).toBeNull();
    expect(host).toHaveTextContent('Couldn’t save the view');
    // A press on the snackbar isn't a press outside the menu.
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.getByRole('menu', { name: 'View' })).toBeInTheDocument();
  });
});

describe('Snackbar without a host', () => {
  const announcer = () => document.querySelector('[data-windmorph-announcer]');
  // Earlier tests' snackbars announced into the page's region; start with none.
  beforeEach(() => announcer()?.remove());

  it('announces its message politely once the region is registered, and again when it changes', () => {
    vi.useFakeTimers();
    try {
      const { rerender, unmount } = render(
        <Snackbar actionLabel="Undo">Message archived</Snackbar>,
      );
      const region = announcer();
      expect(region).toHaveAttribute('aria-live', 'polite');
      // Empty while screen readers register it.
      expect(region).toBeEmptyDOMElement();
      act(() => vi.advanceTimersByTime(LIVE_REGION_DELAY));
      expect(region).toHaveTextContent(/^Message archived$/);
      // A re-render with the same message doesn't repeat it.
      rerender(<Snackbar actionLabel="Undo">Message archived</Snackbar>);
      expect(region?.childElementCount).toBe(1);
      rerender(<Snackbar actionLabel="Undo">2 messages archived</Snackbar>);
      expect(region?.lastElementChild).toHaveTextContent('2 messages archived');
      // Announcements are cleared after they've been read; the region stays for the next.
      act(() => vi.advanceTimersByTime(7000));
      expect(region).toBeEmptyDOMElement();
      unmount();
      render(<Snackbar>Saved</Snackbar>);
      expect(announcer()).toBe(region);
      expect(region).toHaveTextContent('Saved');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('The announcer beside an open overlay', () => {
  const announcer = () => document.querySelector('[data-windmorph-announcer]');
  beforeEach(() => announcer()?.remove());

  function OpenDialog({ children }: { children?: React.ReactNode }) {
    return (
      <>
        <Button>Behind</Button>
        <Dialog defaultOpen aria-label="Upload">
          <DialogContent>{children ?? <input aria-label="File" autoFocus />}</DialogContent>
        </Dialog>
      </>
    );
  }

  it('is never hidden when it was created before the overlay opened', async () => {
    prepareAnnouncer();
    render(<OpenDialog />);
    await screen.findByRole('textbox', { name: 'File' });
    expect(hiddenBy(screen.getByText('Behind'))).not.toBeNull();
    expect(hiddenBy(announcer()!)).toBeNull();
  });

  it('is never hidden when it is created while the overlay is open', async () => {
    render(<OpenDialog />);
    await screen.findByRole('textbox', { name: 'File' });
    expect(announcer()).toBeNull();
    // A snackbar shown without a host, mounted beside the open dialog, creates the region.
    render(<Snackbar>File uploaded</Snackbar>);
    // The overlay's watcher runs after the region goes in.
    await act(() => new Promise((resolve) => setTimeout(resolve, LIVE_REGION_DELAY + 20)));
    const region = announcer()!;
    expect(hiddenBy(region)).toBeNull();
    expect(region).toHaveTextContent('File uploaded');
  });
});
