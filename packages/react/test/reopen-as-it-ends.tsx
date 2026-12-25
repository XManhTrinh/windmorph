import { startTransition, useLayoutEffect, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

/** Slow enough for React to let the browser in after it, where the exit ends. */
function Slow({ onRender }: { onRender?: (() => void) | undefined }) {
  onRender?.();
  const start = performance.now();
  while (performance.now() - start < 30);
  return null;
}

/** Calls `onSettled` once every update before its own is on the page: a transition comes last. */
function Settle({ onSettled }: { onSettled: () => void }) {
  const [settled, setSettled] = useState(false);
  useLayoutEffect(() => startTransition(() => setSettled(true)), []);
  useLayoutEffect(() => {
    if (settled) onSettled();
  }, [settled, onSettled]);
  return null;
}

/**
 * Shows `page(true)`, closes it, and opens it again in a React transition, calling `end` (which
 * ends the exit) while that transition is still rendering. React finishes the transition's render
 * before an ordinary update that comes during it, so the end's update is applied to the state that
 * render opened. `check` runs once both are on the page, before it goes.
 */
export async function reopenAsItEnds(
  page: (open: boolean) => ReactNode,
  { end, check }: { end: () => void; check: () => void },
) {
  const environment = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
  const actEnvironment = environment.IS_REACT_ACT_ENVIRONMENT;
  // React's own scheduling, which `act` replaces.
  environment.IS_REACT_ACT_ENVIRONMENT = false;
  const container = document.body.appendChild(document.createElement('div'));
  const root = createRoot(container);
  const show = (open: boolean, reopening?: { onRender: () => void; onSettled: () => void }) =>
    root.render(
      <>
        {page(open)}
        <Slow onRender={reopening?.onRender} />
        <Slow />
        <Slow />
        {reopening && <Settle onSettled={reopening.onSettled} />}
      </>,
    );
  try {
    flushSync(() => show(true));
    flushSync(() => show(false));
    let ended = false;
    await new Promise<void>((resolve) => {
      let ending = false;
      const onRender = () => {
        if (ending) return;
        ending = true;
        setTimeout(() => {
          end();
          ended = true;
        });
      };
      startTransition(() => show(true, { onRender, onSettled: resolve }));
    });
    if (!ended) throw new Error('The exit ended after the transition, not while it rendered.');
    check();
  } finally {
    flushSync(() => root.unmount());
    container.remove();
    environment.IS_REACT_ACT_ENVIRONMENT = actEnvironment;
  }
}
