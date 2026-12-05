'use client';

import { useEffect, useId, useRef, useState } from 'react';

/*
 * Back closes the overlay on top (docs/plans/close-on-back.md).
 *
 * A modal surface adds one history entry while it's open: the page's own address, with the
 * router's state copied over and a mark of its own. Back takes that entry away (a `popstate`),
 * and the surface closes. The browser's Back button, Android's back gesture and the iPhone's
 * edge swipe are all that one step.
 *
 * Closing another way (a button, Escape, the app) never moves through history: a router
 * running a navigation of its own (a dialog's "Save", then a new page) would have it cancelled
 * by a step back, since a back or forward step takes priority over a navigation still loading.
 * The entry is marked spent instead, and a Back that leaves a spent entry goes one step further,
 * so it's never a press that does nothing. A navigation started meanwhile leaves the spent
 * entry under the new page, where Back first returns to the page the dialog was on.
 *
 * A non-modal surface (a menu, a popup list) adds no entry: a CloseWatcher, where the browser
 * has one, turns Android's back gesture into a close request for it.
 */

/** Where the marks live in `history.state`. */
const STATE_KEY = '__windmorphOverlay';

interface Mark {
  /** The entry the overlays were opened on, shared by the entries above it. */
  base: string;
  /** The overlays open on this entry, oldest first. */
  open: readonly string[];
  /** Overlays closed by other means than Back, whose entry is still in history. */
  spent?: boolean;
}

interface Armed {
  id: string;
  onBack: () => void;
}

let armed: Armed[] = [];
let listening = false;
/** The mark of the entry last seen, to tell which way a `popstate` went without the Navigation API. */
let lastSeen: Mark | null = null;
/** The address of the entry last seen. */
let lastSeenHref = '';
let nextBase = 0;
/**
 * Set once per document, so an id `useId` gives again after a reload never matches one left in
 * the reloaded entry's mark.
 */
const documentPrefix = Math.random().toString(36).slice(2, 8);

// A page loaded on an overlay's entry (a reload) notes its mark now, before a router rewrites
// the entry's state as it starts (the Pages Router does), so the first Back still knows it.
if (typeof window !== 'undefined') noteLoaded();

function noteLoaded() {
  const mark = readMark();
  if (!mark) return;
  lastSeen = mark;
  lastSeenHref = location.href;
}

function readMark(state: unknown = history.state): Mark | null {
  if (!state || typeof state !== 'object') return null;
  const mark = (state as Record<string, unknown>)[STATE_KEY];
  if (!mark || typeof mark !== 'object') return null;
  const { base, open, spent } = mark as Partial<Mark>;
  return typeof base === 'string' && Array.isArray(open)
    ? { base, open, spent: spent === true }
    : null;
}

/**
 * The mark of the entry the page is on. A router may rewrite the entry's state without it (the
 * App Router's refresh, the Pages Router's replace): then the mark last seen on this address.
 */
function currentMark(): Mark | null {
  return readMark() ?? (location.href === lastSeenHref ? lastSeen : null);
}

function stateWith(mark: Mark | null): Record<string, unknown> {
  const state = { ...((history.state as Record<string, unknown> | null) ?? {}) };
  if (mark) state[STATE_KEY] = mark;
  else delete state[STATE_KEY];
  return state;
}

function uniqueBase(): string {
  nextBase += 1;
  return `${Date.now().toString(36)}-${nextBase}`;
}

/** Notes the entry the page is on, before a Back the page isn't told about (the browser's button). */
function noteCurrent() {
  lastSeen = currentMark();
  lastSeenHref = location.href;
}

function onPopState() {
  const mark = readMark();
  const from = lastSeen;
  const fromHref = lastSeenHref;
  lastSeen = mark;
  lastSeenHref = location.href;
  const open = new Set(mark?.open ?? []);
  const liveBefore = new Set(armed.map((entry) => entry.id));
  // Every armed overlay whose entry is gone closes, the newest first.
  const gone = armed.filter((entry) => !open.has(entry.id)).reverse();
  armed = armed.filter((entry) => open.has(entry.id));
  for (const entry of gone) entry.onBack();
  // A Back that closed nothing because the entry it left was dead (its surface closed another
  // way, or before a reload) goes on one more step, so no Back is a press that does nothing.
  // Only backwards through one page's own entries, never Forward and never across pages.
  const wasLive = from?.open.at(-1) !== undefined && liveBefore.has(from.open.at(-1)!);
  // The entry landed on is the same page's, nearer its start: one with a shorter mark of the
  // same page, or, where a router replaced its state (the Pages Router does on Back), the same
  // address with no mark at all.
  const samePageBefore = mark
    ? mark.base === from?.base && mark.open.length < from.open.length
    : location.href === fromHref;
  if (gone.length === 0 && from !== null && from.open.length > 0 && !wasLive && samePageBefore) {
    history.back();
  }
  if (armed.length === 0) stopListening();
}

function startListening() {
  if (listening) return;
  listening = true;
  window.addEventListener('popstate', onPopState);
  document.addEventListener('pointerdown', noteCurrent, true);
  document.addEventListener('keydown', noteCurrent, true);
}

function stopListening() {
  // While the page is on an overlay's entry (a dead one, its surface closed another way), keep
  // listening, so a Back leaving it still goes the extra step.
  if ((readMark()?.open.length ?? 0) > 0 || (lastSeen?.open.length ?? 0) > 0) return;
  if (!listening) return;
  listening = false;
  window.removeEventListener('popstate', onPopState);
  document.removeEventListener('pointerdown', noteCurrent, true);
  document.removeEventListener('keydown', noteCurrent, true);
}

