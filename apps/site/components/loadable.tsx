'use client';

import { Button } from '@windmorph/react';
import {
  Component,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from 'react';

type State = 'loading' | 'loaded' | 'failed';

const never = () => () => {};

/**
 * Whether this render takes over the server's HTML, and whether the component's first one did,
 * rather than being drawn by a move to another page.
 */
function useHydration(): { hydrating: boolean; hydrated: boolean } {
  const hydrating = useSyncExternalStore(
    never,
    () => false,
    () => true,
  );
  const [hydrated] = useState(hydrating);
  return { hydrating, hydrated };
}

interface FailureProps {
  /** Whether the server's HTML is still there: the message then lies over it and moves nothing. */
  over: boolean;
  /** Asks for the code again, unless only a new page can bring it. */
  retry?: (() => void) | undefined;
  loading?: boolean;
  /** The code came, and failed while it rendered. */
  crashed?: boolean;
}

/** Says that a part of the page didn't load, with a way to get it. */
function Failure({ over, retry, loading = false, crashed = false }: FailureProps) {
  const words = crashed
    ? 'This part of the page stopped working. Reload the page to get it back.'
    : retry || loading
      ? 'This part of the page didn’t load.'
      : 'This part of the page still didn’t load. Reload the page to get it.';
  // Screen readers only announce what changes in a region they know, so it comes in empty.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 100);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div
      data-load-failure=""
      className={`${over ? 'absolute inset-x-2 top-2 z-1' : 'w-full'} flex min-h-14 items-center justify-between gap-x-4 rounded-corner-medium bg-inverse-surface py-1 ps-4 pe-2 text-inverse-on-surface`}
    >
      <p role="status" className="min-w-0 py-2 text-body-medium">
        {ready && words}
      </p>
      <Button
        variant="text"
        size="sm"
        pending={loading}
        onPress={retry ?? (() => window.location.reload())}
        className="shrink-0 text-inverse-primary"
      >
        {retry || loading ? 'Try again' : 'Reload the page'}
      </Button>
    </div>
  );
}

/** Keeps an error inside one part of the page, which React would otherwise take down whole. */
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    return this.state.failed ? <Failure over={false} crashed /> : this.props.children;
  }
}

/** Takes the focus the message's button had, and says that the part is there now. */
function Restored() {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (document.activeElement === document.body) ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <p ref={ref} tabIndex={-1} className="sr-only">
      This part of the page has loaded.
    </p>
  );
}

/**
 * A component loaded on demand, for `use`, `lazy` or `next/dynamic`, whose code may not come (a
 * lost connection, a file a newer deployment replaced). The promise never rejects in a browser,
 * so one missing file never takes the page down. The component it gives says so in its own place
 * and tries again: over the server's HTML, which stays, on a page just loaded; in the
 * component's place after a move from another page. When a second try fails too, it offers to
 * reload the page. On the server it rejects, so a wrong path fails the build.
 */
export function loadable<P extends object>(
  load: () => Promise<ComponentType<P>>,
): Promise<ComponentType<P>> {
  let state: State = 'loading';
  let Loaded: ComponentType<P> | undefined;
  const listeners = new Set<() => void>();
  const set = (next: State) => {
    state = next;
    for (const listener of listeners) listener();
  };
  const attempt = async () => {
    set('loading');
    try {
      Loaded = await load();
      set('loaded');
    } catch (error) {
      if (typeof window === 'undefined') throw error;
      set('failed');
    }
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  };
  const read = () => state;

  function Loadable(props: P) {
    const now = useSyncExternalStore(subscribe, read, read);
    const { hydrating, hydrated } = useHydration();
    const [tried, setTried] = useState(false);
    if (now === 'loaded' && Loaded) {
      return (
        <div key="loaded" className="contents">
          {tried && <Restored />}
          <Boundary>
            <Loaded {...props} />
          </Boundary>
        </div>
      );
    }
    return (
      <>
        {hydrated && (
          // React leaves what is inside an element with its own HTML alone, so this keeps the
          // server's, which nothing answers in. What the server didn't send waits for the next
          // render: an attribute or a message more here, and React would draw the page again.
          <div
            key="kept"
            inert={!hydrating}
            className="contents"
            suppressHydrationWarning
            dangerouslySetInnerHTML={{ __html: '' }}
          />
        )}
        {!hydrating && (
          <Failure
            over={hydrated}
            loading={now === 'loading'}
            retry={
              tried
                ? undefined
                : () => {
                    setTried(true);
                    void attempt();
                  }
            }
          />
        )}
      </>
    );
  }

  return attempt().then(() => Loadable);
}
