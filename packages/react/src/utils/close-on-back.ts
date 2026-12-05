'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { ClosedBy } from './closed-by';
import { useCloseWatcher } from './close-watcher';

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
 * has one, turns Android's back gesture into a close request for it (`close-watcher.ts`).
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

/** What a Back that took the surface's entry calls, with the step's number. */
type OnBack = (step: number) => void;

interface Request {
  id: string;
  onBack: OnBack;
  /** Set when the surface arms again after a Back took its entry: that Back's number. */
  after?: number;
}

interface Armed {
  id: string;
  onBack: OnBack;
  /** Which arming this was: surfaces armed after a Back have a higher number than the Back. */
  order: number;
}

let armed: Armed[] = [];
/**
 * Surfaces waiting to add their entry: until the page has had a user activation, or, arming
 * again after a Back, until every surface opened since that Back has closed (a question asked
 * inside the dialog, whose entry must stay on top).
 */
let waiting: Request[] = [];
/** Counts armings and Backs, to order them. */
let counter = 0;
let listening = false;
/**
 * Set once a Back has closed something or stepped over a dead entry: a marked entry may then
 * be ahead in history, and Forward may land on it. Cleared by an entry of ours, which drops
 * every entry ahead.
 */
let marksAhead = false;
/** The mark of the entry last seen, to tell which way a `popstate` went without the Navigation API. */
let lastSeen: Mark | null = null;
/** The address of the entry last seen. */
let lastSeenHref = '';
/** The whole state of the entry last seen, with the router's own, to copy onto a fragment's entry. */
let lastSeenState: unknown = null;
/** The Navigation API's index of the entry last seen, where the browser has one. */
let lastSeenIndex: number | undefined;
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
  see(mark);
  // Overlays were open on this page before it loaded: their entries may be ahead.
  marksAhead = true;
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

/** Notes the entry the page is on now, with this mark. */
function see(mark: Mark | null) {
  lastSeen = mark;
  lastSeenHref = location.href;
  lastSeenState = history.state;
  lastSeenIndex = navigationApi()?.currentEntry?.index;
}

interface NavigationLike {
  canGoForward?: boolean;
  currentEntry?: { index: number } | null;
}

function navigationApi(): NavigationLike | undefined {
  return (globalThis as { navigation?: NavigationLike }).navigation;
}

/**
 * The mark of the entry the page is on. A router may rewrite the entry's state without it (the
 * App Router's refresh, the Pages Router's replace): then the mark last seen on this address.
 */
function currentMark(): Mark | null {
  return readMark() ?? (location.href === lastSeenHref ? lastSeen : null);
}

function stateWith(mark: Mark | null, from: unknown = history.state): Record<string, unknown> {
  const state = { ...((from as Record<string, unknown> | null) ?? {}) };
  if (mark) state[STATE_KEY] = mark;
  else delete state[STATE_KEY];
  return state;
}

/**
 * Writes the entry, and says whether it took: a browser may refuse (Safari throws after too
 * many calls in a short time), and a refused write must never break opening or closing.
 */
function write(method: 'pushState' | 'replaceState', state: Record<string, unknown>): boolean {
  try {
    history[method](state, '');
    return true;
  } catch {
    return false;
  }
}

/** Reports an app's error without stopping the loop that called it. */
function report(error: unknown) {
  if (typeof reportError === 'function') reportError(error);
  else
    setTimeout(() => {
      throw error;
    });
}

function uniqueBase(): string {
  nextBase += 1;
  return `${Date.now().toString(36)}-${nextBase}`;
}

/** Notes the entry the page is on, before a Back the page isn't told about (the browser's button). */
function noteCurrent() {
  see(currentMark());
}

/** The address without its fragment. */
function withoutHash(href: string): string {
  const at = href.indexOf('#');
  return at === -1 ? href : href.slice(0, at);
}

