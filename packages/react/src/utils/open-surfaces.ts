'use client';

import { useLayoutEffect, useReducer, useRef, useSyncExternalStore } from 'react';
import {
  changed,
  listeners,
  surfaces,
  type ElementRef,
  type OpenSurfaceKind,
} from './open-surface-store';

/**
 * What `read` gives, right from the first paint. Refs are filled, and surfaces add themselves, as
 * the page commits: after the render that reads them, and before `useSyncExternalStore` starts to
 * listen, which is after the paint. So it is read again, and listened for, in each commit too.
 */
function useReading<Value>(
  subscribe: (listener: () => void) => () => void,
  read: () => Value,
  onServer: () => Value,
): Value {
  const value = useSyncExternalStore(subscribe, read, onServer);
  const [, drawAgain] = useReducer((count: number) => count + 1, 0);
  useLayoutEffect(() => {
    const compare = () => {
      if (read() !== value) drawAgain();
    };
    const leave = subscribe(compare);
    compare();
    return leave;
  });
  return value;
}

/** The elements of the library's open surfaces, in the order they opened; `null` for one to come. */
const openElements = (kind: OpenSurfaceKind) =>
  [...surfaces]
    .filter((surface) => surface.kind === kind)
    .sort((a, b) => a.order - b.order)
    .map(({ ref }) => ref.current)
    // An iframe's have boxes in its own window, and lie over its own page.
    .filter((element) => !element || element.ownerDocument === document);

function isNativeModal(dialog: Element) {
  try {
    return dialog.isConnected && dialog.matches('dialog[open]') && dialog.matches(':modal');
  } catch {
    // A browser without the selector.
    return false;
  }
}
const findNativeModals = () => [...document.querySelectorAll('dialog[open]')].filter(isNativeModal);

// The native `<dialog>`s opened with `showModal()`, in the order they opened. One observer keeps
// them for every component that asks, as no event says that one opened.
let nativeModals: Element[] = [];
let watcher: MutationObserver | undefined;
let watching = 0;

function watchNative() {
  watcher?.observe(document, {
    subtree: true,
    attributes: true,
    attributeFilter: ['open'],
    // One taken out of the page while it is open changes no attribute.
    childList: nativeModals.length > 0,
  });
}

function noteNative(records: MutationRecord[]) {
  const before = nativeModals;
  const now = new Set(before);
  for (const { type, target } of records) {
    if (type !== 'attributes') continue;
    // Opened again, it is the last.
    now.delete(target as Element);
    now.add(target as Element);
  }
  nativeModals = [...now].filter(isNativeModal);
  if (
    nativeModals.length === before.length &&
    nativeModals.every((dialog, index) => dialog === before[index])
  ) {
    return;
  }
  if (!before.length !== !nativeModals.length) watchNative();
  changed();
}

function subscribeToModals(listener: () => void) {
  listeners.add(listener);
  watching += 1;
  if (watching === 1) {
    nativeModals = findNativeModals();
    watcher = new MutationObserver(noteNative);
    watchNative();
  }
  return () => {
    listeners.delete(listener);
    watching -= 1;
    if (watching > 0) return;
    watcher?.disconnect();
    watcher = undefined;
    nativeModals = [];
  };
}

/** Every open modal, each over the ones before it. */
function openModals() {
  const own = openElements('modal');
  const native = watcher ? nativeModals : findNativeModals();
  // A native one is in the browser's top layer, over the library's, with what is drawn inside it.
  return [
    ...own,
    ...native.flatMap((dialog) => [dialog, ...own.filter((modal) => dialog.contains(modal))]),
  ];
}

