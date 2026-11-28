import { render, renderHook } from '@testing-library/react';
import { useRef, type RefObject } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useLaidOutDirection } from './use-laid-out-direction';

afterEach(() => {
  vi.restoreAllMocks();
});
function directionReads(element: Element) {
  const spy = vi.spyOn(window, 'getComputedStyle');
  return () => spy.mock.calls.filter(([target]) => target === element).length;
}

describe('useLaidOutDirection', () => {
  it('reads the element once as it mounts, not on every render', () => {
    const trigger = document.createElement('button');
    trigger.dir = 'rtl';
    document.body.append(trigger);
    const reads = directionReads(trigger);
    const ref: RefObject<Element | null> = { current: trigger };
    const { result, rerender } = renderHook(() => useLaidOutDirection(ref));
    rerender();
    rerender();
    expect(result.current).toBe('rtl');
    expect(reads()).toBe(1);
    trigger.remove();
  });

  it('reads it again for the next mount (the next open)', () => {
    const trigger = document.createElement('button');
    document.body.append(trigger);
    const ref: RefObject<Element | null> = { current: trigger };
    const first = renderHook(() => useLaidOutDirection(ref));
    expect(first.result.current).toBe('ltr');
    first.unmount();
    trigger.dir = 'rtl';
    const second = renderHook(() => useLaidOutDirection(ref));
    expect(second.result.current).toBe('rtl');
    trigger.remove();
  });

  it('reads it again each time a kept overlay opens, once per open', () => {
    const trigger = document.createElement('button');
    document.body.append(trigger);
    const reads = directionReads(trigger);
    const ref: RefObject<Element | null> = { current: trigger };
    const { result, rerender } = renderHook(({ open }) => useLaidOutDirection(ref, open), {
      initialProps: { open: true },
    });
    rerender({ open: true });
    expect(result.current).toBe('ltr');
    expect(reads()).toBe(1);
    // Closed, it keeps the last open's direction for the exit and reads nothing.
    trigger.dir = 'rtl';
    rerender({ open: false });
    rerender({ open: false });
    expect(result.current).toBe('ltr');
    expect(reads()).toBe(1);
    rerender({ open: true });
    rerender({ open: true });
    expect(result.current).toBe('rtl');
    expect(reads()).toBe(2);
    trigger.remove();
  });

  it('reads a trigger rendered with it once the trigger is attached', () => {
    function Overlay({ triggerRef }: { triggerRef: RefObject<HTMLButtonElement | null> }) {
      const direction = useLaidOutDirection(triggerRef);
      return <span data-direction={direction} />;
    }
    function Field({ tick }: { tick: number }) {
      const triggerRef = useRef<HTMLButtonElement>(null);
      return (
        <div dir="rtl" data-tick={tick}>
          <button ref={triggerRef} type="button">
            Open
          </button>
          <Overlay triggerRef={triggerRef} />
        </div>
      );
    }
    const spy = vi.spyOn(window, 'getComputedStyle');
    const reads = () =>
      spy.mock.calls.filter(([target]) => target instanceof HTMLButtonElement).length;
    const { container, rerender } = render(<Field tick={0} />);
    rerender(<Field tick={1} />);
    rerender(<Field tick={2} />);
    expect(container.querySelector('[data-direction]')?.getAttribute('data-direction')).toBe('rtl');
    expect(reads()).toBe(1);
  });
});
