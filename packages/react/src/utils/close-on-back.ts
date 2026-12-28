'use client';

import { useEffect, useId, useInsertionEffect, useRef, useState } from 'react';
import { closeOnBackEnabled, type ClosedBy } from './closed-by';
import { useCloseWatcher } from './close-watcher';
import {
  isPageEntry,
  lastSeenMark,
  noteOwnStep,
  noteSeenMark,
  readMark,
  STATE_KEY,
  type Mark,
} from './overlay-mark';
import { useOverlayTurn } from './overlay-nest';

/*
 * Back closes the overlay on top (docs/plans/close-on-back.md).
 *
 * A modal surface adds one history entry while it's open: the page's own address, with the
 * router's state copied over and a mark of its own. Back takes that entry away (a `popstate`),
 * and the surface closes. The browser's Back button, Android's back gesture and the iPhone's
 * edge swipe are all that one step.
 *
 * Closing another way (a button, Escape, the app) never moves through history while the entry is
 * untouched: a router running a navigation of its own (a dialog's "Save", then a new page) would
 * have it cancelled by a step back, since a back or forward step takes priority over a
 * navigation still loading. The entry is marked spent instead, and a Back that leaves a spent
 * entry goes one step further, so it's never a press that does nothing. An entry the page
 * replaces in the press that closes the surface, or after the close (a router's replace from the
 * dialog's action, the address changed in place), is taken away, and what the page wrote goes
 * onto its own entry; one replaced in an earlier press is the surface's own (`noteCurrent`).
 *
 * A non-modal surface (a menu, a popup list) adds no entry: a CloseWatcher, where the browser
 * has one, turns Android's back gesture into a close request for it (`close-watcher.ts`).
 *
 * Internal notes are line comments: the build keeps doc comments, and they would count in the
 * size of every modal surface.
 */

// What a Back that took the surface's entry calls, with the step's number.
type OnBack = (step: number) => void;

interface Request {
  id: string;
  onBack: OnBack;
  /** Set when the surface arms again after a Back took its entry: that Back's number. */
  after?: number;
  /** When it opened, or that Back, whichever came last: among overlays, the highest is on top. */
  opened: number;
}

interface Armed {
  id: string;
  onBack: OnBack;
  /** Its request's: a surface opened after a Back has a higher number than the Back. */
  opened: number;
  /** Where its entry's mark lists it: its last place there, if it has been opened twice. */
  at: number;
  /** Its entry's key, where the browser has the Navigation API. */
  key: string | undefined;
}

// In the order their entries lie.
let armed: Armed[] = [];
// The key and address of the entry each surface had last, and its place in the mark, for one whose
// page is hidden and shown again, and whether it has closed since, rather than been hidden with it.
const places = new Map<
  string,
  { key: string | undefined; href: string; at: number; closed: boolean; opened: number }
>();
// Surfaces waiting to add their entry: until the page has had a user activation, or, arming
// again after a Back, until every surface opened since that Back has closed (a question asked
// inside the dialog, whose entry must stay on top).
let waiting: Request[] = [];
// The push of an entry not landed yet: an app may put every navigation off (`precommitHandler`), and
// any other write or step cancels it. `on` is the mark of the entry the page is on meanwhile.
let pushing: { request: Request; on: Mark } | null = null;
// Counts openings and Backs, to order them.
let counter = 0;
let listening = false;
// Set once an overlay closed, by Back or another way: its dead entry may then be ahead in history,
// where Forward may land on it, or behind the pages the app went on to. Cleared by an entry of ours, which drops
// every entry ahead.
let marksAhead = false;
// The address of the entry last seen.
let lastSeenHref = '';
// The whole state of the entry last seen, with the router's own, to copy onto a fragment's entry.
let lastSeenState: unknown = null;
// The Navigation API's index of the entry last seen, where the browser has one.
let lastSeenIndex: number | undefined;
// The index of the entry the page is on, a push of the page's own since then counted, so a jump of
// several entries is told from a Back.
let pageIndex: number | undefined;
let nextBase = 0;
// Overlays closed another way than Back whose entry is still in history, waiting for their step
// off it (`settle`): the one on top of the entry the page is on goes first.
let closing = new Set<string>();
// The step under way off a closed overlay's entry, until its `popstate` lands.
let popping: Pop | null = null;
// Set around the module's own history writes, so a write the page makes is told from them.
let writing = false;
// Set while the module tells the routers where the page is after its own step (`land`).
let resyncing = false;
// The entry each overlay added: its mark, and its key where the browser has the Navigation API
// (a key stays through `replaceState`, so a page's replace of the entry is still that entry).
const added = new Map<string, { mark: Mark; key?: string; href: string }>();

interface Pop {
  // The overlay whose entry is being left.
  id: string;
  // The mark of the entry it lands on.
  to: Mark;
  // That entry's key, where the browser has the Navigation API.
  toKey?: string;
  // The state of the entry left, with the router's newest (a refresh may have rewritten it).
  state: unknown;
  // The address of the entry left: the page may have moved it (a replace from the dialog's action).
  href: string;
  // The page's own writes while the step was under way, made again once it lands.
  writes: Write[];
  // Set once the browser has taken the step: a write after it is a router's answer to it.
  taken?: boolean;
  // Set once the browser has begun the step (its `navigate` event): it lands, even if its promise
  // is rejected after that (Firefox, for a write while it runs).
  started?: boolean;
}

// What the page wrote on the entry left, put off by the app where the step landed: the routers are
// told once it's there, or they would go back to the address the step landed on (`from`).
let carrying: (Omit<Write, 'method'> & { mark: Mark; from: string; again?: boolean }) | null = null;

