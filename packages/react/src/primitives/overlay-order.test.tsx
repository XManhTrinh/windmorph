import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Activity, StrictMode, useRef, useState, type ReactNode, type RefObject } from 'react';
import { usePopover } from 'react-aria';
import { useOverlayTriggerState, type OverlayTriggerState } from 'react-stately';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Dialog, DialogContent } from '../components/dialog/Dialog';
import { Menu, MenuItem, MenuTrigger } from '../components/menu/Menu';
import { Button } from '../components/button/Button';
import { Overlay, useNestedOverlayState } from '../primitives';
import { resetCloseOnBackForTests } from '../utils/close-on-back';

// An overlay around others whose own effects run again while they're mounted: React runs an inner
// one's first, so the outer one ended on top, both were inert and Escape closed nothing
// (2026-12-26).

const NAMES = ['Trip', 'Stop', 'Note'];
const box = (name: string) => screen.getByRole('textbox', { name, hidden: true });
const hidden = (name: string) => box(name).closest('[inert], [aria-hidden="true"]') !== null;
const marks = () =>
  (history.state as { __windmorphOverlay?: { open: string[] } } | null)?.__windmorphOverlay?.open;

/** Dialogs inside each other, each with a text box named after it. */
function Nested({
  open,
  onClose,
  names = NAMES.slice(0, 2),
}: {
  open: readonly boolean[];
  onClose?: (name: string) => void;
  names?: readonly string[];
}): ReactNode {
  const [name, ...inner] = names;
  if (name === undefined) return null;
  return (
    <Dialog open={open[0]!} onOpenChange={() => onClose?.(name)} aria-label={name}>
      <DialogContent>
        <input aria-label={name} />
        <Nested open={open.slice(1)} onClose={onClose} names={inner} />
      </DialogContent>
    </Dialog>
  );
}

const escape = () => {
  const target = document.activeElement ?? document.body;
  fireEvent.keyDown(target, { key: 'Escape' });
  fireEvent.keyUp(target, { key: 'Escape' });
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

const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 60)));

const plain = (children: ReactNode) => children;
const strict = (children: ReactNode) => <StrictMode>{children}</StrictMode>;

