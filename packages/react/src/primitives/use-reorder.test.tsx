import { act, fireEvent, render, screen } from '@testing-library/react';
import { useRef, useState, type CSSProperties } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  useReorder,
  type ReorderMove,
  type ReorderOptions,
  type ReorderWhere,
} from './use-reorder';

const ROW = 40;

function List({
  initial = ['a', 'b', 'c', 'd'],
  keys: given,
  fixed = [] as string[],
  onReorder,
  onDragChange,
  slide,
  rowStyle,
}: {
  initial?: string[];
  /** The app's own order, when it changes it from outside. */
  keys?: string[];
  fixed?: string[];
  onReorder?: (keys: string[], move: ReorderMove<string>) => void;
  onDragChange?: ReorderOptions<string>['onDragChange'];
  slide?: ReorderOptions<string>['slide'];
  rowStyle?: CSSProperties;
}) {
  const [own, setKeys] = useState(initial);
  const keys = given ?? own;
  const listRef = useRef<HTMLUListElement>(null);
  const reorder = useReorder({
    keys,
    listRef,
    isMovable: (key) => !fixed.includes(key),
    onReorder: (next, move) => {
      onReorder?.(next, move);
      setKeys(next);
    },
    ...(onDragChange ? { onDragChange } : {}),
    ...(slide ? { slide } : {}),
  });
  return (
    <>
      <ul ref={listRef}>
        {keys.map((key) => (
          <li key={key} {...reorder.itemProps(key)} {...(rowStyle ? { style: rowStyle } : {})}>
            <button type="button" {...reorder.handleProps(key)}>
              Move {key}
            </button>
            {(['up', 'down', 'top', 'bottom'] as ReorderWhere[]).map((where) => (
              <button
                key={where}
                type="button"
                disabled={!reorder.canMove(key, where)}
                onClick={() => reorder.move(key, where)}
              >
                {where} {key}
              </button>
            ))}
          </li>
        ))}
      </ul>
      <output data-testid="dragged">{reorder.dragged ?? ''}</output>
      <output data-testid="target">{reorder.target ?? ''}</output>
    </>
  );
}

const order = () => screen.getAllByRole('listitem').map((row) => row.dataset.reorderKey);
const handle = (key: string) => screen.getByRole('button', { name: `Move ${key}` });

/** jsdom lays nothing out: each row is ROW px tall, in its place in the list. */
function layout(element: HTMLElement): DOMRect {
  const row = element.closest('li');
  if (element.tagName === 'UL' || !row) return new DOMRect(0, 0, 300, ROW * 4);
  const index = Array.from(row.parentElement!.children).indexOf(row);
  return new DOMRect(0, index * ROW, 300, ROW);
}
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    return layout(this);
  });
  vi.stubGlobal('requestAnimationFrame', () => 0);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const press = (key: string, y: number, extra: Partial<PointerEventInit> = {}) =>
  fireEvent.pointerDown(handle(key), {
    button: 0,
    isPrimary: true,
    pointerId: 1,
    clientY: y,
    ...extra,
  });
const moveTo = (y: number, pointerId = 1) =>
  act(() => {
    window.dispatchEvent(new PointerEvent('pointermove', { pointerId, clientY: y }));
  });
const release = (pointerId = 1) =>
  act(() => {
    window.dispatchEvent(new PointerEvent('pointerup', { pointerId }));
  });