interface Write {
  method: 'pushState' | 'replaceState';
  state: unknown;
  href: string;
}
// Set once per document, so an id `useId` gives again after a reload never matches one left in
// the reloaded entry's mark.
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

// Notes the entry the page is on now, with this mark.
function see(mark: Mark | null) {
  noteSeenMark(mark);
  lastSeenHref = location.href;
  lastSeenState = history.state;
  lastSeenIndex = navigationApi()?.currentEntry?.index;
  pageIndex = lastSeenIndex;
}

interface NavigationEntryLike {
  index: number;
  key: string;
  sameDocument: boolean;
}

interface NavigationLike {
  canGoForward?: boolean;
  // Set while a navigation a `navigate` listener answered is under way.
  transition?: { navigationType?: string; from: { id: string } } | null;
  currentEntry?: (NavigationEntryLike & { id: string }) | null;
  entries?: () => NavigationEntryLike[];
  traverseTo?: (key: string) => { committed: Promise<unknown>; finished?: Promise<unknown> };
  addEventListener?: (
    type: string,
    listener: (event: Event) => void,
    options?: { once?: boolean },
  ) => void;
  removeEventListener?: (type: string, listener: (event: Event) => void) => void;
}

function navigationApi(): NavigationLike | undefined {
  return (globalThis as { navigation?: NavigationLike }).navigation;
}

// Whether a navigation, the page's own or this module's, is put off and has yet to land: a write or
// a step now would cancel it. (Once landed, the page's entry has another id, after a replace too.
// A reload the app answers itself keeps the id until its handler ends: nothing is to land, and an
// overlay that waited would leave Back to the page meanwhile.)
function isPutOff(): boolean {
  const navigation = navigationApi();
  const transition = navigation?.transition;
  if (!transition || transition.navigationType === 'reload') return false;
  return transition.from.id === navigation?.currentEntry?.id;
}

// The mark of the entry the page is on. A router may rewrite the entry's state without it (the
// App Router's refresh, the Pages Router's replace): then the mark last seen on this address, or,
// at another address (a router's replace from inside the dialog), the mark its overlay's entry
// was given, found by its Navigation API key, which stays through a replace.
function currentMark(): Mark | null {
  const key = navigationApi()?.currentEntry?.key;
  let kept: Mark | null = null;
  for (const record of added.values())
    if (key !== undefined && record.key === key) kept = record.mark;
  const mark = readMark();
  // The entry of an open overlay is never spent: the write that says whose it is has yet to land,
  // or never will (an app that puts replaces off, or refuses them).
  if (mark?.spent && kept && armed.some(({ id }) => id === owner(kept))) return kept;
  return mark ?? (location.href === lastSeenHref ? lastSeenMark() : null) ?? kept;
}

// Where the app's own state is kept on an overlay's entry when it is no plain object (a string, a
// number, an array), which can't hold the mark itself.
const APP_STATE_KEY = `${STATE_KEY}State`;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Object.prototype.toString.call(value) === '[object Object]';
}

// The app's own state in an entry's: what `stateWith` put aside, or the state as it is.
function appState(state: unknown): unknown {
  return isPlainObject(state) && APP_STATE_KEY in state ? state[APP_STATE_KEY] : state;
}

// An entry's state with the mark, or without one. State that is no plain object stays as it is on
// the page's own entries, which do without a mark then, and is kept beside the mark on an
// overlay's (2026-12-26). Without the Navigation API, a Back to such an entry of the page's closes
// the overlays open over it, since nothing there names them.
function stateWith(mark: Mark | null, from: unknown = history.state): unknown {
  const own = appState(from) ?? {};
  if (!isPlainObject(own)) return owner(mark) ? { [STATE_KEY]: mark, [APP_STATE_KEY]: own } : own;
  const state = { ...own };
  if (mark) state[STATE_KEY] = mark;
  else delete state[STATE_KEY];
  return state;
}

// Writes the entry, and says whether it took: a browser may refuse (Safari throws after too
// many calls in a short time), and a refused write must never break opening or closing.
function write(method: 'pushState' | 'replaceState', state: unknown, href?: string): boolean {
  writing = true;
  try {
    history[method](state, '', href);
    return true;
  } catch {
    return false;
  } finally {
    writing = false;
  }
}

// Reports an app's error without stopping the loop that called it.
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

// The overlay whose entry this is: the one on top of its mark, unless it is the page's own.
function owner(mark: Mark | null | undefined): string | undefined {
  return isPageEntry(mark) ? undefined : mark?.open.at(-1);
}

// Notes the entry the page is on, before a Back the page isn't told about (the browser's button),
// as a press or key starts something new. An address the page gave an open overlay's entry before
// it is that entry's own from now on: a close in this press or key leaves the entry spent rather
// than stepping off it, since the close may start a navigation (a draft kept in the address, then
// "Save and go"), which a step would cancel in a router that hears it (decision 22).
function noteCurrent() {
  const mark = currentMark();
  see(mark);
  const key = navigationApi()?.currentEntry?.key;
  const top = owner(mark);
  for (const { id } of armed) {
    const record = added.get(id);
    if (record && (key === undefined ? id === top : record.key === key))
      record.href = location.href;
  }
}

// The address without its fragment.
function withoutHash(href: string): string {
  const at = href.indexOf('#');
  return at === -1 ? href : href.slice(0, at);
}

