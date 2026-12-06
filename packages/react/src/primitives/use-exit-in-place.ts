'use client';

import { useLayoutEffect, useState, type RefObject } from 'react';

/**
 * `value` from the last render while `open`, while `exiting`: a closing overlay shows what it
 * showed when it closed (architecture §3).
 */
export function useHeldWhileExiting<T>(value: T, exiting: boolean, open: boolean): T {
  const [held, setHeld] = useState(value);
  if (open && held !== value) setHeld(value);
  return exiting ? held : value;
}

/**
 * How far back to move a box whose end ran past the window's (`size`), never past the window's
 * start or, when it was out of sight there already, its own.
 */
const back = (start: number, end: number, size: number) =>
  -Math.min(Math.max(0, end - size), Math.max(0, start));

/**
 * Fixes a closing popover where it is, kept inside the window, so it never makes the page
 * scroll while it fades: React Aria stops placing it once it closes (architecture §3). `ref`
 * is the box React Aria places; reopening hands its position back.
 */
export function usePinnedWhileExiting(
  ref: RefObject<HTMLElement | null>,
  exiting: boolean,
  enabled = true,
) {
  useLayoutEffect(() => {
    const element = ref.current;
    if (!exiting || !enabled || !element) return;
    const { style } = element;
    const { position, top, left, right, bottom } = style;
    const start = element.getBoundingClientRect();
    let y = start.top;
    let x = start.left;
    const move = (dy: number, dx: number) => {
      y += dy;
      x += dx;
      style.top = `${y}px`;
      style.left = `${x}px`;
    };
    style.position = 'fixed';
    style.right = style.bottom = '';
    move(0, 0);
    // A transformed ancestor holds a fixed box: undo what the switch moved it.
    const moved = element.getBoundingClientRect();
    move(start.top - moved.top, start.left - moved.left);
    const page = element.ownerDocument.documentElement;
    const keepInWindow = () => {
      const box = element.getBoundingClientRect();
      move(
        back(box.top, box.bottom, page.clientHeight),
        back(box.left, box.right, page.clientWidth),
      );
    };
    keepInWindow();
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(keepInWindow);
    observer?.observe(element);
    return () => {
      observer?.disconnect();
      Object.assign(style, { position, top, left, right, bottom });
    };
  }, [ref, exiting, enabled]);
}
