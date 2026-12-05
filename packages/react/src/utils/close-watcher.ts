'use client';

import { useEffect, useRef, useState } from 'react';

/*
 * Android's back gesture closes a non-modal surface (a menu, a list in place) through a
 * CloseWatcher, where the browser has one (docs/plans/close-on-back.md). Such a surface adds no
 * history entry, so the browser's Back button still goes back. Kept apart from the history code
 * (`close-on-back.ts`), so the menus and lists that need only this don't carry that.
 */

/**
 * Set while the task of an Escape keydown runs. A CloseWatcher takes Escape too whenever its
 * keydown isn't cancelled, and a part inside a surface may take Escape without cancelling it
 * (React Aria's tooltip hides itself): Escape stays the surface's own, so a close request in the
 * task of an Escape keydown is passed over, and the watcher it spent is made again.
 */
let escaping = false;
let watchingEscape = false;

/**
 * One capturing keydown listener on the window, added with the first watcher and kept for the
 * document's life on purpose: it only notes an Escape for the length of its task, so it costs
 * next to nothing, and one listener serves every watcher however many open and close, with no
 * count of watchers to keep right.
 */
function watchEscape() {
  if (watchingEscape) return;
  watchingEscape = true;
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape') return;
      escaping = true;
      setTimeout(() => {
        escaping = false;
      });
    },
    true,
  );
}

interface CloseWatcherLike {
  onclose: (() => void) | null;
  destroy(): void;
}

export interface CloseWatcherOptions {
  /** Whether the surface is open (and takes the gesture). */
  open: boolean;
  /** Closes the surface, the same call Escape makes. */
  onClose: () => void;
}

/**
 * Closes a non-modal surface on a close request (Android's back gesture), through a
 * CloseWatcher where the browser has one; elsewhere it does nothing. Escape stays the
 * surface's own. If the surface is still open after `onClose` (it refused), a new watcher
 * takes the next request. Library-internal: `useCloseOnBack({ modal: false })` is the public
 * form.
 */
export function useCloseWatcher({ open, onClose }: CloseWatcherOptions) {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  // Bumped by each close request: a surface still open afterwards (it refused) watches again,
  // since a watcher that has closed takes no more requests.
  const [requests, setRequests] = useState(0);

  useEffect(() => {
    if (!open) return;
    const Watcher = (globalThis as { CloseWatcher?: new () => CloseWatcherLike }).CloseWatcher;
    if (!Watcher) return;
    watchEscape();
    let watcher: CloseWatcherLike | undefined;
    let stopped = false;
    const watch = () => {
      if (stopped) return;
      try {
        watcher = new Watcher();
      } catch {
        watcher = undefined;
        return;
      }
      watcher.onclose = () => {
        if (stopped) return;
        // Escape is the surface's own (above): make a new watcher once the key's task is over.
        if (escaping) {
          setTimeout(watch);
          return;
        }
        setRequests((count) => count + 1);
        onCloseRef.current();
      };
    };
    watch();
    return () => {
      stopped = true;
      watcher?.destroy();
    };
  }, [open, requests]);
}