function onPopState() {
  // A step through history: the next entry waits for a fresh activation (`needsFreshActivation`).
  if (userActivation() !== undefined) {
    needsFreshActivation = true;
    watchActivation();
  }
  const mark = readMark();
  const from = lastSeen;
  const fromHref = lastSeenHref;
  const fromIndex = lastSeenIndex;
  // A link to a fragment (or `location.hash` set) inside an open surface adds an entry with no
  // state of ours, one the page goes to rather than one it returns to: it holds the same
  // surfaces, so it takes the mark (and the router's state, which a router may need on a later
  // step) and nothing closes.
  const index = navigationApi()?.currentEntry?.index;
  // Where the Navigation API tells the direction, a step back is never the fragment's own.
  const back = index !== undefined && fromIndex !== undefined && index < fromIndex;
  if (
    !mark &&
    !back &&
    from !== null &&
    from.open.length > 0 &&
    location.href !== fromHref &&
    withoutHash(location.href) === withoutHash(fromHref)
  ) {
    write('replaceState', stateWith(from, { ...(lastSeenState as object), ...history.state }));
    see(from);
    return;
  }
  see(mark);
  const open = new Set(mark?.open ?? []);
  const liveBefore = new Set(armed.map((entry) => entry.id));
  // Every armed overlay whose entry is gone closes, the newest first.
  const gone = armed.filter((entry) => !open.has(entry.id)).reverse();
  armed = armed.filter((entry) => open.has(entry.id));
  counter += 1;
  const step = counter;
  // Each in its own try: an app's handler that throws doesn't keep the others open.
  for (const entry of gone) {
    try {
      entry.onBack(step);
    } catch (error) {
      report(error);
    }
  }
  if (gone.length > 0) marksAhead = true;
  // A Back that closed nothing because the entry it left was dead (its surface closed another
  // way, or before a reload) goes on one more step, so no Back is a press that does nothing.
  // Only backwards through one page's own entries, never across pages.
  const wasLive = from?.open.at(-1) !== undefined && liveBefore.has(from.open.at(-1)!);
  // The entry landed on is the same page's, nearer its start: one with a shorter mark of the
  // same page, or, where a router replaced its state (the Pages Router does on Back), the same
  // address with no mark at all.
  const samePageBefore = mark
    ? mark.base === from?.base && mark.open.length < from.open.length
    : location.href === fromHref;
  if (gone.length === 0 && from !== null && from.open.length > 0 && !wasLive && samePageBefore) {
    marksAhead = true;
    history.back();
    return;
  }
  // Forward onto an entry of surfaces that are closed (Back closed them, or a navigation from
  // inside one left it): go on forward where the Navigation API says there is somewhere to go;
  // elsewhere the page stays there, and the next Back steps over it.
  const navigation = navigationApi();
  if (gone.length === 0 && mark && mark.open.length > 0 && !liveBefore.has(mark.open.at(-1)!)) {
    // The page's own entries: the same base, or, from an entry a router stripped of its mark
    // (the Pages Router does on Back) in a page loaded anew, the same address.
    const samePage = from
      ? mark.base === from.base
      : withoutHash(location.href) === withoutHash(fromHref);
    const forward =
      index !== undefined && fromIndex !== undefined
        ? index > fromIndex
        : from !== null && mark.open.length > from.open.length;
    if (samePage && forward && navigation?.canGoForward) {
      history.forward();
      return;
    }
  }
  flush();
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
  // While the page is on an overlay's entry (a dead one, its surface closed another way), or
  // one may be ahead of it, keep listening, so a Back leaving it still goes the extra step.
  if (marksAhead || waiting.length > 0) return;
  if ((readMark()?.open.length ?? 0) > 0 || (lastSeen?.open.length ?? 0) > 0) return;
  removeListeners();
}

function removeListeners() {
  if (!listening) return;
  listening = false;
  window.removeEventListener('popstate', onPopState);
  document.removeEventListener('pointerdown', noteCurrent, true);
  document.removeEventListener('keydown', noteCurrent, true);
}

interface UserActivationLike {
  hasBeenActive: boolean;
  isActive: boolean;
}

function userActivation(): UserActivationLike | undefined {
  if (typeof navigator === 'undefined') return undefined;
  return (navigator as { userActivation?: UserActivationLike }).userActivation;
}

/**
 * Set by every step through history, cleared by the next user activation. Chromium's rule
 * against trapping Back (its history manipulation intervention) counts activation since the
 * page was last navigated to, and a `popstate` is such a navigation: an entry added after a Back
 * with no press or key since may mark the app's own entries as ones its Back button skips. So
 * after a Back, a surface that asks first, or opens, waits for a fresh activation before adding
 * its entry. Only where the browser has `navigator.userActivation` (elsewhere it isn't known,
 * and an entry is added at once, as before).
 */
let needsFreshActivation = false;

/** Whether the page has had a user activation, since the last step through history (unknown: yes). */
function activated(): boolean {
  const activation = userActivation();
  return activation === undefined || (activation.hasBeenActive && !needsFreshActivation);
}

/**
 * Whether an event can be a user activation: the browser grants one for a key other than
 * Escape, a mouse's press, and the end of a touch or a pen's press, never a touch's
 * `pointerdown`.
 */