describe('an overlay opened again around others', () => {
  beforeEach(() => {
    resetCloseOnBackForTests();
    history.pushState({}, '');
  });
  afterEach(() => resetCloseOnBackForTests());

  describe.each([
    ['', plain],
    [' in Strict Mode', strict],
  ])('%s', (_, wrap) => {
    it.each([2, 3])('%i dialogs in a page hidden and shown keep their order', async (count) => {
      const names = NAMES.slice(0, count);
      const last = names.at(-1)!;
      const closed: string[] = [];
      const page = (open: readonly boolean[], mode: 'visible' | 'hidden' = 'visible') =>
        wrap(
          <Activity mode={mode}>
            <Nested open={open} names={names} onClose={(name) => closed.push(name)} />
          </Activity>,
        );
      const { rerender } = render(page([true, false, false]));
      rerender(page([true, true, false]));
      rerender(page([true, true, true]));
      const input = box(last);
      act(() => input.focus());
      fireEvent.change(input, { target: { value: 'Lake' } });
      const entries = marks();
      expect(entries).toHaveLength(count);
      rerender(page([true, true, true], 'hidden'));
      await settle();
      rerender(page([true, true, true]));
      expect(names.map(hidden)).toEqual(names.map((name) => name !== last));
      await settle();
      expect(names.map(hidden)).toEqual(names.map((name) => name !== last));
      expect(box(last)).toBe(input);
      expect(input).toHaveValue('Lake');
      expect(input).toHaveFocus();
      expect(marks()).toEqual(entries);
      escape();
      expect(closed).toEqual([last]);
      await back();
      expect(closed).toEqual([last, last]);
    });

    it('a dialog opened again while it leaves lies under the one still open in it', async () => {
      const closed: string[] = [];
      const page = (open: readonly boolean[]) =>
        wrap(<Nested open={open} onClose={(name) => closed.push(name)} />);
      const { rerender } = render(page([true, false]));
      rerender(page([true, true]));
      const input = box('Stop');
      fireEvent.change(input, { target: { value: 'Lake' } });
      expect(input).toHaveFocus();
      const entries = marks();
      rerender(page([false, true]));
      rerender(page([true, true]));
      await settle();
      expect(['Trip', 'Stop'].map(hidden)).toEqual([true, false]);
      expect(box('Stop')).toBe(input);
      expect(input).toHaveValue('Lake');
      expect(input).toHaveFocus();
      expect(marks()).toEqual(entries);
      escape();
      expect(closed).toEqual(['Stop']);
      await back();
      expect(closed).toEqual(['Stop', 'Stop']);
      rerender(page([true, false]));
      await settle();
      closed.length = 0;
      await back();
      // The entry the inner one left is stepped over.
      await waitFor(() => expect(closed).toEqual(['Trip']));
    });

    it('two dialogs opened while the outer one leaves open in their order', async () => {
      const closed: string[] = [];
      const page = (open: readonly boolean[]) =>
        wrap(<Nested open={open} onClose={(name) => closed.push(name)} />);
      const { rerender } = render(page([true, false]));
      rerender(page([false, false]));
      rerender(page([true, true]));
      await settle();
      expect(['Trip', 'Stop'].map(hidden)).toEqual([true, false]);
      expect(box('Stop')).toHaveFocus();
      escape();
      expect(closed).toEqual(['Stop']);
      await back();
      expect(closed).toEqual(['Stop', 'Stop']);
    });

    it('a menu in a dialog in a page hidden and shown stays on top', async () => {
      const closed: string[] = [];
      const page = (mode: 'visible' | 'hidden', open = true) =>
        wrap(
          <Activity mode={mode}>
            <Dialog open onOpenChange={() => closed.push('dialog')} aria-label="Trip">
              <DialogContent>
                <input aria-label="Trip" />
                <MenuTrigger open={open} onOpenChange={() => closed.push('menu')}>
                  <Button>More</Button>
                  <Menu>
                    <MenuItem>Rename</MenuItem>
                    <MenuItem>Copy</MenuItem>
                  </Menu>
                </MenuTrigger>
              </DialogContent>
            </Dialog>
          </Activity>,
        );
      const { rerender } = render(page('visible', false));
      rerender(page('visible'));
      const item = screen.getByRole('menuitem', { name: 'Copy' });
      act(() => item.focus());
      rerender(page('hidden'));
      await settle();
      rerender(page('visible'));
      await settle();
      expect(screen.getByRole('menuitem', { name: 'Copy' })).toBe(item);
      expect(item.closest('[inert], [aria-hidden="true"]')).toBeNull();
      expect(hidden('Trip')).toBe(true);
      expect(item).toHaveFocus();
      escape();
      expect(closed).toEqual(['menu']);
    });

    it.each([1, 2])(
      '%i dialogs left by a link and come back to take one Back each',
      async (count) => {
        const names = NAMES.slice(0, count);
        const closed: string[] = [];
        function Page({ mode }: { mode: 'visible' | 'hidden' }) {
          const [open, setOpen] = useState([true, false]);
          const close = (name: string) => {
            closed.push(name);
            setOpen((now) => now.map((own, index) => own && NAMES[index] !== name));
          };
          return (
            <Activity mode={mode}>
              <Nested open={open} names={names} onClose={close} />
              <button type="button" onClick={() => setOpen([true, true])}>
                Open both
              </button>
            </Activity>
          );
        }
        const { rerender } = render(wrap(<Page mode="visible" />));
        if (count === 2) fireEvent.click(screen.getByText('Open both'));
        const entries = marks();
        expect(entries).toHaveLength(count);
        // The router adds its entry, then shows the other page.
        history.pushState({}, '', '/map');
        rerender(wrap(<Page mode="hidden" />));
        await settle();
        await back();
        rerender(wrap(<Page mode="visible" />));
        await settle();
        expect(closed).toEqual([]);
        expect(marks()).toEqual(entries);
        for (const [index, name] of [...names].reverse().entries()) {
          await back();
          expect(closed).toHaveLength(index + 1);
          expect(closed.at(-1)).toBe(name);
        }
      },
    );
  });

  // A popover of an app's own, on the public `Overlay` and React Aria's hook.
  function OwnPopover({ onClose }: { onClose: () => void }) {
    const triggerRef = useRef<HTMLButtonElement>(null);
    const state = { ...useOverlayTriggerState({ isOpen: true }), close: onClose };
    return (
      <>
        <button type="button" ref={triggerRef}>
          Places
        </button>
        <Overlay>
          <OwnPopoverPanel state={state} triggerRef={triggerRef} />
        </Overlay>
      </>
    );
  }
  function OwnPopoverPanel({
    state,
    triggerRef,
  }: {
    state: OverlayTriggerState;
    triggerRef: RefObject<HTMLButtonElement | null>;
  }) {
    const popoverRef = useRef<HTMLDivElement>(null);
    const { popoverProps } = usePopover({ popoverRef, triggerRef }, useNestedOverlayState(state));
    return (
      <div {...popoverProps} ref={popoverRef}>
        <input aria-label="Place" />
      </div>
    );
  }

  it.each(['later', 'together', 'after an Activity'])(
    "an app's own popover in a dialog, opened %s, closes first on Escape",
    async (how) => {
      const closed: string[] = [];
      const page = (popover: boolean, mode: 'visible' | 'hidden' = 'visible') => (
        <Activity mode={mode}>
          <Dialog open onOpenChange={() => closed.push('dialog')} aria-label="Trip">
            <DialogContent>
              <input aria-label="Trip" />
              {popover && <OwnPopover onClose={() => closed.push('popover')} />}
            </DialogContent>
          </Dialog>
        </Activity>
      );
      const { rerender } = render(page(how === 'together'));
      rerender(page(true));
      const input = box('Place');
      fireEvent.change(input, { target: { value: 'Lake' } });
      act(() => input.focus());
      if (how === 'after an Activity') {
        rerender(page(true, 'hidden'));
        await settle();
        rerender(page(true));
        await settle();
      }
      expect(box('Place')).toBe(input);
      expect(input).toHaveValue('Lake');
      expect(input).toHaveFocus();
      expect(['Trip', 'Place'].map(hidden)).toEqual([true, false]);
      escape();
      expect(closed).toEqual(['popover']);
    },
  );
});