describe('useReorder', () => {
  it('lifts nothing under the threshold, and a press that doesn’t move reorders nothing', () => {
    const onReorder = vi.fn();
    render(<List onReorder={onReorder} />);
    press('a', 20);
    moveTo(23);
    expect(screen.getByTestId('dragged')).toBeEmptyDOMElement();
    release();
    expect(onReorder).not.toHaveBeenCalled();
  });

  it('lifts past the threshold, follows the pointer, and drops once with the new order', () => {
    const onReorder = vi.fn();
    render(<List onReorder={onReorder} />);
    press('a', 20);
    moveTo(25);
    expect(screen.getByTestId('dragged')).toHaveTextContent('a');
    const row = screen.getAllByRole('listitem')[0]!;
    expect(row).toHaveAttribute('data-dragged', 'true');
    // Past the middle of the third row.
    moveTo(20 + ROW * 2 + 1);
    expect(screen.getByTestId('target')).toHaveTextContent('2');
    // The rows it passed moved up by its height.
    expect(screen.getAllByRole('listitem')[1]!.style.translate).toBe(`0px ${-ROW}px`);
    release();
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(onReorder).toHaveBeenCalledWith(['b', 'c', 'a', 'd'], { key: 'a', from: 0, to: 2 });
    expect(order()).toEqual(['b', 'c', 'a', 'd']);
  });

  // The browser may send the last move and the release together, before React has rendered the
  // move: the row landed where the last rendered move had it (2026-12-24).
  it('drops where the pointer let go, whatever of the drag was rendered by then', () => {
    const onReorder = vi.fn();
    render(<List onReorder={onReorder} />);
    const lastMoveAndRelease = (y: number) =>
      act(() => {
        window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientY: y }));
        window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 }));
      });
    press('a', 20);
    moveTo(20 + ROW + 1);
    expect(screen.getByTestId('target')).toHaveTextContent('1');
    lastMoveAndRelease(20 + ROW * 2 + 1);
    expect(onReorder).toHaveBeenLastCalledWith(['b', 'c', 'a', 'd'], { key: 'a', from: 0, to: 2 });
    // A whole drag between two renders.
    press('b', 20);
    lastMoveAndRelease(20 + ROW + 1);
    expect(onReorder).toHaveBeenLastCalledWith(['c', 'b', 'a', 'd'], { key: 'b', from: 0, to: 1 });
  });

  it('is held inside the list', () => {
    render(<List />);
    press('b', ROW + 20);
    moveTo(ROW + 20 + 1000);
    expect(screen.getByTestId('target')).toHaveTextContent('3');
    expect(screen.getAllByRole('listitem')[1]!.style.translate).toBe(`0px ${ROW * 2}px`);
  });

  it('puts the row back on Escape, a cancelled pointer and the window losing focus', () => {
    const onReorder = vi.fn();
    render(<List onReorder={onReorder} />);
    for (const end of [
      () => fireEvent.keyDown(window, { key: 'Escape' }),
      () => window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1 })),
      () => window.dispatchEvent(new Event('blur')),
    ]) {
      press('a', 20);
      moveTo(20 + ROW * 2);
      act(end);
      expect(screen.getByTestId('dragged')).toBeEmptyDOMElement();
      release();
    }
    expect(onReorder).not.toHaveBeenCalled();
    expect(order()).toEqual(['a', 'b', 'c', 'd']);
  });

  it('ignores a secondary button and a second contact', () => {
    render(<List />);
    press('a', 20, { button: 2 });
    moveTo(100);
    expect(screen.getByTestId('dragged')).toBeEmptyDOMElement();
    press('a', 20, { isPrimary: false, pointerId: 2 });
    moveTo(100, 2);
    expect(screen.getByTestId('dragged')).toBeEmptyDOMElement();
  });

  it('stops at a row that can’t move, and its own handle starts nothing', () => {
    render(<List fixed={['c']} />);
    press('a', 20);
    moveTo(20 + ROW * 3);
    expect(screen.getByTestId('target')).toHaveTextContent('1');
    release();
    press('c', ROW * 2 + 20);
    moveTo(10);
    expect(screen.getByTestId('dragged')).toBeEmptyDOMElement();
  });

  it('moves by action, and says which moves lead somewhere', () => {
    const onReorder = vi.fn();
    render(<List onReorder={onReorder} fixed={['d']} />);
    expect(screen.getByRole('button', { name: 'up a' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'down c' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'bottom a' }));
    expect(onReorder).toHaveBeenLastCalledWith(['b', 'c', 'a', 'd'], { key: 'a', from: 0, to: 2 });
    fireEvent.click(screen.getByRole('button', { name: 'top a' }));
    expect(order()).toEqual(['a', 'b', 'c', 'd']);
    fireEvent.click(screen.getByRole('button', { name: 'down b' }));
    expect(order()).toEqual(['a', 'c', 'b', 'd']);
  });

  it('gives the handle touch-action: none, so a finger on it drags instead of scrolling', () => {
    render(<List />);
    expect(handle('a').style.touchAction).toBe('none');
  });

  it('cancels a drag when the app changes the keys under it', () => {
    const onDragChange = vi.fn();
    const onReorder = vi.fn();
    const { rerender } = render(
      <List keys={['a', 'b', 'c', 'd']} onDragChange={onDragChange} onReorder={onReorder} />,
    );
    press('a', 20);
    moveTo(20 + ROW * 2);
    expect(screen.getByTestId('dragged')).toHaveTextContent('a');
    rerender(<List keys={['a', 'b', 'c']} onDragChange={onDragChange} onReorder={onReorder} />);
    expect(screen.getByTestId('dragged')).toBeEmptyDOMElement();
    expect(onDragChange).toHaveBeenLastCalledWith(expect.objectContaining({ phase: 'cancel' }));
    release();
    expect(onReorder).not.toHaveBeenCalled();
  });

  it('scrolls the window while the pointer is near its edge, up near the top and down near the foot', () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.push(callback);
      return frames.length;
    });
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => undefined);
    const runFrame = () => act(() => frames.shift()?.(0));
    render(<List />);
    press('b', ROW + 20);
    moveTo(window.innerHeight - 4);
    runFrame();
    expect(scrollBy).toHaveBeenLastCalledWith(0, expect.any(Number));
    expect(scrollBy.mock.lastCall![1]).toBeGreaterThan(0);
    moveTo(4);
    runFrame();
    expect(scrollBy.mock.lastCall![1]).toBeLessThan(0);
    const calls = scrollBy.mock.calls.length;
    moveTo(window.innerHeight / 2);
    runFrame();
    expect(scrollBy).toHaveBeenCalledTimes(calls);
  });

  it('slides each row that changed place from where it was (FLIP), and clears the slide when it ends', () => {
    render(<List slide={{ duration: '200ms', easing: 'linear' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'bottom a' }));
    const row = screen.getAllByRole('listitem')[3]!;
    expect(row.dataset.reorderKey).toBe('a');
    expect(row.style.transition).toBe('translate 200ms linear');
    fireEvent.transitionEnd(row, { propertyName: 'translate' });
    expect(row.style.transition).toBe('');
  });

  it("keeps the slide through a child's transition, or another property's", () => {
    render(<List slide={{ duration: '200ms', easing: 'linear' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'bottom a' }));
    const row = screen.getAllByRole('listitem')[3]!;
    const handle = row.querySelector('button')!;
    fireEvent.transitionEnd(handle, { propertyName: 'background-color' });
    fireEvent.transitionEnd(row, { propertyName: 'opacity' });
    expect(row.style.transition).toBe('translate 200ms linear');
  });

  it("keeps a second slide when the first one, cut short by it, is cancelled, and drops the first slide's listener", () => {
    render(<List slide={{ duration: '200ms', easing: 'linear' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'bottom a' }));
    const row = screen.getAllByRole('listitem')[3]!;
    const removed = vi.spyOn(row, 'removeEventListener');
    fireEvent.click(screen.getByRole('button', { name: 'top a' }));
    expect(screen.getAllByRole('listitem')[0]).toBe(row);
    expect(removed).toHaveBeenCalledWith('transitionend', expect.any(Function));
    expect(row.style.transition).toBe('translate 200ms linear');
    // The first slide's cancel arrives after the second has started.
    fireEvent(row, Object.assign(new Event('transitioncancel'), { propertyName: 'translate' }));
    expect(row.style.transition).toBe('translate 200ms linear');
    fireEvent.transitionEnd(row, { propertyName: 'translate' });
    expect(row.style.transition).toBe('');
  });

  it('ends a slide in progress before measuring, when a row still sliding is grabbed', () => {
    render(<List slide={{ duration: '1000ms', easing: 'linear' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'bottom a' }));
    const row = screen.getAllByRole('listitem')[3]!;
    expect(row.style.transition).toBe('translate 1000ms linear');
    // What each row's inline transition was when it was measured for the drag.
    const measuredWith: string[] = [];
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      if (this === row) measuredWith.push(this.style.transition);
      return layout(this);
    });
    press('a', ROW * 3 + 10);
    moveTo(ROW * 3 - 30);
    expect(row).toHaveAttribute('data-dragged', 'true');
    // `none` stops a running transition (an empty value wouldn't): the box is where it lands.
    expect(measuredWith).toContain('none');
    expect(measuredWith).not.toContain('translate 1000ms linear');
    expect(row.style.transition).toBe('');
  });

  it("adds the slide to a row's own transitions, and gives them back when it ends", () => {
    render(
      <List
        slide={{ duration: '200ms', easing: 'linear' }}
        rowStyle={{
          transitionProperty: 'box-shadow',
          transitionDuration: '300ms',
          transitionTimingFunction: 'ease',
          transitionDelay: '0s',
        }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'bottom a' }));
    const row = screen.getAllByRole('listitem')[3]!;
    // Longhand by longhand: the shorthand leaves out what is at its initial value.
    expect(row.style.transitionProperty).toBe('box-shadow, translate');
    expect(row.style.transitionDuration).toBe('0.3s, 200ms');
    expect(row.style.transitionTimingFunction).toBe('ease, linear');
    expect(row.style.transitionDelay).toBe('0s, 0s');
    fireEvent.transitionEnd(row, { propertyName: 'translate' });
    expect(row.style.transition).not.toContain('translate');
  });

  it('leaves no transition behind for a slide of no length, written out or through a variable', () => {
    for (const [slide, rowStyle] of [
      [{ duration: '0s', easing: 'linear' }, undefined],
      [{ duration: 'var(--slide)', easing: 'linear' }, { '--slide': '0ms' } as CSSProperties],
    ] as const) {
      const { unmount } = render(<List slide={slide} {...(rowStyle ? { rowStyle } : {})} />);
      fireEvent.click(screen.getByRole('button', { name: 'bottom a' }));
      const row = screen.getAllByRole('listitem')[3]!;
      expect(row.dataset.reorderKey).toBe('a');
      expect(row.style.transition).toBe('');
      unmount();
    }
  });

  it('removes its window listeners and its frame when it unmounts mid-drag', () => {
    const added = vi.spyOn(window, 'addEventListener');
    const removed = vi.spyOn(window, 'removeEventListener');
    const cancelFrame = vi.fn();
    vi.stubGlobal('cancelAnimationFrame', cancelFrame);
    const { unmount } = render(<List />);
    press('a', 20);
    moveTo(20 + ROW);
    const types = (spy: typeof added) =>
      spy.mock.calls
        .map(([type]) => type)
        .filter((type) =>
          ['pointermove', 'pointerup', 'pointercancel', 'blur', 'keydown', 'contextmenu'].includes(
            type,
          ),
        );
    expect(types(added)).toHaveLength(6);
    unmount();
    expect(types(removed).sort()).toEqual(types(added).sort());
    expect(cancelFrame).toHaveBeenCalled();
  });
});
