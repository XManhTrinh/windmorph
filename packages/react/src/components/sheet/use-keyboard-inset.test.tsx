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

/** The VirtualKeyboard API (Chromium), its keyboard `height` px tall. */
function stubVirtualKeyboard(height: number, overlaysContent = true) {
  const keyboard = {
    ...fakeTarget(),
    overlaysContent,
    boundingRect: { height } as DOMRectReadOnly,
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

  it("reads the keyboard's bounding rect where it overlays the content, and its geometry changes", () => {
    // The visual viewport keeps its size: the keyboard lies over it.
    stubViewport(0);
    const keyboard = stubVirtualKeyboard(320.4);
    const { result, unmount } = renderHook(() => useKeyboardInset());
    expect(result.current).toBe(320);
    keyboard.boundingRect = { height: 0 } as DOMRectReadOnly;
    keyboard.fire('geometrychange');
    expect(result.current).toBe(0);
    unmount();
    expect(keyboard.listeners.get('geometrychange')?.size).toBe(0);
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
