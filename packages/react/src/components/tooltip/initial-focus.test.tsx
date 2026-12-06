import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { Button } from '../button/Button';
import { Dialog, DialogTrigger } from '../dialog/Dialog';
import { IconButton } from '../icon-button/IconButton';
import { SheetTrigger } from '../sheet/SheetTrigger';
import { SideSheet } from '../sheet/SideSheet';
// Loaded up front, so a tooltip that opens shows within the flush below.
import './Tooltip';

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
});