function grantsActivation(event: Event): boolean {
  if (event.type === 'keydown') return (event as KeyboardEvent).key !== 'Escape';
  if (event.type === 'pointerdown') return (event as PointerEvent).pointerType === 'mouse';
  return true;
}

const ACTIVATING = ['pointerdown', 'pointerup', 'mousedown', 'keydown', 'touchend'] as const;
let watchingActivation = false;

/**
 * Chromium's Back button skips an entry added before the page had a user activation (its rule
 * against trapping Back), so an overlay open from the start (`defaultOpen`) adds its entry at
 * the first press or key instead, and one arming after a Back at the next (`needsFreshActivation`).
 * A touch's `pointerdown` grants no activation, so every event checks again.
 */
function onActivation(event: Event) {
  if (needsFreshActivation && grantsActivation(event) && userActivation()?.isActive !== false)
    needsFreshActivation = false;
  if (!activated()) return;
  stopWatchingActivation();
  flush();
}

function watchActivation() {
  if (watchingActivation) return;
  watchingActivation = true;
  for (const type of ACTIVATING) window.addEventListener(type, onActivation, true);
}

function stopWatchingActivation() {
  if (!watchingActivation) return;
  watchingActivation = false;
  for (const type of ACTIVATING) window.removeEventListener(type, onActivation, true);
}

function ready(request: Request): boolean {
  if (!activated()) return false;
  const { after } = request;
  return after === undefined || !armed.some((entry) => entry.order > after);
}

/** Arms the waiting surfaces that may arm now, oldest first. */
function flush() {
  for (const request of [...waiting]) {
    if (!ready(request)) continue;
    waiting = waiting.filter((entry) => entry !== request);
    armNow(request);
  }
  if (waiting.length > 0 && !activated()) watchActivation();
}

/** Adds the overlay's history entry, or waits until it may (`ready`). */
function arm(request: Request) {
  startListening();
  if (ready(request)) armNow(request);
  else {
    waiting = [...waiting.filter((entry) => entry.id !== request.id), request];
    if (!activated()) watchActivation();
  }
}

function armNow({ id, onBack, after }: Request) {
  const current = currentMark();
  // A router rewrote the entry's state: stamp the mark on it again, so a Back landing here
  // still knows which overlays it holds.
  if (current && !readMark()) write('replaceState', stateWith(current));
  if (current?.spent && current.open.at(-1)) {
    // The page is on a spent entry (a dialog that just closed): this overlay takes it over, so
    // closing one dialog and opening another leaves one entry, not two.
    const mark: Mark = { base: current.base, open: [...current.open.slice(0, -1), id] };
    if (!write('replaceState', stateWith(mark))) return;
    see(mark);
  } else {
    const base = current?.base ?? uniqueBase();
    if (!current) write('replaceState', stateWith({ base, open: [] }));
    const mark: Mark = { base, open: [...(current?.open ?? []), id] };
    if (!write('pushState', stateWith(mark))) return;
    see(mark);
    marksAhead = false;
  }
  // One armed again after a Back keeps that Back's number, so others waiting on the same Back
  // aren't held behind it.
  if (after === undefined) counter += 1;
  armed = [...armed.filter((entry) => entry.id !== id), { id, onBack, order: after ?? counter }];
}

/** The overlay closed, or its effect ends: it stops waiting, and an armed one is disarmed. */
function release(id: string) {
  waiting = waiting.filter((entry) => entry.id !== id);
  if (armed.some((entry) => entry.id === id)) disarm(id);
  else if (armed.length === 0) stopListening();
  // While a fresh activation is due, keep watching: the press that opens the next surface
  // must clear it before that surface arms.
  if (waiting.length === 0 && !needsFreshActivation) stopWatchingActivation();
}

/** The overlay closed another way: its entry stays in history, spent. */
function disarm(id: string) {
  armed = armed.filter((entry) => entry.id !== id);
  const current = currentMark();
  if (current?.open.at(-1) === id) {
    const mark: Mark = { ...current, spent: true };
    if (write('replaceState', stateWith(mark))) see(mark);
  }
  flush();
  if (armed.length === 0) stopListening();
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
  /**
   * Whether Back takes part at all (a surface's `closeOnBack`); `false` leaves Back to the
   * page. Left out, it follows `closedBy`: on, unless `closedBy` is `"none"`.
   * @default true, or false when closedBy is "none"
   */
  enabled?: boolean;
  /**
   * How the person may close the surface (its effective `closedBy`). With `"none"`, Back is off
   * unless `enabled` is set; set, Back keeps the page but holds the surface: it stays open,
   * `onClose` isn't called, and its entry is added again.
   * @default "any"
   */
  closedBy?: ClosedBy;
}

