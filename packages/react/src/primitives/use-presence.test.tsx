import { act, renderHook } from '@testing-library/react';
import { startTransition, useLayoutEffect, type TransitionEvent } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { LEGACY_DURATIONS, SPRINGS, springSettleDuration } from '../tokens/motion';
import { EXIT_FALLBACK_MS, usePresence } from './use-presence';

describe('usePresence', () => {
  it('waits longer than the slowest spring token plus the longest exit delay', () => {
    const slowest = Math.max(
      ...Object.values(SPRINGS).flatMap((scheme) =>
        Object.values(scheme).flatMap((family) => Object.values(family).map(springSettleDuration)),
      ),
    );
    // The dialog's container fade waits `short-2` for its parts to fade first.
    expect(EXIT_FALLBACK_MS).toBeGreaterThan(slowest + LEGACY_DURATIONS['short-2']);
  });

  it('stays present until the exit transition ends, or the fallback', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ open }) => usePresence(open), {
      initialProps: { open: true },
    });
    rerender({ open: false });
    expect(result.current).toMatchObject({ isPresent: true, isExiting: true });
    act(() => vi.advanceTimersByTime(EXIT_FALLBACK_MS - 1));
    expect(result.current.isPresent).toBe(true);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.isPresent).toBe(false);
    vi.useRealTimers();
  });

  it('ends on the first of several properties to finish its transition', () => {
    const { result, rerender } = renderHook(
      ({ open }) => usePresence(open, ['translate', 'opacity']),
      { initialProps: { open: true } },
    );
    rerender({ open: false });
    const element = document.createElement('div');
    const end = (propertyName: string) =>
      act(() =>
        result.current.exitProps.onTransitionEnd({
          target: element,
          currentTarget: element,
          propertyName,
        } as unknown as TransitionEvent<HTMLElement>),
      );
    end('color');
    expect(result.current.isPresent).toBe(true);
    end('opacity');
    expect(result.current.isPresent).toBe(false);
  });

  describe('with other transitions still running as the exit ends', () => {
    function setUp() {
      const { result, rerender } = renderHook(({ open }) => usePresence(open), {
        initialProps: { open: true },
      });
      rerender({ open: false });
      const element = document.createElement('div');
      const child = element.appendChild(document.createElement('div'));
      const transition = (transitionProperty: string, playState: string) => {
        let finish!: () => void;
        const finished = new Promise<void>((resolve) => (finish = resolve));
        return { transitionProperty, playState, finished, finish };
      };
      const reveal = transition('clip-path', 'running');
      const label = transition('color', 'running');
      const done = transition('opacity', 'finished');
      // A looping CSS animation (a loading indicator) never finishes, so it isn't waited for.
      const spinner = {
        animationName: 'spin',
        playState: 'running',
        finished: new Promise(() => {}),
      };
      const getAnimations = vi.fn(() => [reveal, label, done, spinner] as unknown as Animation[]);
      element.getAnimations = getAnimations;
      void child;
      const end = () =>
        act(() =>
          result.current.exitProps.onTransitionEnd({
            target: element,
            currentTarget: element,
            propertyName: 'opacity',
          } as unknown as TransitionEvent<HTMLElement>),
        );
      return { result, rerender, end, getAnimations, reveal, label };
    }
    const settle = () => act(() => new Promise((resolve) => setTimeout(resolve)));

    it('waits for them to end, so the element leaves with every transitionend sent and React Aria never keeps it', async () => {
      const { result, end, getAnimations, reveal, label } = setUp();
      end();
      expect(getAnimations).toHaveBeenCalledWith({ subtree: true });
      await settle();
      expect(result.current.isPresent).toBe(true);
      reveal.finish();
      await settle();
      expect(result.current.isPresent).toBe(true);
      label.finish();
      await settle();
      expect(result.current.isPresent).toBe(false);
    });

    it('stays when opening again is what ends them, before passive effects run', async () => {
      // As a browser does: showing the element again cancels its running exit transitions as
      // the style is next worked out (a layout effect reading a size, or the next frame), so
      // their `finished` settles in a microtask, ahead of the passive effects of an update that
      // isn't discrete (a pointer moving back over a slider's bar).
      /** A running transition's `finished`, which a cancel rejects. */
      const running = () => {
        let cancel!: () => void;
        const promise = new Promise<void>((_, reject) => {
          cancel = () => reject(new DOMException('cancelled', 'AbortError'));
        });
        // Nobody waits for the reveal of an opening with no exit before it.
        promise.catch(() => undefined);
        return { promise, cancel };
      };
      let reveal = running();
      const element = document.createElement('div');
      element.getAnimations = () =>
        [
          { transitionProperty: 'clip-path', playState: 'running', finished: reveal.promise },
        ] as unknown as Animation[];
      let latest!: ReturnType<typeof usePresence>;
      function Harness({ open }: { open: boolean }) {
        latest = usePresence(open);
        useLayoutEffect(() => {
          if (open) reveal.cancel();
        }, [open]);
        return null;
      }
      const container = document.createElement('div');
      const root = createRoot(container);
      const environment = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
      const actEnvironment = environment.IS_REACT_ACT_ENVIRONMENT;
      environment.IS_REACT_ACT_ENVIRONMENT = false;
      const frame = () => new Promise((resolve) => setTimeout(resolve, 20));
      try {
        flushSync(() => root.render(<Harness open={false} />));
        // Mounted shut, it opens, then shuts and its fade ends with the reveal still running.
        flushSync(() => root.render(<Harness open />));
        // A fresh reveal for this exit: the opening above cancelled the first.
        reveal = running();
        flushSync(() => root.render(<Harness open={false} />));
        await frame();
        expect(latest.isExiting).toBe(true);
        latest.exitProps.onTransitionEnd({
          target: element,
          currentTarget: element,
          propertyName: 'opacity',
        } as unknown as TransitionEvent<HTMLElement>);
        // Opened again by an update of the default priority, as a pointer move's.
        root.render(<Harness open />);
        await frame();
        expect(latest).toMatchObject({ isPresent: true, isExiting: false });
      } finally {
        root.unmount();
        environment.IS_REACT_ACT_ENVIRONMENT = actEnvironment;
      }
    });

    it('stays when it opens again before they have', async () => {
      const { result, rerender, end, reveal, label } = setUp();
      end();
      rerender({ open: true });
      reveal.finish();
      label.finish();
      await settle();
      expect(result.current).toMatchObject({ isPresent: true, isExiting: false });
    });
  });

  describe('an end that comes late, once it is open again', () => {
    const endOf = (presence: ReturnType<typeof usePresence>) => {
      const element = document.createElement('div');
      presence.exitProps.onTransitionEnd({
        target: element,
        currentTarget: element,
        propertyName: 'opacity',
      } as unknown as TransitionEvent<HTMLElement>);
    };

    it('is ignored', () => {
      const { result, rerender } = renderHook(({ open }) => usePresence(open), {
        initialProps: { open: true },
      });
      rerender({ open: false });
      const exiting = result.current;
      rerender({ open: true });
      act(() => endOf(exiting));
      expect(result.current).toMatchObject({ isPresent: true, isExiting: false });
      // The next exit is its own, and ends as ever.
      rerender({ open: false });
      expect(result.current).toMatchObject({ isPresent: true, isExiting: true });
      act(() => endOf(result.current));
      expect(result.current).toMatchObject({ isPresent: false, isExiting: false });
    });

    it('is ignored when the exit ends while a React transition that opens it is rendering', async () => {
      // React finishes a transition's render before an ordinary update that comes during it, so
      // the end's update is applied to the state that render opened.
      let latest!: ReturnType<typeof usePresence>;
      let shown = false;
      function Harness({ open }: { open: boolean }) {
        latest = usePresence(open);
        useLayoutEffect(() => {
          shown = open;
        }, [open]);
        return null;
      }
      /** Slow enough for React to let the browser in after it, where the exit ends. */
      function Slow({ onRender }: { onRender?: (() => void) | undefined }) {
        onRender?.();
        const start = performance.now();
        while (performance.now() - start < 30);
        return null;
      }
      const root = createRoot(document.createElement('div'));
      const environment = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
      const actEnvironment = environment.IS_REACT_ACT_ENVIRONMENT;
      environment.IS_REACT_ACT_ENVIRONMENT = false;
      const page = (open: boolean, onRender?: () => void) => (
        <>
          <Harness open={open} />
          <Slow onRender={onRender} />
          <Slow />
          <Slow />
        </>
      );
      try {
        flushSync(() => root.render(page(true)));
        flushSync(() => root.render(page(false)));
        const exiting = latest;
        expect(exiting.isExiting).toBe(true);
        const atTheEnd = await new Promise<object>((resolve) => {
          const end = () => {
            const state = { rendered: !latest.isExiting, shown };
            endOf(exiting);
            setTimeout(() => resolve(state), 200);
          };
          let ending = false;
          const onRender = () => {
            if (!ending) setTimeout(end);
            ending = true;
          };
          startTransition(() => root.render(page(true, onRender)));
        });
        // Rendered open, and not on the page yet: the slow parts after it were still to come.
        expect(atTheEnd).toEqual({ rendered: true, shown: false });
        expect(shown).toBe(true);
        expect(latest).toMatchObject({ isPresent: true, isExiting: false });
      } finally {
        root.unmount();
        environment.IS_REACT_ACT_ENVIRONMENT = actEnvironment;
      }
    });
  });

  it('follows the open state at once when not animated', () => {
    const { result, rerender } = renderHook(({ open }) => usePresence(open, 'opacity', false), {
      initialProps: { open: true },
    });
    rerender({ open: false });
    expect(result.current).toMatchObject({ isPresent: false, isExiting: false });
  });
});
