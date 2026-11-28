import { act, renderHook } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { useKeyboardInset } from './use-keyboard-inset';

type Listener = () => void;

/** An event target that counts its listeners, by event name. */
function fakeTarget() {
  const listeners = new Map<string, Set<Listener>>();
  return {
    listeners,
    addEventListener: (type: string, listener: Listener) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(listener);
    },
    removeEventListener: (type: string, listener: Listener) =>
      listeners.get(type)?.delete(listener),
    fire: (type: string) => act(() => listeners.get(type)?.forEach((listener) => listener())),
  };
}

/** A visual viewport as a phone browser reports it, with `covered` px of keyboard. */
function stubViewport(covered: number, scale = 1) {
  const viewport = { ...fakeTarget(), scale, offsetTop: 0, height: window.innerHeight - covered };
  Object.defineProperty(window, 'visualViewport', { value: viewport, configurable: true });
  return viewport;
}

/** A keyboard rect `height` px tall whose top is `top` px down the window (docked by default). */
function keyboardRect(height: number, top = window.innerHeight - height) {
  return { top, height } as DOMRectReadOnly;
}

/** The VirtualKeyboard API (Chromium), its keyboard `height` px tall and docked at the bottom. */
function stubVirtualKeyboard(height: number, overlaysContent = true) {
  const keyboard = {
    ...fakeTarget(),
    overlaysContent,
    boundingRect: keyboardRect(height),
  };
  Object.defineProperty(navigator, 'virtualKeyboard', { value: keyboard, configurable: true });
  return keyboard;
}

afterEach(() => {
  Object.defineProperty(window, 'visualViewport', { value: undefined, configurable: true });
  Object.defineProperty(navigator, 'virtualKeyboard', { value: undefined, configurable: true });
});

function Inset() {
  return <span>{useKeyboardInset()}</span>;
}

describe('useKeyboardInset', () => {
  it('reads the visual viewport without the VirtualKeyboard API, following its resizes', () => {
    const viewport = stubViewport(300);
    const { result, unmount } = renderHook(() => useKeyboardInset());
    expect(result.current).toBe(300);
    viewport.height = window.innerHeight;
    viewport.fire('resize');
    expect(result.current).toBe(0);
    unmount();
    expect(viewport.listeners.get('resize')?.size).toBe(0);
  });

  it("reads a docked keyboard's bounding rect where it overlays the content, and its geometry changes", () => {
    // The visual viewport keeps its size: the keyboard lies over it.
    stubViewport(0);
    const keyboard = stubVirtualKeyboard(320.4);
    const { result, unmount } = renderHook(() => useKeyboardInset());
    expect(result.current).toBe(320);
    keyboard.boundingRect = keyboardRect(0, 0);
    keyboard.fire('geometrychange');
    expect(result.current).toBe(0);
    unmount();
    expect(keyboard.listeners.get('geometrychange')?.size).toBe(0);
  });

  it("counts a floating keyboard from its top edge to the window's bottom", () => {
    stubViewport(0);
    const keyboard = stubVirtualKeyboard(0);
    keyboard.boundingRect = keyboardRect(200, 300);
    const { result } = renderHook(() => useKeyboardInset());
    expect(result.current).toBe(window.innerHeight - 300);
  });

  it('is 0 for an empty rect, and never more than the window', () => {
    stubViewport(0);
    const keyboard = stubVirtualKeyboard(0);
    keyboard.boundingRect = keyboardRect(0, 0);
    const { result } = renderHook(() => useKeyboardInset());
    expect(result.current).toBe(0);
    keyboard.boundingRect = keyboardRect(100, -50);
    keyboard.fire('geometrychange');
    expect(result.current).toBe(window.innerHeight);
  });

  it('reads again when overlaysContent is turned on or off with the keyboard open', () => {
    // Before: the visual viewport shrinks by the 280px keyboard.
    const viewport = stubViewport(280);
    const keyboard = stubVirtualKeyboard(280, false);
    const { result } = renderHook(() => useKeyboardInset());
    expect(result.current).toBe(280);
    // Turned on: no keyboard event, but the visual viewport grows back to the window's size.
    keyboard.overlaysContent = true;
    viewport.height = window.innerHeight;
    viewport.fire('resize');
    expect(result.current).toBe(280);
    // Turned off again: the visual viewport shrinks once more.
    keyboard.overlaysContent = false;
    viewport.height = window.innerHeight - 280;
    viewport.fire('resize');
    expect(result.current).toBe(280);
    keyboard.overlaysContent = true;
    keyboard.boundingRect = keyboardRect(0, 0);
    viewport.height = window.innerHeight;
    viewport.fire('resize');
    expect(result.current).toBe(0);
  });

  it('keeps the visual viewport reading while the keyboard API leaves content alone', () => {
    stubViewport(280);
    stubVirtualKeyboard(999, false);
    const { result } = renderHook(() => useKeyboardInset());
    expect(result.current).toBe(280);
  });

  it('counts no keyboard on a pinch-zoomed page, whichever reading applies', () => {
    stubViewport(300, 2);
    stubVirtualKeyboard(320);
    const { result } = renderHook(() => useKeyboardInset());
    expect(result.current).toBe(0);
  });

  it('is 0 on the server', () => {
    stubVirtualKeyboard(320);
    expect(renderToString(<Inset />)).toBe('<span>0</span>');
  });
});
