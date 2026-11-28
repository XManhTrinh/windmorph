import { render, screen } from '@testing-library/react';
import { useRef } from 'react';
import type * as ReactAria from 'react-aria';
import { usePopover } from 'react-aria';
import { useOverlayTriggerState } from 'react-stately';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OptionPopover, type OptionPopoverPlacement } from './option-list';

// The placement OptionPopover asks React Aria for.
vi.mock('react-aria', async (importOriginal) => {
  const actual = await importOriginal<typeof ReactAria>();
  return { ...actual, usePopover: vi.fn(actual.usePopover) };
});

const popoverCalls = vi.mocked(usePopover);

afterEach(() => popoverCalls.mockClear());

function Field({ placement, dir }: { placement?: OptionPopoverPlacement; dir?: 'rtl' }) {
  const state = useOverlayTriggerState({ defaultOpen: true });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  return (
    <div dir={dir}>
      <button ref={triggerRef}>Sort by</button>
      <OptionPopover
        state={state}
        triggerRef={triggerRef}
        popoverRef={popoverRef}
        {...(placement && { placement })}
      >
        <p>Options</p>
      </OptionPopover>
    </div>
  );
}

const requested = () => popoverCalls.mock.lastCall?.[0];

describe('OptionPopover', () => {
  it("opens below the field's start edge by default, flipping when there's no room", async () => {
    render(<Field />);
    await screen.findByText('Options');
    expect(requested()).toMatchObject({ placement: 'bottom left', shouldFlip: true, offset: 4 });
  });

  it('takes a placement above the field, still flipping', async () => {
    render(<Field placement="top" />);
    await screen.findByText('Options');
    expect(requested()).toMatchObject({ placement: 'top', shouldFlip: true });
  });

  it("resolves start and end from the field's laid-out direction", async () => {
    const { unmount } = render(<Field placement="top-start" dir="rtl" />);
    await screen.findByText('Options');
    expect(requested()).toMatchObject({ placement: 'top right' });
    unmount();
    render(<Field placement="top-end" />);
    await screen.findByText('Options');
    expect(requested()).toMatchObject({ placement: 'top right' });
  });
});
