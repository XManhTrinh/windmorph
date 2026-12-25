import { startTransition, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Slow enough for React to let the browser in after it, where the exit ends. */
function Slow({ onRender }: { onRender?: (() => void) | undefined }) {
  onRender?.();
  const start = performance.now();
  while (performance.now() - start < 30);
  return null;
}

/**
 * Shows `page(true)`, closes it, and opens it again in a React transition, calling `end` (which
 * ends the exit) while that transition is still rendering. React finishes the transition's render
 * before an ordinary update that comes during it, so the end's update is applied to the state that
 * render opened. `check` runs once all has settled, before the page goes.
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
  const show = (open: boolean, onRender?: () => void) =>
    root.render(
      <>
        {page(open)}
        <Slow onRender={onRender} />
        <Slow />
        <Slow />
      </>,
    );
  try {
    flushSync(() => show(true));
    await wait(20);
    flushSync(() => show(false));
    await wait(20);
    await new Promise<void>((resolve) => {
      let ending = false;
      const onRender = () => {
        if (ending) return;
        ending = true;
        setTimeout(() => {
          end();
          resolve();
        });
      };
      startTransition(() => show(true, onRender));
    });
    await wait(200);
    check();
  } finally {
    flushSync(() => root.unmount());
    container.remove();
    environment.IS_REACT_ACT_ENVIRONMENT = actEnvironment;
  }
}