/**
 * Whether a modal is open: a dialog, a modal sheet or another surface of the library that holds
 * the page until it is closed, or a native `<dialog>` opened with `showModal()`. For something
 * that floats over the page and shouldn't cover one, such as a small video in the browser's top
 * layer. `false` on the server.
 *
 * With `around`, only a modal over that element counts: not the one that holds it, nor those under
 * that one, nor one drawn inside the element. The library's modals are taken to lie over each other
 * in the order they opened, and a native dialog over all of them, as the browser draws it, but for
 * those drawn inside it; native ones follow the order they opened, or their order in the page if
 * they were open before anything asked.
 *
 * Not seen: a native dialog in a shadow root, and a modal in another document (an iframe's).
 *
 * @param around A ref to the element that asks. The hook gives `false` while the ref is empty, and
 * reads it again each time its component renders: call it in the component that draws the element.
 *
 * @example
 * const covered = useModalOpen(playerRef);
 */
export function useModalOpen(around?: ElementRef): boolean {
  return useReading(
    subscribeToModals,
    () => {
      if (!around) return openModals().length > 0;
      const element = around.current;
      if (!element) return false;
      const modals = openModals();
      const under = modals.findLastIndex((modal) => modal?.contains(element));
      return modals.slice(under + 1).some((modal) => !element.contains(modal));
    },
    () => false,
  );
}

type Boxes = readonly DOMRectReadOnly[];
const NONE: Boxes = [];
const SIDES = ['left', 'top', 'width', 'height'] as const;
const inHalves = (length: number) => Math.round(length * 2);
/** Whether no box has moved, to half a pixel. */
const same = (a: Boxes, b: Boxes) =>
  a.length === b.length &&
  a.every((box, index) => SIDES.every((side) => inHalves(box[side]) === inHalves(b[index]![side])));

// Each open popup with its box, as the last frame read them.
let popups: { element: Element; box: DOMRectReadOnly }[] = [];
const readers = new Set<() => void>();
let frame: number | undefined;

// A popup moves without an event (a spring or an animation by `transform`, its container moved by
// script, content above it), so its box is read in every frame, before that frame is painted.
function readBoxes() {
  frame = requestAnimationFrame(readBoxes);
  popups = openElements('popup').flatMap((element) => {
    const box = element?.getBoundingClientRect();
    return element && box && box.width > 0 && box.height > 0 ? { element, box } : [];
  });
  for (const reader of readers) reader();
}

/** Runs the frames while a popup is open and a component asks for the boxes, and only then. */
function follow() {
  if (readers.size > 0 && [...surfaces].some(({ kind }) => kind === 'popup')) {
    frame ??= requestAnimationFrame(readBoxes);
    return;
  }
  if (frame === undefined) return;
  cancelAnimationFrame(frame);
  frame = undefined;
  popups = [];
  for (const reader of readers) reader();
}

function subscribeToBoxes(reader: () => void) {
  readers.add(reader);
  listeners.add(follow);
  follow();
  return () => {
    readers.delete(reader);
    follow();
    if (readers.size === 0) listeners.delete(follow);
  };
}
const subscribeToNothing = () => () => {};

/**
 * The box in the window of each menu, list of options, docked picker or other popup of the library
 * that is open, in the order they opened, kept up to date as they move: for something that floats
 * over the page and should keep clear of them. Plain tooltips and snackbars aren't among them (a
 * rich tooltip that stays is), nor is a popup in another document (an iframe's). Until a box moves by half a pixel the list is the same
 * one, so nothing renders again.
 *
 * @param enabled Whether to watch at all; `false` gives an empty list. @default true
 * @param around A ref to the element that asks: a popup drawn inside it is left out.
 *
 * @example
 * const boxes = useOpenPopupBoxes(floating, playerRef);
 */
export function useOpenPopupBoxes(enabled = true, around?: ElementRef): readonly DOMRectReadOnly[] {
  const last = useRef(NONE);
  return useReading(
    enabled ? subscribeToBoxes : subscribeToNothing,
    () => {
      if (!enabled) return NONE;
      const now = popups
        .filter(({ element }) => !around?.current?.contains(element))
        .map(({ box }) => box);
      if (!same(last.current, now)) last.current = now;
      return last.current;
    },
    () => NONE,
  );
}
