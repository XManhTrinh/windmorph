'use client';

import {
  Component,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEventHandler,
  type ReactNode,
} from 'react';
import { LinkContext, type LinkContextValue, type LinkHandle } from '../utils/link-context';
import { LinkElement, LinkReplayContext, type ResolvedLink } from './link-element';

/**
 * For a hook that would navigate by itself on a click it isn't told is taken (React Aria's menu
 * item, which knows its link by the collection's `href`): the same event, already prevented as far
 * as the hook can see, so it does everything else and the app's link still navigates; @internal
 */
export function takenClick<Element extends HTMLElement>(
  onClick: MouseEventHandler<Element> | undefined,
): MouseEventHandler<Element> {
  return (event) =>
    onClick?.(
      new Proxy(event, {
        get(target, key) {
          if (key === 'isDefaultPrevented') return () => true;
          const value: unknown = Reflect.get(target, key);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      }),
    );
}

interface LinkReplayProps {
  link: ResolvedLink;
  /** No link took the press, or the app's link couldn't be drawn here. */
  onMiss: () => void;
  /** The press is done and the copy can go. */
  onDone: () => void;
}

/** The app's link may need something that has left the page, and must not take the menu with it. */
class ReplayBoundary extends Component<{ onError: () => void; children: ReactNode }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch() {
    this.props.onError();
  }

  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * A hidden copy of a link that has left the page with its menu, pressed once as it appears, so its
 * router navigates with the link's own options; @internal
 */
function LinkReplay({ link, onMiss, onDone }: LinkReplayProps) {
  const fail = () => {
    onMiss();
    onDone();
  };
  return (
    <ReplayBoundary onError={fail}>
      <span hidden>
        <ReplayedLink link={link} onMiss={onMiss} onDone={onDone} />
      </span>
    </ReplayBoundary>
  );
}

function ReplayedLink({ link, onMiss, onDone }: LinkReplayProps) {
  const outer = useContext(LinkContext);
  const [held] = useState(() => {
    let handle: LinkHandle | undefined;
    return {
      hold: (next: LinkHandle) => {
        handle = next;
      },
      press: (miss: () => void) => (handle ? handle.press(handle.address(), miss) : miss()),
    };
  });
  const pressed = useRef(false);
  const value = useMemo<LinkContextValue>(
    () => ({
      ...outer,
      routerProps: (copy) => {
        held.hold(copy);
        return outer.routerProps?.(copy) ?? {};
      },
    }),
    [outer, held],
  );
  useEffect(() => {
    // Effects run twice in Strict Mode; the press doesn't.
    if (pressed.current) return;
    pressed.current = true;
    held.press(onMiss);
    onDone();
  }, [held, onMiss, onDone]);
  return (
    // Without the host: a copy that can't be pressed asks for no copy of its own.
    <LinkReplayContext value={null}>
      <LinkContext value={value}>
        <LinkElement link={link} />
      </LinkContext>
    </LinkReplayContext>
  );
}

interface ReplayRequest {
  link: ResolvedLink;
  onMiss: () => void;
}

/**
 * Around an overlay whose links leave the page when they are pressed: a guard's `proceed()` can
 * still follow one, from where the overlay was; @internal
 */
export function LinkReplayHost({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<ReplayRequest | null>(null);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const replay = useCallback((link: ResolvedLink, onMiss: () => void) => {
    if (mounted.current) setRequest({ link, onMiss });
    else onMiss();
  }, []);
  const done = useCallback(() => setRequest(null), []);
  return (
    <LinkReplayContext value={replay}>
      {children}
      {request && <LinkReplay {...request} onDone={done} />}
    </LinkReplayContext>
  );
}