/** Adds the overlay's history entry. */
function arm(id: string, onBack: () => void) {
  startListening();
  const current = currentMark();
  // A router rewrote the entry's state: stamp the mark on it again, so a Back landing here
  // still knows which overlays it holds.
  if (current && !readMark()) history.replaceState(stateWith(current), '');
  if (current?.spent && current.open.at(-1)) {
    // The page is on a spent entry (a dialog that just closed): this overlay takes it over, so
    // closing one dialog and opening another leaves one entry, not two.
    const mark: Mark = { base: current.base, open: [...current.open.slice(0, -1), id] };
    history.replaceState(stateWith(mark), '');
    lastSeen = mark;
    lastSeenHref = location.href;
  } else {
    const base = current?.base ?? uniqueBase();
    if (!current) history.replaceState(stateWith({ base, open: [] }), '');
    const mark: Mark = { base, open: [...(current?.open ?? []), id] };
    history.pushState(stateWith(mark), '');
    lastSeen = mark;
    lastSeenHref = location.href;
  }
  armed = [...armed.filter((entry) => entry.id !== id), { id, onBack }];
}

/** The overlay closed another way: its entry stays in history, spent. */
function disarm(id: string) {
  armed = armed.filter((entry) => entry.id !== id);
  const current = currentMark();
  if (current?.open.at(-1) === id) {
    const mark: Mark = { ...current, spent: true };
    history.replaceState(stateWith(mark), '');
    lastSeen = mark;
    lastSeenHref = location.href;
  }
  if (armed.length === 0) stopListening();
}

/**
 * Set while the task of an Escape keydown runs. A CloseWatcher takes Escape too whenever its
 * keydown isn't cancelled, and a part inside a surface may take Escape without cancelling it
 * (React Aria's tooltip hides itself): Escape stays the surface's own, so a close request in the
 * task of an Escape keydown is passed over, and the watcher it spent is made again.
 */
let escaping = false;
let watchingEscape = false;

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

export interface CloseOnBackOptions {
  /** Whether the surface is open. */
  open: boolean;
  /** Closes the surface, the same call Escape makes (`onOpenChange(false)`). */
  onClose: () => void;
  /**
   * A modal surface adds a history entry, so every Back closes it; a non-modal one only takes
   * Android's back gesture, through a CloseWatcher where the browser has one. @default true
   */
  modal?: boolean;
  /** Off: Back is left to the page (`closeOnBack={false}`, `closedBy="none"`). @default true */
  enabled?: boolean;
}

/**
 * Closes a surface when the person goes Back: the browser's Back button, Android's back
 * gesture or the iPhone's edge swipe close the dialog or sheet on top instead of leaving the
 * page. Back calls `onClose`, the same path as Escape, so a surface that asks before closing
 * asks on Back too; if it stays open, its entry is added again for the next Back.
 *
 * @example
 * useCloseOnBack({ open: state.isOpen, onClose: state.close, enabled: closeOnBack });
 */
export function useCloseOnBack({
  open,
  onClose,
  modal = true,
  enabled = true,
}: CloseOnBackOptions) {
  const id = documentPrefix + useId();
  // A page that arrives on an overlay's entry (a reload, or Back to a page loaded anew) listens
  // from the start, so a Back leaving that dead entry still goes the extra step.
  useEffect(() => {
    if (!modal || !enabled) return;
    // Only adds what it finds: a router may have replaced the entry's state since (the Pages
    // Router does on Back), and what this module saw on the way in still stands.
    const mark = readMark();
    if (mark) {
      lastSeen = mark;
      lastSeenHref = location.href;
    }
    if ((lastSeen?.open.length ?? 0) > 0) startListening();
  }, [modal, enabled]);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  // Bumped when Back took the entry: a surface still open afterwards (it asked first) adds it again.
  const [backs, setBacks] = useState(0);
  const active = open && enabled;

  useEffect(() => {
    if (!active || !modal) return;
    let taken = false;
    arm(id, () => {
      taken = true;
      onCloseRef.current();
      setBacks((count) => count + 1);
    });
    return () => {
      if (!taken) disarm(id);
    };
  }, [active, modal, id, backs]);

  useEffect(() => {
    if (!active || modal) return;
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
        if (escaping) setTimeout(watch);
        else onCloseRef.current();
      };
    };
    watch();
    return () => {
      stopped = true;
      watcher?.destroy();
    };
  }, [active, modal]);
}

/**
 * Whether the step through history under way leaves an overlay's entry (Back closing a dialog,
 * or the extra step past a spent one), rather than going to another page: `useScrollRestoration`
 * passes over such steps. Read in a `navigate` listener (the entry being left is still current)
 * or a capturing `popstate` one (before this module notes the new entry).
 */
export function isOverlayStep(when: 'navigate' | 'popstate'): boolean {
  const from = when === 'navigate' ? readMark() : lastSeen;
  return (from?.open.length ?? 0) > 0;
}

/** For tests: forgets every overlay the module knows of. */
export function resetCloseOnBackForTests() {
  armed = [];
  lastSeen = null;
  lastSeenHref = '';
  if (listening) {
    listening = false;
    window.removeEventListener('popstate', onPopState);
    document.removeEventListener('pointerdown', noteCurrent, true);
    document.removeEventListener('keydown', noteCurrent, true);
  }
}