/**
 * Closes a surface when the person goes Back: the browser's Back button, Android's back
 * gesture or the iPhone's edge swipe close the dialog or sheet on top instead of leaving the
 * page. Back calls `onClose`, the same path as Escape, so a surface that asks before closing
 * asks on Back too; if it stays open, its entry is added again for the next Back. Pass the
 * surface's `closedBy` and `closeOnBack` as they are: with `closedBy="none"`, `closeOnBack`
 * keeps Back on the page, the surface stays open and `onClose` isn't called.
 *
 * @example
 * useCloseOnBack({ open: state.isOpen, onClose: state.close, enabled: closeOnBack, closedBy });
 */
export function useCloseOnBack({
  open,
  onClose,
  modal = true,
  enabled: enabledProp,
  closedBy = 'any',
}: CloseOnBackOptions) {
  const id = documentPrefix + useId();
  const enabled = closeOnBackEnabled(enabledProp, closedBy);
  // A page that arrives on an overlay's entry (a reload, or Back to a page loaded anew) listens
  // from the start, so a Back leaving that dead entry still goes the extra step; so does one
  // loaded on the entry overlays opened on, whose dead entries may be ahead of it.
  useEffect(() => {
    if (!modal || !enabled) return;
    // Only adds what it finds: a router may have replaced the entry's state since (the Pages
    // Router does on Back), and what this module saw on the way in still stands.
    const mark = readMark();
    if (mark) see(mark);
    if ((lastSeen?.open.length ?? 0) > 0 || marksAhead) startListening();
  }, [modal, enabled]);
  const onCloseRef = useRef(onClose);
  // Read when Back comes, since an app may turn `closedBy="none"` on only while an action runs.
  const holdRef = useRef(closedBy === 'none');
  useEffect(() => {
    onCloseRef.current = onClose;
    holdRef.current = closedBy === 'none';
  });
  /** Closes the surface, unless the person may not close it: then Back only keeps the page. */
  const requestClose = () => {
    if (!holdRef.current) onCloseRef.current();
  };
  // Bumped when Back took the entry: a surface still open afterwards (it asked first) adds it again.
  const [backs, setBacks] = useState(0);
  /** The Back that took the entry, until the surface arms again or closes. */
  const takenAt = useRef<number | undefined>(undefined);
  const active = open && enabled;

  useEffect(() => {
    if (!active || !modal) {
      takenAt.current = undefined;
      return;
    }
    const after = takenAt.current;
    takenAt.current = undefined;
    arm({
      id,
      after,
      onBack: (step) => {
        takenAt.current = step;
        setBacks((count) => count + 1);
        requestClose();
      },
    });
    return () => release(id);
  }, [active, modal, id, backs]);

  // A non-modal surface takes only a close request (Android's back gesture).
  useCloseWatcher({ open: active && !modal, onClose: requestClose });
}

/**
 * Whether Back takes part for a surface with this `closeOnBack` and `closedBy`: as set, or,
 * left out, unless `closedBy` is `"none"` (the person may not close it). The one rule every
 * surface follows; `useCloseOnBack` applies it itself.
 */
export function closeOnBackEnabled(closeOnBack: boolean | undefined, closedBy: ClosedBy = 'any') {
  return closeOnBack ?? closedBy !== 'none';
}

/**
 * Whether the step through history under way leaves an overlay's entry (Back closing a dialog,
 * or the extra step past a spent one), rather than going to another page: `useScrollRestoration`
 * passes over such steps. Read in a `navigate` listener (the entry being left is still current)
 * or a capturing `popstate` one (before this module notes the new entry). It reads only the
 * entry being left, so a jump of several entries from an overlay's entry to another page
 * (`history.go(-2)`, or the Back button's list) is passed over too: that page keeps the
 * position it has rather than the one kept for it.
 */
export function isOverlayStep(when: 'navigate' | 'popstate'): boolean {
  const from = when === 'navigate' ? readMark() : lastSeen;
  return (from?.open.length ?? 0) > 0;
}

/** For tests: forgets every overlay the module knows of. */
export function resetCloseOnBackForTests() {
  armed = [];
  waiting = [];
  counter = 0;
  marksAhead = false;
  lastSeen = null;
  lastSeenHref = '';
  lastSeenState = null;
  lastSeenIndex = undefined;
  needsFreshActivation = false;
  removeListeners();
  stopWatchingActivation();
}
