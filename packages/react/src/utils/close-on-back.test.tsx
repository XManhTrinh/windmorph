import { act, render, waitFor } from '@testing-library/react';
import { StrictMode, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isOverlayStep, resetCloseOnBackForTests, useCloseOnBack } from './close-on-back';

function Surface({
  open,
  onClose,
  enabled,
  modal,
}: {
  open: boolean;
  onClose: () => void;
  enabled?: boolean;
  modal?: boolean;
}) {
  useCloseOnBack({ open, onClose, enabled, modal });
  return null;
}

/** A surface that closes itself, or asks first and stays open. */
function Controlled({ askFirst = false, onBack }: { askFirst?: boolean; onBack?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>open</button>
      <button onClick={() => setOpen(false)}>close</button>
      <span data-testid="state">{open ? 'open' : 'closed'}</span>
      <Surface
        open={open}
        onClose={() => {
          onBack?.();
          if (!askFirst) setOpen(false);
        }}
      />
    </>
  );
}

const back = async () => {
  const popped = new Promise((resolve) =>
    window.addEventListener('popstate', resolve, { once: true }),
  );
  history.back();
  await act(async () => {
    await popped;
  });
};
const length = () => history.length;
const mark = () => (history.state as Record<string, unknown> | null)?.__windmorphOverlay;

describe('useCloseOnBack', () => {
  beforeEach(() => {
    resetCloseOnBackForTests();
    // A fresh entry drops any forward entries an earlier test left, so lengths compare.
    history.pushState({ page: 'home' }, '');
  });
  afterEach(() => resetCloseOnBackForTests());

  it("adds one entry while open, keeping the address and the router's state", () => {
    const before = length();
    const url = location.href;
    const { rerender } = render(<Surface open={false} onClose={() => {}} />);
    expect(length()).toBe(before);
    rerender(<Surface open onClose={() => {}} />);
    expect(length()).toBe(before + 1);
    expect(location.href).toBe(url);
    expect((history.state as { page: string }).page).toBe('home');
    expect(mark()).toMatchObject({ open: [expect.any(String)] });
  });

  it('Back closes the surface', async () => {
    const { getByText, getByTestId } = render(<Controlled />);
    act(() => getByText('open').click());
    expect(getByTestId('state').textContent).toBe('open');
    await back();
    expect(getByTestId('state').textContent).toBe('closed');
  });

  it('closing another way never steps through history, and marks the entry spent', async () => {
    const go = vi.spyOn(history, 'back');
    const { getByText } = render(<Controlled />);
    act(() => getByText('open').click());
    act(() => getByText('close').click());
    expect(go).not.toHaveBeenCalled();
    expect(mark()).toMatchObject({ spent: true });
    go.mockRestore();
  });

  it('a Back leaving a spent entry goes one step further', async () => {
    const { getByText } = render(<Controlled />);
    act(() => getByText('open').click());
    act(() => getByText('close').click());
    const go = vi.spyOn(history, 'back');
    await back();
    await waitFor(() => expect(go).toHaveBeenCalledTimes(2));
    go.mockRestore();
  });

  it('closing and opening again reuses the spent entry', () => {
    const before = length();
    const { getByText } = render(<Controlled />);
    act(() => getByText('open').click());
    act(() => getByText('close').click());
    act(() => getByText('open').click());
    expect(length()).toBe(before + 1);
    expect(mark()).not.toMatchObject({ spent: true });
  });

  it('a surface that asks first stays open and takes the next Back too', async () => {
    const onBack = vi.fn();
    const { getByText, getByTestId } = render(<Controlled askFirst onBack={onBack} />);
    act(() => getByText('open').click());
    await back();
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(getByTestId('state').textContent).toBe('open');
    expect(mark()).toMatchObject({ open: [expect.any(String)] });
    await back();
    expect(onBack).toHaveBeenCalledTimes(2);
  });

  it('Back closes the surface on top first', async () => {
    const outer = vi.fn();
    const inner = vi.fn();
    const { rerender } = render(
      <>
        <Surface open onClose={outer} />
        <Surface open={false} onClose={inner} />
      </>,
    );
    rerender(
      <>
        <Surface open onClose={outer} />
        <Surface open onClose={inner} />
      </>,
    );
    await back();
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
  });

  it('adds nothing when off or non-modal', () => {
    const before = length();
    render(
      <>
        <Surface open enabled={false} onClose={() => {}} />
        <Surface open modal={false} onClose={() => {}} />
      </>,
    );
    expect(length()).toBe(before);
  });

  it('a non-modal surface closes on a CloseWatcher request', () => {
    const watchers: { onclose: (() => void) | null; destroy: () => void }[] = [];
    vi.stubGlobal(
      'CloseWatcher',
      class {
        onclose: (() => void) | null = null;
        destroy = vi.fn();
        constructor() {
          watchers.push(this);
        }
      },
    );
    const onClose = vi.fn();
    const { unmount } = render(<Surface open modal={false} onClose={onClose} />);
    expect(watchers).toHaveLength(1);
    watchers[0]!.onclose?.();
    expect(onClose).toHaveBeenCalledTimes(1);
    unmount();
    expect(watchers[0]!.destroy).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('a non-modal surface passes over a close request that comes with Escape', async () => {
    const watchers: { onclose: (() => void) | null; destroy: () => void }[] = [];
    vi.stubGlobal(
      'CloseWatcher',
      class {
        onclose: (() => void) | null = null;
        destroy = vi.fn();
        constructor() {
          watchers.push(this);
        }
      },
    );
    const onClose = vi.fn();
    render(<Surface open modal={false} onClose={onClose} />);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    watchers[0]!.onclose?.();
    expect(onClose).not.toHaveBeenCalled();
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
    expect(watchers).toHaveLength(2);
    watchers[1]!.onclose?.();
    expect(onClose).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  it('under StrictMode, opening adds one entry', () => {
    const before = length();
    render(
      <StrictMode>
        <Surface open onClose={() => {}} />
      </StrictMode>,
    );
    expect(length()).toBe(before + 1);
  });

  it('tells scroll restoration a step leaves an overlay entry', () => {
    render(<Surface open onClose={() => {}} />);
    expect(isOverlayStep('navigate')).toBe(true);
    expect(isOverlayStep('popstate')).toBe(true);
  });
});
