import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Slider } from './Slider';

/** A 200px track at x 0–200 (jsdom lays nothing out). */
function setup(onChangeEnd = vi.fn()) {
  render(
    <Slider aria-label="Volume" defaultValue={80} onChangeEnd={onChangeEnd} data-testid="s" />,
  );
  const track = screen.getByTestId('s').firstElementChild as HTMLElement;
  vi.spyOn(track, 'getBoundingClientRect').mockReturnValue(
    DOMRect.fromRect({ x: 0, y: 0, width: 200, height: 44 }),
  );
  const input = screen.getByRole('slider', { name: 'Volume' });
  return { track, input, onChangeEnd };
}

const touch = (type: string, x: number, y: number) =>
  new PointerEvent(type, {
    pointerId: 7,
    pointerType: 'touch',
    clientX: x,
    clientY: y,
    bubbles: true,
  });

// A slider with stops took a click held with a modifier (Control's opens a Mac's context menu),
// which React Aria leaves alone on the continuous one (2026-12-24).
describe('Slider mouse press on the track', () => {
  it.each([
    ['continuous', {}, '75'],
    ['with stops', { step: 20, ticks: true }, '80'],
  ])('%s: a press with a modifier key changes nothing', (_, props, pressed) => {
    render(<Slider aria-label="Volume" defaultValue={20} data-testid="s" {...props} />);
    const track = screen.getByTestId('s').firstElementChild as HTMLElement;
    vi.spyOn(track, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ x: 0, y: 0, width: 200, height: 44 }),
    );
    const press = (keys: PointerEventInit) => {
      const init = { pointerId: 1, pointerType: 'mouse', clientX: 150, bubbles: true, ...keys };
      fireEvent(track, new PointerEvent('pointerdown', { ...init, buttons: 1 }));
      act(() => window.dispatchEvent(new PointerEvent('pointerup', init)));
    };
    const input = screen.getByRole('slider', { name: 'Volume' });
    for (const key of ['ctrlKey', 'altKey', 'metaKey']) {
      press({ [key]: true });
      expect(input, key).toHaveValue('20');
    }
    press({});
    expect(input).toHaveValue(pressed);
  });
});

describe('Slider touch on the track', () => {
  it('lets the page scroll horizontal sliders vertically and vertical ones sideways', () => {
    const { track } = setup();
    expect(track.style.touchAction).toBe('pan-y');
    expect(screen.getByTestId('s')).toHaveClass('touch-pan-y');
  });

  it('leaves the value alone when a vertical swipe starts on the track', () => {
    const { track, input, onChangeEnd } = setup();
    fireEvent(track, touch('pointerdown', 100, 20));
    expect(input).toHaveValue('80');
    act(() => {
      window.dispatchEvent(touch('pointermove', 101, 0));
      window.dispatchEvent(touch('pointermove', 102, -60));
      // The browser scrolls and cancels the pointer.
      window.dispatchEvent(touch('pointercancel', 102, -60));
    });
    expect(input).toHaveValue('80');
    expect(onChangeEnd).not.toHaveBeenCalled();
  });

  it("isn't a tap after a move across the track, even if nothing cancels the pointer", () => {
    const { track, input } = setup();
    fireEvent(track, touch('pointerdown', 100, 20));
    act(() => {
      window.dispatchEvent(touch('pointermove', 100, 60));
      window.dispatchEvent(touch('pointerup', 100, 60));
    });
    expect(input).toHaveValue('80');
  });

  it('sets the value on release after a tap', () => {
    const { track, input, onChangeEnd } = setup();
    fireEvent(track, touch('pointerdown', 50, 20));
    expect(input).toHaveValue('80');
    act(() => window.dispatchEvent(touch('pointerup', 50, 20)));
    expect(input).toHaveValue('25');
    expect(onChangeEnd).toHaveBeenCalledWith(25);
  });

  // No corner to read here, so a stop at 90% of the track is drawn at 180px of its 200 (2026-12-26).
  it.each([
    ['ltr', 'horizontal', (at: number) => [at * 200, 20]],
    ['rtl', 'horizontal', (at: number) => [200 - at * 200, 20]],
    ['ltr', 'vertical', (at: number) => [20, 200 - at * 200]],
  ] as const)(
    'selects each stop it is tapped on when the step does not divide the range · %s, %s',
    (dir, orientation, point) => {
      render(
        <div dir={dir} style={{ direction: dir }}>
          <Slider
            aria-label="Rating"
            max={10}
            step={3}
            ticks
            orientation={orientation}
            data-testid="s"
          />
        </div>,
      );
      const track = screen.getByTestId('s').firstElementChild as HTMLElement;
      vi.spyOn(track, 'getBoundingClientRect').mockReturnValue(
        DOMRect.fromRect({ x: 0, y: 0, width: 200, height: 200 }),
      );
      const input = screen.getByRole('slider', { name: 'Rating' });
      // The track's end, 10, isn't a value: the last one is 9.
      for (const [at, value] of [
        [0.3, '3'],
        [0.6, '6'],
        [0.9, '9'],
        [0, '0'],
        [1, '9'],
      ] as const) {
        const [x, y] = point(at) as [number, number];
        fireEvent(track, touch('pointerdown', x, y));
        act(() => window.dispatchEvent(touch('pointerup', x, y)));
        expect(input).toHaveValue(value);
      }
    },
  );

  // The gesture kept the state of the render it began in (2026-11-16).
  it('drops a tap still pending when the slider turns off, and reads the range as it is now', () => {
    const onChangeEnd = vi.fn();
    const { rerender } = render(
      <Slider aria-label="Level" defaultValue={80} onChangeEnd={onChangeEnd} data-testid="t" />,
    );
    const track = screen.getByTestId('t').firstElementChild as HTMLElement;
    vi.spyOn(track, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ x: 0, y: 0, width: 200, height: 44 }),
    );
    fireEvent(track, touch('pointerdown', 50, 20));
    rerender(
      <Slider
        aria-label="Level"
        defaultValue={80}
        onChangeEnd={onChangeEnd}
        data-testid="t"
        disabled
      />,
    );
    rerender(
      <Slider aria-label="Level" defaultValue={80} onChangeEnd={onChangeEnd} data-testid="t" />,
    );
    act(() => window.dispatchEvent(touch('pointerup', 50, 20)));
    expect(onChangeEnd).not.toHaveBeenCalled();
    // A range that changes while a finger is down: the tap lands on the new one.
    fireEvent(track, touch('pointerdown', 50, 20));
    rerender(
      <Slider
        aria-label="Level"
        defaultValue={80}
        max={200}
        onChangeEnd={onChangeEnd}
        data-testid="t"
      />,
    );
    act(() => window.dispatchEvent(touch('pointerup', 50, 20)));
    expect(onChangeEnd).toHaveBeenCalledWith(50);
  });

  it('drags the thumb once the touch moves along the track', () => {
    const { track, input, onChangeEnd } = setup();
    fireEvent(track, touch('pointerdown', 100, 20));
    act(() => window.dispatchEvent(touch('pointermove', 104, 20)));
    expect(input).toHaveValue('80');
    act(() => window.dispatchEvent(touch('pointermove', 120, 22)));
    expect(input).toHaveValue('60');
    act(() => window.dispatchEvent(touch('pointermove', 160, 22)));
    expect(input).toHaveValue('80');
    act(() => window.dispatchEvent(touch('pointerup', 160, 22)));
    expect(onChangeEnd).toHaveBeenCalledTimes(1);
  });
});
