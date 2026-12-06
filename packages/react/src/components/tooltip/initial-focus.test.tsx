import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { Button } from '../button/Button';
import { InputChip } from '../chip/Chip';
import { ChipSet } from '../chip/ChipSet';
import { Dialog, DialogTrigger } from '../dialog/Dialog';
import { IconButton } from '../icon-button/IconButton';
import { Menu, MenuItem, MenuTrigger } from '../menu/Menu';
import { BottomSheet } from '../sheet/BottomSheet';
import { SheetTrigger } from '../sheet/SheetTrigger';
import { SideSheet } from '../sheet/SideSheet';
import { RichTooltip, RichTooltipTrigger, Tooltip, TooltipTrigger } from './Tooltip';

const Star = () => <svg data-testid="star" />;

/** Lets a tooltip that opened load and render. */
const flush = () => act(() => new Promise((resolve) => setTimeout(resolve, 30)));

async function openWithKeyboard(trigger: string) {
  const user = userEvent.setup();
  await user.tab();
  expect(screen.getByRole('button', { name: trigger })).toHaveFocus();
  await user.keyboard('{Enter}');
  return user;
}

const surfaces: [string, ReactNode][] = [
  [
    'a side sheet',
    <SheetTrigger key="side">
      <Button>Open</Button>
      <SideSheet title="Files">
        <Button>Share</Button>
      </SideSheet>
    </SheetTrigger>,
  ],
  [
    'a dialog',
    <DialogTrigger key="dialog">
      <Button>Open</Button>
      <Dialog role="dialog" aria-label="Files">
        <IconButton icon={<Star />} aria-label="Close" />
        <Button>Save</Button>
      </Dialog>
    </DialogTrigger>,
  ],
];

describe("a surface's initial focus on an icon button", () => {
  for (const [name, surface] of surfaces) {
    it(`opens ${name} from the keyboard without the button's tooltip, so one Escape closes it`, async () => {
      render(surface);
      const user = await openWithKeyboard('Open');
      const dialog = await screen.findByRole('dialog');
      const close = screen.getByRole('button', { name: 'Close' });
      await waitFor(() => expect(close).toHaveFocus());
      await flush();
      expect(screen.queryByRole('tooltip')).toBeNull();
      // Still keyboard focus: the ring shows.
      expect(close).toHaveAttribute('data-focus-visible');
      await user.keyboard('{Escape}');
      await waitFor(() => expect(dialog).not.toBeInTheDocument());
    });
  }

  it('shows the tooltip when the person moves back to the button', async () => {
    render(surfaces[0]![1]);
    const user = await openWithKeyboard('Open');
    const close = await screen.findByRole('button', { name: 'Close' });
    await waitFor(() => expect(close).toHaveFocus());
    await user.tab({ shift: true });
    expect(close).not.toHaveFocus();
    await user.tab();
    expect(close).toHaveFocus();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Close');
  });

  it('still opens a tooltip that describes the first control, for its description', async () => {
    for (const [name, trigger] of [
      [
        'plain',
        <TooltipTrigger key="plain">
          <IconButton icon={<Star />} aria-label="Share" tooltip={false} />
          <Tooltip>Share with your team</Tooltip>
        </TooltipTrigger>,
      ],
      [
        'rich',
        <RichTooltipTrigger key="rich">
          <IconButton icon={<Star />} aria-label="Share" tooltip={false} />
          <RichTooltip title="Share">Share with your team</RichTooltip>
        </RichTooltipTrigger>,
      ],
    ] as const) {
      const { unmount } = render(
        <DialogTrigger>
          <Button>Open</Button>
          <Dialog role="dialog" aria-label="Files">
            {trigger}
          </Dialog>
        </DialogTrigger>,
      );
      await openWithKeyboard('Open');
      const share = await screen.findByRole('button', { name: 'Share' });
      await waitFor(() => expect(share).toHaveFocus());
      expect(await screen.findByRole('tooltip'), name).toHaveTextContent('Share with your team');
      expect(share).toHaveAccessibleDescription(expect.stringContaining('Share with your team'));
      unmount();
    }
  });
});

/** A side sheet whose header is a contextual bar while files are selected (M3's contextual top bar). */
function ContextualSheet({
  variant = 'modal',
  first,
}: {
  variant?: 'modal' | 'standard';
  /** The first control of the normal header, in place of the close button. */
  first?: ReactNode;
}) {
  const [selected, setSelected] = useState(2);
  const selecting = selected > 0;
  const sheet = (
    <SideSheet
      variant={variant}
      aria-label="Files"
      title={selecting ? `${selected} selected` : 'Files'}
      closeButton={!selecting && !first}
      onBack={selecting ? () => setSelected(0) : undefined}
      labels={{ back: 'Clear selection' }}
      actions={selecting ? <SelfRemovingDelete /> : first}
    >
      Content
    </SideSheet>
  );
  return variant === 'modal' ? (
    <SheetTrigger>
      <Button>Open</Button>
      {sheet}
    </SheetTrigger>
  ) : (
    <>
      <Button>Before</Button>
      {sheet}
    </>
  );
}