// Whether the page, on the entry with this mark, is still on the overlay's entry or past it. The
// Navigation API tells by the entries' places, so a page's own entries, which have no mark, and a
// Forward close nothing (2026-12-26). Elsewhere the mark tells, by the overlay's place in it and
// not its name alone: one closed and opened again over another is listed twice.
function holds({ id, at, key }: Armed, mark: Mark | null): boolean {
  const here = navigationApi()?.currentEntry?.index;
  if (here === undefined || key === undefined) return mark?.open[at] === id;
  // Not found, it's one the browser dropped from the start of a long history.
  return (placeOf(key) ?? 0) <= here;
}

// Where the entry with this key is in history, where the Navigation API tells.
function placeOf(key: string | undefined): number | undefined {
  return navigationApi()
    ?.entries?.()
    .find((entry) => entry.key === key)?.index;
}

// The mark of the entry at this place, where the page wrote over it: the one under an open overlay's
// entry lists those below it.
function markUnder(place: number): Mark | null {
  const above = armed.find(({ key }) => key !== undefined && placeOf(key) === place + 1);
  const mark = above && added.get(above.id)?.mark;
  return mark ? { ...mark, open: mark.open.slice(0, -1) } : null;
}

function onPopState() {
  const from = lastSeenMark();
  const fromHref = lastSeenHref;
  const fromIndex = lastSeenIndex;
  const fromEntry = pageIndex;
  // A link to a fragment (or `location.hash` set) inside an open surface adds an entry with no
  // state of ours, one the page goes to rather than one it returns to: it holds the same
  // surfaces, so it takes the mark (and the router's state, which a router may need on a later
  // step) and nothing closes. Inside a surface, it is one more step down to the page's own entry.
  const navigation = navigationApi();
  const index = navigation?.currentEntry?.index;
  // Where the Navigation API tells the direction, a step back is never the fragment's own.
  const back = index !== undefined && fromIndex !== undefined && index < fromIndex;
  const mark = readMark() ?? (back ? markUnder(index) : null);
  if (
    !mark &&
    !back &&
    from !== null &&
    from.open.length > 0 &&
    location.href !== fromHref &&
    withoutHash(location.href) === withoutHash(fromHref)
  ) {
    const here: Mark = isPageEntry(from) ? from : { ...from, under: (from.under ?? 0) - 1 };
    const last = appState(lastSeenState);
    const own: unknown = history.state;
    const both = isPlainObject(last) && isPlainObject(own);
    write('replaceState', stateWith(here, both ? { ...last, ...own } : (own ?? last)));
    see(here);
    return;
  }
  see(mark);
  const before = armed;
  // Whether the entry a mark is on is that of a surface open until now.
  const live = (on: Mark | null) =>
    on !== null && before.some(({ id, at }) => at === on.open.length - 1 && on.open[at] === id);
  // A push put off never lands once the page has stepped, whether or not the browser said so.
  if (pushing && !isPutOff()) cancelPush();
  // As many overlays close as lost their entry, the newest first. One opened over them whose entry
  // isn't there yet (its push put off, or waiting for a press) is on top, so it closes in the place
  // of the lowest, which stays open and adds its entry again at the next press.
  const passed = armed.filter((entry) => !holds(entry, mark)).reverse();
  const top = passed[0]?.opened ?? Infinity;
  const above = waiting.filter(({ opened }) => opened > top).reverse();
  const gone = [...above, ...passed].slice(0, passed.length);
  armed = armed.filter((entry) => !passed.includes(entry));
  waiting = waiting.filter((entry) => !gone.includes(entry));
  for (const entry of passed) added.delete(entry.id);
  counter += 1;
  const step = counter;
  wait(...passed.filter((entry) => !gone.includes(entry)).map((entry) => again(entry, step)));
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
  // Nor from the page's own entry, whose Back is one to another page.
  const wasLive = isPageEntry(from) || live(from);
  // The entry landed on is the same page's, nearer its start: one with a shorter mark of the
  // same page, or, where a router replaced its state (the Pages Router does on Back), the entry
  // one step below where the Navigation API tells (the one the overlay was opened on, whose
  // address the page may have replaced since), or one at the same address with no mark. Not a
  // jump of several entries, nor a Forward: the index last seen may be older than the entry left
  // (a router's push since), never newer, so either is a step from further than it says.
  const stepsBack = index !== undefined && fromIndex !== undefined ? fromIndex - index : undefined;
  // With a mark there, by the entry the page was on: one step, or none told where a push of the
  // page's went unseen.
  const steps = index !== undefined && fromEntry !== undefined ? fromEntry - index : 1;
  const oneBack = steps === 0 || steps === 1;
  const samePageBefore = mark
    ? mark.base === from?.base && mark.open.length < from.open.length && oneBack
    : stepsBack === 1 || (location.href === fromHref && (stepsBack ?? 0) === 0);
  if (gone.length === 0 && from !== null && from.open.length > 0 && !wasLive && samePageBefore) {
    marksAhead = true;
    history.back();
    return;
  }
  // Forward onto an entry of surfaces that are closed (Back closed them, or a navigation from
  // inside one left it): go on forward where the Navigation API says there is somewhere to go;
  // elsewhere the page stays there, and the next Back steps over it.
  if (gone.length === 0 && mark && mark.open.length > 0 && !live(mark)) {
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
  if (marksAhead || waiting.length > 0 || closing.size > 0 || popping) return;
  if ((readMark()?.open.length ?? 0) > 0 || (lastSeenMark()?.open.length ?? 0) > 0) return;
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

// Set by every step through history, cleared by the next user activation. Chromium's rule
// against trapping Back (its history manipulation intervention) counts activation since the
// page was last navigated to, and a `popstate` is such a navigation: an entry added after a Back
// with no press or key since may mark the app's own entries as ones its Back button skips. So
// after a Back, a surface that asks first, or opens, waits for a fresh activation before adding
// its entry. Only where the browser has `navigator.userActivation` (elsewhere it isn't known,
// and an entry is added at once, as before).
let needsFreshActivation = false;

// Whether the page has had a user activation, since the last step through history (unknown: yes).
function activated(): boolean {
  const activation = userActivation();
  return activation === undefined || (activation.hasBeenActive && !needsFreshActivation);
}

// Whether an event can be a user activation: the browser grants one for a key other than
// Escape, a mouse's press, and the end of a touch or a pen's press, never a touch's
// `pointerdown`, nor a mouse's `pointerup` (the release of the mouse's own back button
// arrives after the step it took).
function grantsActivation(event: Event): boolean {
  if (event.type === 'keydown') return (event as KeyboardEvent).key !== 'Escape';
  if (event.type === 'pointerdown') return (event as PointerEvent).pointerType === 'mouse';
  if (event.type === 'pointerup') return (event as PointerEvent).pointerType !== 'mouse';
  return true;
}

const ACTIVATING = ['pointerdown', 'pointerup', 'mousedown', 'keydown', 'touchend'] as const;
let watchingActivation = false;

// Chromium's Back button skips an entry added before the page had a user activation (its rule
// against trapping Back), so an overlay open from the start (`defaultOpen`) adds its entry at
// the first press or key other than Escape instead, and one arming after a Back at the next
// (`needsFreshActivation`).
// A touch's `pointerdown` grants no activation, so every event checks again.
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

// Where the mark of the entry the page is on lists the overlay, if it can take up the entry it
// added before: it opened again as it left, or its page came back with the entry (a link, then
// Back, in a router that keeps its pages; 2026-12-26). -1 if it closed and opens again over
// another, still open, whose entry lies above, or on another page of the app's.
function ownPlace(id: string): number {
  const mark = readMark();
  if (!mark || isPageEntry(mark)) return -1;
  const at = mark.open.lastIndexOf(id);
  const last = places.get(id);
  if (!last) return -1;
  if (last.closed && (last.href !== location.href || armed.some((entry) => entry.at > at)))
    return -1;
  // Under another's entry, only if its last entry is there still: one ahead, or gone, isn't.
  const here = navigationApi()?.currentEntry?.index;
  const under = here === undefined ? at === last.at : (placeOf(last.key) ?? Infinity) < here;
  return under || at === mark.open.length - 1 ? at : -1;
}

function ready(request: Request): boolean {
  // A step off a closed overlay's entry is under way: the entry is added where it lands. One
  // taken up is no new entry, so it needs no activation: waiting, it was a dead one to a Back.
  // Nor while a navigation is put off, another's push or the page's own, which this one's push would
  // cancel: it waits until that one lands or fails.
  if (popping || isPutOff() || (!activated() && ownPlace(request.id) < 0)) return false;
  const { after } = request;
  return after === undefined || !armed.some((entry) => entry.opened > after);
}

// Arms the waiting surfaces that may arm now, oldest first.
function flush() {
  for (const request of [...waiting]) {
    if (!ready(request)) continue;
    waiting = waiting.filter((entry) => entry !== request);
    armNow(request);
  }
  if (waiting.length > 0 && !activated()) watchActivation();
}

// Keeps the surfaces waiting in the order they opened, so their entries lie in it.
function wait(...requests: Request[]) {
  const ids = requests.map(({ id }) => id);
  waiting = [...waiting.filter(({ id }) => !ids.includes(id)), ...requests].sort(
    (one, other) => one.opened - other.opened,
  );
}

// The request of a surface still open whose entry a step took.
function again({ id, onBack, opened }: Armed, after: number): Request {
  return { id, onBack, opened, after };
}

// Adds the overlay's history entry, or waits until it may (`ready`).
function arm({ id, onBack, after }: Omit<Request, 'opened'>) {
  startListening();
  watchWrites();
  // One armed again after a Back takes that Back's number, so others waiting on the same Back
  // aren't held behind it.
  if (after === undefined) counter += 1;
  const request: Request = { id, onBack, after, opened: after ?? counter };
  if (ready(request)) armNow(request);
  else {
    wait(request);
    if (!activated()) watchActivation();
  }
}

function armNow(request: Request) {
  const { id, onBack } = request;
  let { opened } = request;
  // An entry of the page's own with surfaces still open over it (a router's push from inside a
  // dialog, or its replace where the browser has no Navigation API): they're open on it, so a
  // Back to it from the surface arming now closes that one alone.
  const top = armed.at(-1);
  const current =
    currentMark() ??
    (top
      ? {
          base: added.get(top.id)?.mark.base ?? uniqueBase(),
          // Each in its own place, those closed meanwhile left empty.
          open: Array.from({ length: top.at + 1 }, (_, at) => {
            return armed.find((entry) => entry.at === at)?.id ?? '';
          }),
          under: top.at + 1,
        }
      : null);
  // A router rewrote the entry's state: stamp the mark on it again, so a Back landing here
  // still knows which overlays it holds.
  let at = ownPlace(id);
  let late: Mark | undefined;
  let taken: Mark | undefined;
  // The page's own entries under it are the same for a surface added above.
  const under = current?.under === undefined ? null : { under: current.under };
  if (current && !readMark()) write('replaceState', stateWith(current));
  const spentTop = current?.spent && current.open.at(-1);
  if (at >= 0 && spentTop !== id) {
    // Still in history, here or under a surface inside it: a second entry would be a Back that
    // does nothing. It keeps its place among those open, too.
    const last = places.get(id);
    if (last && !last.closed) opened = last.opened;
  } else if (current && spentTop) {
    // The page is on a spent entry (a dialog that just closed): this overlay takes it over, so
    // closing one dialog and opening another leaves one entry, not two.
    const mark: Mark = { base: current.base, open: [...current.open.slice(0, -1), id], ...under };
    if (!write('replaceState', stateWith(mark))) return;
    // The entry is this overlay's from now on, by its key, even where the app puts the write off.
    taken = mark;
    see(mark);
    at = mark.open.length - 1;
    closing.delete(spentTop);
    places.delete(spentTop);
    added.delete(spentTop);
  } else {
    const base = current?.base ?? uniqueBase();
    if (!current) write('replaceState', stateWith({ base, open: [] }));
    const mark: Mark = { base, open: [...(current?.open ?? []), id], ...under };
    const below = navigationApi()?.currentEntry?.key;
    if (!write('pushState', stateWith(mark))) return;
    // Put off by the app: the page is on the entry below yet, whose key isn't the overlay's. The
    // mark tells until the push lands (`landPush`).
    if (below !== undefined && navigationApi()?.currentEntry?.key === below) {
      if (!isPutOff()) {
        // Refused at once (`preventDefault()` in the app's `navigate` listener): none will land.
        waitForPress(request);
        return;
      }
      late = mark;
      pushing = { request, on: current ?? { base, open: [] } };
      see(pushing.on);
    } else {
      see(mark);
      marksAhead = false;
    }
    at = mark.open.length - 1;
  }
  // Open again (its old entry left under a push of the page's): it's no closed overlay now.
  closing.delete(id);
  let { key, href } = places.get(id) ?? { key: undefined, href: location.href };
  // Not where the entry the page is on is another's, above its own.
  const mark = late ?? taken ?? currentMark();
  if (mark && owner(mark) === id) {
    key = late ? undefined : navigationApi()?.currentEntry?.key;
    href = location.href;
    added.set(id, { mark, key, href });
  }
  places.set(id, { key, href, at, closed: false, opened });
  armed = [...armed.filter((entry) => entry.id !== id), { id, onBack, opened, at, key }].sort(
    (one, other) => one.at - other.at,
  );
}

// The overlay closed, or its effect ends: it stops waiting, and an armed one is disarmed.
function release(id: string) {
  waiting = waiting.filter((entry) => entry.id !== id);
  if (armed.some((entry) => entry.id === id)) disarm(id);
  else if (armed.length === 0) stopListening();
  // While a fresh activation is due, keep watching: the press that opens the next surface
  // must clear it before that surface arms.
  if (waiting.length === 0 && !needsFreshActivation) stopWatchingActivation();
}

// The overlay closed another way. Its entry stays, marked spent, and the next Back steps over
// it: a step back now would reach the router, which drops a navigation still loading for it (a
// dialog's "Save", then a new page). But an entry the page has replaced (a router's replace from
// the dialog's action, the address changed in place), in the closing press or after it, is no use
// to anyone: the module steps back off it and carries the page's address and state onto the
// page's own entry (`settle`).
function disarm(id: string) {
  armed = armed.filter((entry) => entry.id !== id);
  if (pushing?.request.id === id) {
    // Its entry isn't there yet: a write of the page's own cancels the push, and none is left.
    const { on } = pushing;
    pushing = null;
    added.delete(id);
    if (write('replaceState', stateWith(on))) see(on);
    // One closed below it, whose entry the page has replaced, waited for it (`settle`).
    if (closing.size > 0) queueMicrotask(settle);
    flush();
    if (armed.length === 0) stopListening();
    return;
  }
  closing.add(id);
  // The page may go on from it and come back: its dead entry then lies behind a page of no mark.
  marksAhead = true;
  if (replacedHere() !== undefined) {
    queueMicrotask(settle);
  } else if (!navigationApi()?.transition) {
    // Not while the push of one above it, or a navigation of the app's own, is under way: a write
    // would cancel it. Not marked, the entry is a dead one all the same, which Back steps over.
    const current = currentMark();
    if (current && owner(current) === id && !current.spent) {
      const mark: Mark = { ...current, spent: true };
      if (write('replaceState', stateWith(mark))) see(mark);
    }
  }
  flush();
  if (armed.length === 0) stopListening();
}

// The closed overlay whose entry the page is on, if the page has replaced it with another address.
// A rewrite at the same address (a router's refresh, decision 11) isn't one: a close that also
// starts a navigation would have it cancelled by the step, so that entry stays spent. The entry is
// the overlay's by its Navigation API key where the browser has one (a key stays through a
// replace, at another address or without the mark); elsewhere by the mark on top (or the mark last
// seen at its address, decision 11), but not on a fragment's entry, which holds the same mark.
function replacedHere(): string | undefined {
  const key = navigationApi()?.currentEntry?.key;
  const top = key === undefined ? owner(currentMark()) : undefined;
  for (const id of closing) {
    const record = added.get(id);
    if (!record || record.href === location.href) continue;
    if (
      key === undefined
        ? id === top && withoutHash(record.href) !== withoutHash(location.href)
        : record.key === key
    )
      return id;
  }
  return undefined;
}

// Steps back off the entry the page is on, if a closed overlay added it and the page has replaced
// it since, and carries what the page wrote (its address and state) onto the entry it lands on,
// the page's own. A surface still open above a closed one keeps both.
function settle() {
  // One put off (the push of a surface opened over the entry, the page's own) would be cancelled by
  // the step. A replace that lands comes back here (`noteWrite`); a push leaves the entry behind.
  if (popping || isPutOff()) return;
  const id = replacedHere();
  const record = id === undefined ? undefined : added.get(id);
  if (id === undefined || !record) {
    if (armed.length === 0) stopListening();
    return;
  }
  const to: Mark = { ...record.mark, open: record.mark.open.slice(0, -1) };
  const left = { state: history.state, href: location.href };
  // The step leaves an overlay's entry, whatever its state says now: scroll restoration passes
  // over it.
  noteOwnStep(true);
  const navigation = navigationApi();
  const here = navigation?.currentEntry;
  if (here && navigation?.traverseTo && navigation.entries) {
    // Where the Navigation API tells, only to the entry below in the same document, and with a
    // promise that says whether the step happened (a write of the page's can cancel it).
    const below = navigation.entries()[here.index - 1];
    if (!below?.sameDocument) {
      noteOwnStep(false);
      closing.delete(id);
      return;
    }
    popping = { id, to, toKey: below.key, ...left, writes: [] };
    const step = navigation.traverseTo(below.key);
    step.finished?.catch(() => {});
    step.committed.catch(() => {
      // Cancelled (a navigation to another page) before the browser began it: the entry stays.
      if (popping?.toKey !== below.key || popping.started) return;
      endPop();
      closing.delete(id);
      flush();
      settle();
    });
  } else {
    popping = { id, to, ...left, writes: [] };
    history.back();
  }
  startListening();
  marksAhead = true;
}

// Writes of the page's own, through the Navigation API: a replace of a closed overlay's entry
// takes the entry away now (`settle`; an open one's is read from its address as it closes), and
// one while a step is under way is made again once it lands (browsers that still take the step
// take it from where it was asked). Kept for the document's life once added, as the `popstate`
// listener below: one check for each navigation.
let watchingWrites = false;

function watchWrites() {
  const navigation = navigationApi();
  if (watchingWrites || !navigation?.addEventListener) return;
  watchingWrites = true;
  navigation.addEventListener('currententrychange', noteWrite);
  navigation.addEventListener('navigate', noteWrite);
  navigation.addEventListener('navigateerror', noteFailed);
}

// The push put off has landed: the entry is the overlay's from now on, and those waiting for it add
// their own, once the browser is done with this one.
function landPush(id: string) {
  pushing = null;
  marksAhead = false;
  see(readMark());
  const key = navigationApi()?.currentEntry?.key;
  for (const record of [armed.find((entry) => entry.id === id), added.get(id), places.get(id)])
    if (record) record.key = key;
  queueMicrotask(flush);
}

// A navigation failed, or another took its place: those that waited for the page's own go on, once
// that other one, if any, has begun. (A write of the module's own that fails says so itself.)
function noteFailed() {
  if (pushing) cancelPush();
  else if (carrying && !writing) queueMicrotask(carry);
  else if (waiting.length > 0 && !writing) queueMicrotask(flush);
}

// The push put off never lands: the app refused it, or another navigation took its place. The
// overlay waits for the next press, or key other than Escape, with those that waited for it: made
// again at once, it could cancel that navigation, or be refused for ever.
function cancelPush() {
  if (!pushing) return;
  const { request } = pushing;
  pushing = null;
  armed = armed.filter((entry) => entry.id !== request.id);
  added.delete(request.id);
  waitForPress(request);
}

function waitForPress(request: Request) {
  wait(request);
  needsFreshActivation = true;
  watchActivation();
}

interface NavigateEventLike extends Event {
  navigationType?: string;
  destination?: { key?: string; url?: string; sameDocument?: boolean };
  formData?: unknown;
  downloadRequest?: string | null;
}

// Set while the page leaves by a document load that replaced an overlay's entry: the step down
// to the page's own entry is the module's, heard by no one, and the load is made where it lands.
let leaving: { to: string; url: string; asked?: boolean } | null = null;
// Set once the app has answered such a load itself (`intercept()` in its own `navigate` listener).
// Nothing tells that before the load is held back, and holding it back rejects the promises of the
// app's `navigation.navigate()`, so from then on its replaces are left to it (2026-12-26).
let intercepts = false;

function loadLeft() {
  const left = leaving;
  if (!left || left.asked) return;
  left.asked = true;
  noteOwnStep(false);
  // The page may stay all the same: its own navigation guard refuses the load as it's asked, or
  // the person answers the browser's question about unsaved changes, asked in `beforeunload`, with
  // Stay (a task set there runs after the answer). That task runs after Leave too, and nothing
  // tells the two apart in every browser (Chromium alone is known to fire `navigateerror` on
  // Stay), so a press while the next page loads then adds an entry: one more stop for Back,
  // rather than a surface with none. A load that turns out to be a download is told to no one,
  // so the surface has no entry then.
  let asked: NavigateEventLike | undefined;
  const onNavigate = (event: Event) => (asked = event);
  const onUnload = (event: BeforeUnloadEvent) => {
    if (event.defaultPrevented || event.returnValue) setTimeout(() => stay(left.to));
  };
  // Or the app makes it a navigation of its own: the page is the same, on its own entry.
  let kept = false;
  const onWrite = () => {
    if (writing) return;
    kept = true;
    stay(left.to);
  };
  const navigation = navigationApi();
  navigation?.addEventListener?.('navigate', onNavigate);
  // Left in place: an app may put the change off (`precommitHandler`).
  const once = { once: true };
  navigation?.addEventListener?.('currententrychange', onWrite, once);
  window.addEventListener('beforeunload', onUnload, once);
  // Still `leaving` as the load is asked for: where the browser refused the step, the page is on
  // the overlay's entry yet, and the module would hold its own load back and step again.
  try {
    location.replace(left.url);
  } finally {
    leaving = null;
  }
  navigation?.removeEventListener?.('navigate', onNavigate);
  if (!kept && !asked?.defaultPrevented) return;
  window.removeEventListener('beforeunload', onUnload);
  navigation?.removeEventListener?.('currententrychange', onWrite);
  if (asked?.defaultPrevented) stay(left.to);
  // Not where the address is only a fragment away from the page's own entry, which loads nothing.
  else if (asked?.destination?.sameDocument === false) intercepts = true;
}

// The load was refused and the page stays, on its own entry (`to`), the surfaces above it still
// open: the step down took their entries, so each waits to add one again, as after a Back it
// refused (2026-12-24).
function stay(to: string) {
  if (navigationApi()?.currentEntry?.key !== to) return;
  const mark = readMark();
  see(mark);
  if (pushing && !isPutOff()) cancelPush();
  const gone = armed.filter((entry) => !holds(entry, mark));
  armed = armed.filter((entry) => !gone.includes(entry));
  counter += 1;
  for (const { id } of gone) added.delete(id);
  wait(...gone.map((entry) => again(entry, counter)));
  marksAhead = true;
  flush();
}

// A replace that loads another document from an overlay's entry (a router's replace that ends as
// a full page load, the surface still open or just closed) would give the new page that entry and
// leave the old page's under it, a stop for Back at an address that may be gone. It is made from
// the page's own entry instead: the module steps down to it (the overlays' entries above it, one
// each), then loads the address there. Only where the Navigation API tells the entries apart and
// the load can be held back; elsewhere the entry stays (closeOnBack's docs say so).
function leaveFromOverlayEntry(event: NavigateEventLike): boolean {
  const navigation = navigationApi();
  const here = navigation?.currentEntry;
  const url = event.destination?.url;
  if (
    intercepts ||
    leaving ||
    writing ||
    popping ||
    // The page refused it: it isn't to be made again.
    event.defaultPrevented ||
    !event.cancelable ||
    event.navigationType !== 'replace' ||
    event.destination?.sameDocument !== false ||
    event.formData ||
    event.downloadRequest ||
    !url ||
    !here ||
    !navigation?.traverseTo ||
    !navigation.entries
  )
    return false;
  const mark = currentMark();
  const depth = mark ? mark.open.length - (mark.under ?? 0) : 0;
  if (depth <= 0) return false;
  const entries = navigation.entries();
  const below = entries.slice(here.index - depth, here.index);
  if (below.length !== depth || !below.every((entry) => entry.sameDocument)) return false;
  event.preventDefault();
  const to = below[0]!.key;
  leaving = { to, url };
  noteOwnStep(true);
  // After the event: Firefox refuses a step begun inside another navigation's `navigate` event.
  // The address is loaded once the step lands (`popstate`), or from where the page is if the
  // step is refused, as before.
  setTimeout(() => {
    const step = navigation.traverseTo!(to);
    step.finished?.catch(() => {});
    step.committed.catch(loadLeft);
  });
  return true;
}

function noteWrite(event: Event) {
  const type = (event as Event & { navigationType?: string }).navigationType;
  if (event.type === 'navigate') {
    if (leaveFromOverlayEntry(event as NavigateEventLike)) return;
    const to = (event as Event & { destination?: { key?: string } }).destination?.key;
    if (popping && type === 'traverse' && to === popping.toKey) popping.started = true;
    return;
  }
  if (type === 'traverse') {
    carrying = null;
    if (popping) popping.taken = true;
    // Before the `popstate`, which a router may hear first.
    else forgetClosing();
  }
  if (writing || (type !== 'push' && type !== 'replace')) return;
  if (type === 'push') pageIndex = navigationApi()?.currentEntry?.index;
  if (carrying) {
    if (type === 'replace') {
      queueMicrotask(carry);
      return;
    }
    carrying = null;
  }
  if (pushing) {
    const { id } = pushing.request;
    if (type === 'push' && owner(readMark()) === id) {
      landPush(id);
      return;
    }
    cancelPush();
  }
  if (popping) {
    if (popping.taken) return;
    popping.writes.push({
      method: type === 'push' ? 'pushState' : 'replaceState',
      state: history.state,
      href: location.href,
    });
    return;
  }
  // `settle` tells whether the entry replaced is a closed overlay's (with none closed, a shortcut:
  // it would find nothing).
  if (type === 'replace' && closing.size > 0) queueMicrotask(settle);
  // Those that waited for a navigation put off.
  if (waiting.length > 0) queueMicrotask(flush);
}

// A step of the person's own: an entry a closed overlay left is a dead one from now on, which the
// next Back steps over (a router writes the entry it lands on, and that write is its answer to the
// step, not the page replacing the overlay's entry).
function forgetClosing() {
  for (const id of closing) added.delete(id);
  closing.clear();
}

function endPop() {
  popping = null;
  noteOwnStep(false);
}

// Whether a `popstate` is the landing of the module's own step.
function isLanding(pop: Pop): boolean {
  const key = navigationApi()?.currentEntry?.key;
  if (pop.toKey !== undefined && key !== undefined) return key === pop.toKey;
  const mark = readMark();
  return mark !== null && mark.base === pop.to.base && mark.open.join() === pop.to.open.join();
}

// The module's own step off a closed overlay's entry landed.
function land(pop: Pop) {
  endPop();
  closing.delete(pop.id);
  added.delete(pop.id);
  const from = location.href;
  // The entry landed on keeps its own mark (spent, if its overlay closed too; the page's own),
  // and takes the router's state from the one left: the router never heard the step, and a
  // refresh may have rewritten that state since.
  const landed = readMark() ?? pop.to;
  write('replaceState', stateWith(landed, pop.state), pop.href);
  see(landed);
  for (const { method, state, href } of pop.writes) {
    // The page's own writes, made again where it is now; a push to another page carries no mark.
    const mark = method === 'replaceState' ? landed : null;
    if (write(method, stateWith(mark, state), href)) see(mark);
  }
  if (pop.writes.length > 0) marksAhead = true;
  const last = pop.writes.at(-1);
  if (isPutOff() && last?.method !== 'pushState') {
    const { state, href } = last ?? pop;
    carrying = { state, href, mark: landed, from };
  } else {
    tellRouters();
  }
}

// Tells the routers where the page is now: one may have heard the step as a Back to the state
// the entry landed on held (a listener added before the module's runs first), and its own
// `popstate` handler restores the state carried here instead.
function tellRouters() {
  carrying = null;
  see(readMark() ?? lastSeenMark());
  noteOwnStep(true);
  resyncing = true;
  try {
    window.dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
  } finally {
    resyncing = false;
    noteOwnStep(false);
  }
  flush();
  settle();
}

// A write landed, or failed, while one carried to the page's own entry was put off.
function carry() {
  if (!carrying || isPutOff()) return;
  const { state, href, mark, from, again } = carrying;
  // A router's answer to the step it heard took its place: it's made once more.
  if (!again && href !== from && location.href === from) {
    carrying.again = true;
    write('replaceState', stateWith(mark, state), href);
    if (isPutOff()) return;
  }
  tellRouters();
}

// Every step through history, from the module's load, even one no surface hears (the module
// listens to `popstate` only while it has surfaces): the next entry waits for a fresh
// activation (`needsFreshActivation`), and the press that opens the next surface clears it.
// It listens in the capture phase, before any router: the module's own step off a closed
// overlay's entry stops there (`land`), so no router hears it as a Back.
if (typeof window !== 'undefined')
  window.addEventListener(
    'popstate',
    (event) => {
      if (userActivation() !== undefined && !resyncing) {
        needsFreshActivation = true;
        watchActivation();
      }
      if (resyncing) return;
      // The step down before a document load from an overlay's entry: nothing closes, and no
      // router hears it, since the page is leaving.
      // A step while the load is asked for is that of a fragment, the page's own.
      if (leaving && !leaving.asked) {
        event.stopImmediatePropagation();
        if (navigationApi()?.currentEntry?.key === leaving.to) loadLeft();
        return;
      }
      const pop = popping;
      if (pop && isLanding(pop)) {
        event.stopImmediatePropagation();
        land(pop);
        return;
      }
      forgetClosing();
      // Another step (the person's own Back at the same moment) overtook the module's: the browser
      // takes steps in turn, so the module's, not landed first, never will.
      if (pop) endPop();
    },
    true,
  );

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
   * `onClose` isn't called, and its entry comes back at the next press, or key other than Escape.
   * @default "any"
   */
  closedBy?: ClosedBy;
}

/**
 * Closes a surface when the person goes Back: the browser's Back button, Android's back
 * gesture or the iPhone's edge swipe close the dialog or sheet on top instead of leaving the
 * page. Back calls `onClose`, the same path as Escape, so a surface that asks before closing
 * asks on Back too. If it stays open, its entry comes back for the next Back at the next press,
 * or key other than Escape (so Chromium's rule against trapping Back never skips the page):
 * Escape grants the page no user activation, so after Back, Escape on the question, then Back,
 * the second Back leaves the page. Pass the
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
    if ((lastSeenMark()?.open.length ?? 0) > 0 || marksAhead) startListening();
  }, [modal, enabled]);
  const onCloseRef = useRef(onClose);
  // Read when Back comes, since an app may turn `closedBy="none"` on only while an action runs.
  const holdRef = useRef(closedBy === 'none');
  useEffect(() => {
    onCloseRef.current = onClose;
    holdRef.current = closedBy === 'none';
  });
  // Closes the surface, unless the person may not close it: then Back only keeps the page.
  const requestClose = () => {
    if (!holdRef.current) onCloseRef.current();
  };
  // Bumped when Back took the entry: a surface still open afterwards (it asked first) adds it again.
  const [backs, setBacks] = useState(0);
  // The Back that took the entry, until the surface arms again or closes.
  const takenAt = useRef<number | undefined>(undefined);
  // An insertion effect ends only as the surface leaves the page, not as `<Activity>` hides it.
  useInsertionEffect(() => () => void places.delete(id), [id]);
  // Two that open together add their entries in the order they lie, so Back closes the top one.
  const active = useOverlayTurn() && open && enabled;

  useEffect(() => {
    // Closed, not hidden with its page, whose effects don't run.
    const last = places.get(id);
    if (!open && last) last.closed = true;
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
  }, [active, open, modal, id, backs]);

  // A non-modal surface takes only a close request (Android's back gesture).
  useCloseWatcher({ open: active && !modal, onClose: requestClose });
}

/** For tests: how many overlays the module keeps a place for. */
export const keptPlacesForTests = () => places.size;

/** For tests: forgets every overlay the module knows of. */
export function resetCloseOnBackForTests() {
  armed = [];
  waiting = [];
  closing = new Set();
  added.clear();
  places.clear();
  if (watchingWrites) {
    navigationApi()?.removeEventListener?.('currententrychange', noteWrite);
    navigationApi()?.removeEventListener?.('navigate', noteWrite);
    navigationApi()?.removeEventListener?.('navigateerror', noteFailed);
  }
  watchingWrites = false;
  pushing = null;
  carrying = null;
  leaving = null;
  intercepts = false;
  endPop();
  counter = 0;
  marksAhead = false;
  noteSeenMark(null);
  lastSeenHref = '';
  lastSeenState = null;
  lastSeenIndex = undefined;
  pageIndex = undefined;
  needsFreshActivation = false;
  removeListeners();
  stopWatchingActivation();
}