/** An action that removes itself through its own state, without the sheet rendering again. */
function SelfRemovingDelete() {
  const [gone, setGone] = useState(false);
  return gone ? null : (
    <IconButton icon={<Star />} aria-label="Delete" onPress={() => setGone(true)} />
  );
}

describe('a control that leaves a side sheet with focus', () => {
  it("hands focus to the sheet's new first control without its tooltip, so one Escape closes it", async () => {
    render(<ContextualSheet />);
    const user = await openWithKeyboard('Open');
    const dialog = await screen.findByRole('dialog');
    const clear = screen.getByRole('button', { name: 'Clear selection' });
    await waitFor(() => expect(clear).toHaveFocus());
    await user.keyboard('{Enter}');
    const close = screen.getByRole('button', { name: 'Close' });
    expect(close).toHaveFocus();
    await flush();
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(close).toHaveAttribute('data-focus-visible');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
  });

  it('does the same for a control that removes itself through its own state', async () => {
    render(<ContextualSheet />);
    const user = await openWithKeyboard('Open');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Clear selection' })).toHaveFocus(),
    );
    await user.tab();
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveFocus();
    await flush();
    await user.keyboard('{Escape}');
    await user.keyboard('{Enter}');
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Clear selection' })).toHaveFocus();
    await flush();
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('keeps focus in a standard sheet rather than dropping it to the page', async () => {
    render(<ContextualSheet variant="standard" />);
    const user = userEvent.setup();
    const clear = screen.getByRole('button', { name: 'Clear selection' });
    act(() => clear.focus());
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    await flush();
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('leaves focus that moved out of the sheet where it is', async () => {
    function Outside() {
      const [selecting, setSelecting] = useState(true);
      return (
        <>
          <Button onPress={() => setSelecting(false)}>Done selecting</Button>
          <SideSheet
            variant="standard"
            aria-label="Files"
            title={selecting ? '2 selected' : 'Files'}
            closeButton={!selecting}
            onBack={selecting ? () => setSelecting(false) : undefined}
            labels={{ back: 'Clear selection' }}
          >
            Content
          </SideSheet>
        </>
      );
    }
    render(<Outside />);
    const user = userEvent.setup();
    act(() => screen.getByRole('button', { name: 'Clear selection' }).focus());
    await user.tab({ shift: true });
    const outside = screen.getByRole('button', { name: 'Done selecting' });
    expect(outside).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.queryByRole('button', { name: 'Clear selection' })).toBeNull();
    expect(outside).toHaveFocus();
  });

  it('leaves focus the person took off a standard sheet on the page when its control leaves later', async () => {
    function Later() {
      const [selecting, setSelecting] = useState(true);
      return (
        <>
          <Button onPress={() => setSelecting(false)}>Done selecting</Button>
          <SideSheet
            variant="standard"
            aria-label="Files"
            title={selecting ? '2 selected' : 'Files'}
            closeButton={!selecting}
            onBack={selecting ? () => setSelecting(false) : undefined}
            labels={{ back: 'Clear selection' }}
          >
            Content
          </SideSheet>
        </>
      );
    }
    render(<Later />);
    const clear = screen.getByRole('button', { name: 'Clear selection' });
    act(() => clear.focus());
    // A press on the page beside the sheet: focus goes to the page, not to another control.
    act(() => clear.blur());
    await act(async () => {});
    expect(document.body).toHaveFocus();
    act(() => screen.getByRole('button', { name: 'Done selecting' }).click());
    expect(screen.queryByRole('button', { name: 'Clear selection' })).toBeNull();
    await act(async () => {});
    expect(document.body).toHaveFocus();
  });

  it('leaves focus that the leaving control moved out of the sheet as it left', async () => {
    function Handoff() {
      const [editing, setEditing] = useState(false);
      return (
        <>
          <input aria-label="Name" id="name" />
          <SideSheet variant="standard" aria-label="Files" title="Files">
            {!editing && (
              <Button
                onPress={() => {
                  document.getElementById('name')?.focus();
                  setEditing(true);
                }}
              >
                Rename
              </Button>
            )}
          </SideSheet>
        </>
      );
    }
    render(<Handoff />);
    const user = userEvent.setup();
    act(() => screen.getByRole('button', { name: 'Rename' }).focus());
    await user.keyboard('{Enter}');
    expect(screen.queryByRole('button', { name: 'Rename' })).toBeNull();
    await act(async () => {});
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
  });

  it("leaves a part's own recovery alone: a chip set mounted later moves to the next chip", async () => {
    function Recipients() {
      const [names, setNames] = useState(['Alex', 'Sam']);
      return (
        <ChipSet aria-label="Recipients">
          {names.map((name) => (
            <InputChip
              key={name}
              onRemove={() => setNames((all) => all.filter((other) => other !== name))}
            >
              {name}
            </InputChip>
          ))}
        </ChipSet>
      );
    }
    function Later() {
      const [shown, setShown] = useState(false);
      return (
        <SideSheet variant="standard" aria-label="Files" title="Files">
          <Button onPress={() => setShown(true)}>Add recipients</Button>
          {shown && <Recipients />}
        </SideSheet>
      );
    }
    render(<Later />);
    const user = userEvent.setup();
    act(() => screen.getByRole('button', { name: 'Add recipients' }).click());
    act(() => screen.getByRole('button', { name: 'Remove Alex' }).focus());
    await user.keyboard('{Delete}');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Remove Sam' })).toHaveFocus());
    await act(async () => {});
    expect(screen.getByRole('button', { name: 'Remove Sam' })).toHaveFocus();
  });

  it('still opens a tooltip that describes the new first control', async () => {
    render(
      <ContextualSheet
        first={
          <TooltipTrigger>
            <IconButton icon={<Star />} aria-label="Share" tooltip={false} />
            <Tooltip>Share with your team</Tooltip>
          </TooltipTrigger>
        }
      />,
    );
    const user = await openWithKeyboard('Open');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Clear selection' })).toHaveFocus(),
    );
    await user.keyboard('{Enter}');
    const share = screen.getByRole('button', { name: 'Share' });
    expect(share).toHaveFocus();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Share with your team');
  });
});

/** A step whose button leaves when pressed, as a wizard's Next replaced by the next step's. */
function Steps() {
  const [step, setStep] = useState(1);
  return step === 1 ? <Button onPress={() => setStep(2)}>Next</Button> : <p>Step 2</p>;
}

describe('a control that leaves a dialog or bottom sheet with focus', () => {
  const modal: [string, ReactNode][] = [
    [
      'a dialog',
      <DialogTrigger key="dialog">
        <Button>Open</Button>
        <Dialog role="dialog" aria-label="Setup">
          <IconButton icon={<Star />} aria-label="Help" />
          <Steps />
        </Dialog>
      </DialogTrigger>,
    ],
    [
      'a modal bottom sheet',
      <SheetTrigger key="bottom">
        <Button>Open</Button>
        <BottomSheet aria-label="Setup" dragHandle={false}>
          <IconButton icon={<Star />} aria-label="Help" />
          <Steps />
        </BottomSheet>
      </SheetTrigger>,
    ],
  ];
  for (const [name, surface] of modal) {
    it(`hands focus in ${name} to its first control without its tooltip, so one Escape closes it`, async () => {
      render(surface);
      const user = await openWithKeyboard('Open');
      const dialog = await screen.findByRole('dialog');
      const help = screen.getByRole('button', { name: 'Help' });
      await waitFor(() => expect(help).toHaveFocus());
      await user.tab();
      expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
      await user.keyboard('{Enter}');
      expect(screen.getByText('Step 2')).toBeInTheDocument();
      // At once, not React Aria's scope a frame later as keyboard focus, which opens the tooltip.
      expect(help).toHaveFocus();
      await flush();
      expect(screen.queryByRole('tooltip')).toBeNull();
      expect(help).toHaveAttribute('data-focus-visible');
      await user.keyboard('{Escape}');
      await waitFor(() => expect(dialog).not.toBeInTheDocument());
    });
  }

  it('keeps focus in a standard bottom sheet rather than dropping it to the page', async () => {
    render(
      <BottomSheet
        variant="standard"
        aria-label="Setup"
        dragHandle={false}
        defaultDetent="expanded"
      >
        <IconButton icon={<Star />} aria-label="Help" />
        <Steps />
      </BottomSheet>,
    );
    const user = userEvent.setup();
    act(() => screen.getByRole('button', { name: 'Next' }).focus());
    await user.keyboard('{Enter}');
    expect(screen.getByText('Step 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Help' })).toHaveFocus();
    await flush();
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});

/** Rows whose menu's Remove removes the row, and with it the menu's trigger. */
function RowsWithMenus() {
  const [rows, setRows] = useState(['Budget', 'Notes']);
  return rows.map((row) => (
    <MenuTrigger key={row}>
      <IconButton icon={<Star />} aria-label={`More for ${row}`} />
      <Menu
        aria-label={row}
        onAction={() => setRows((all) => all.filter((other) => other !== row))}
      >
        <MenuItem key="remove">Remove</MenuItem>
      </Menu>
    </MenuTrigger>
  ));
}

describe('a trigger that leaves while its menu holds focus', () => {
  const cases: [string, ReactNode, boolean][] = [
    [
      'a dialog',
      <DialogTrigger key="dialog">
        <Button>Open</Button>
        <Dialog role="dialog" aria-label="Files">
          <IconButton icon={<Star />} aria-label="Help" />
          <RowsWithMenus />
        </Dialog>
      </DialogTrigger>,
      true,
    ],
    [
      'a standard side sheet',
      <SideSheet
        key="side"
        variant="standard"
        aria-label="Files"
        title="Files"
        closeButton={false}
        actions={<IconButton icon={<Star />} aria-label="Help" />}
      >
        <RowsWithMenus />
      </SideSheet>,
      false,
    ],
  ];
  for (const [name, surface, modal] of cases) {
    it(`hands focus in ${name} to its first control once the menu closes, never to the page`, async () => {
      render(surface);
      const user = userEvent.setup();
      if (modal) {
        await openWithKeyboard('Open');
        await waitFor(() => expect(screen.getByRole('button', { name: 'Help' })).toHaveFocus());
      }
      act(() => screen.getByRole('button', { name: 'More for Notes' }).focus());
      await user.keyboard('{Enter}');
      await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Remove' })).toHaveFocus());
      await user.keyboard('{Enter}');
      await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
      expect(screen.queryByRole('button', { name: 'More for Notes' })).toBeNull();
      await waitFor(() => expect(screen.getByRole('button', { name: 'Help' })).toHaveFocus());
      await flush();
      expect(screen.getByRole('button', { name: 'Help' })).toHaveFocus();
      expect(screen.queryByRole('tooltip')).toBeNull();
    });
  }
});

describe('focus after removal leaves the page alone', () => {
  it('when an expanded disclosure the person left for the page goes later', async () => {
    function Disclosure() {
      const [shown, setShown] = useState(true);
      return (
        <>
          <Button onPress={() => setShown(false)}>Hide details</Button>
          <SideSheet variant="standard" aria-label="Files" title="Files">
            {shown && (
              <button type="button" aria-expanded="true" aria-controls="details">
                Details
              </button>
            )}
            <p id="details">Created today</p>
          </SideSheet>
        </>
      );
    }
    render(<Disclosure />);
    const details = screen.getByRole('button', { name: 'Details' });
    act(() => details.focus());
    act(() => details.blur());
    await act(async () => {});
    act(() => screen.getByRole('button', { name: 'Hide details' }).click());
    expect(screen.queryByRole('button', { name: 'Details' })).toBeNull();
    await act(async () => {});
    expect(document.body).toHaveFocus();
  });

  it("once focus moved on from a gone trigger's popup, when the popup closes later", async () => {
    function Popup() {
      const [trigger, setTrigger] = useState(true);
      const [open, setOpen] = useState(true);
      return (
        <>
          <input aria-label="Search" />
          <Button onPress={() => setOpen(false)}>Close list</Button>
          <SideSheet
            variant="standard"
            aria-label="Files"
            title="Files"
            closeButton={false}
            actions={<IconButton icon={<Star />} aria-label="Help" />}
          >
            {trigger && (
              <button type="button" aria-expanded={open} aria-controls="list">
                Sort
              </button>
            )}
          </SideSheet>
          {open && (
            <div id="list">
              <button type="button" onClick={() => setTrigger(false)}>
                Remove sort
              </button>
            </div>
          )}
        </>
      );
    }
    render(<Popup />);
    act(() => screen.getByRole('button', { name: 'Sort' }).focus());
    const item = screen.getByRole('button', { name: 'Remove sort' });
    act(() => item.focus());
    act(() => item.click());
    await act(async () => {});
    expect(screen.queryByRole('button', { name: 'Sort' })).toBeNull();
    // The person moves on to the page, then leaves that for the page itself.
    const search = screen.getByRole('textbox', { name: 'Search' });
    act(() => search.focus());
    act(() => search.blur());
    act(() => screen.getByRole('button', { name: 'Close list' }).click());
    act(() => (document.activeElement as HTMLElement | null)?.blur());
    await act(async () => {});
    expect(screen.queryByRole('button', { name: 'Remove sort' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Help' })).not.toHaveFocus();
  });
});
