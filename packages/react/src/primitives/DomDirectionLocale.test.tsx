import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { I18nProvider, useLocale } from 'react-aria';
import { describe, expect, it, vi } from 'vitest';
import { Radio, RadioGroup } from '../components/radio/RadioGroup';
import { Tab, Tabs } from '../components/tabs/Tabs';
import { DomDirectionLocale } from './DomDirectionLocale';

function Direction() {
  return <span data-testid="direction">{useLocale().direction}</span>;
}

/** Lays `element` out the other way without React knowing, as a page's own script does. */
async function turn(element: HTMLElement, direction: 'ltr' | 'rtl') {
  await act(async () => {
    // jsdom takes the direction from CSS alone.
    element.style.direction = direction;
    element.dir = direction;
  });
}

function renderIn(children: ReactElement) {
  render(
    <I18nProvider locale="en-US">
      <div data-testid="region">{children}</div>
    </I18nProvider>,
  );
  return screen.getByTestId('region');
}

describe('DomDirectionLocale', () => {
  it('follows a live change of `dir` on what is around it, and on the page', async () => {
    const region = renderIn(
      <DomDirectionLocale>
        {(ref) => (
          <div ref={ref}>
            <Direction />
          </div>
        )}
      </DomDirectionLocale>,
    );
    expect(screen.getByTestId('direction')).toHaveTextContent('ltr');
    await turn(region, 'rtl');
    expect(screen.getByTestId('direction')).toHaveTextContent('rtl');
    await turn(region, 'ltr');
    expect(screen.getByTestId('direction')).toHaveTextContent('ltr');
    region.removeAttribute('style');
    region.removeAttribute('dir');
    await turn(document.documentElement, 'rtl');
    expect(screen.getByTestId('direction')).toHaveTextContent('rtl');
    await turn(document.documentElement, 'ltr');
    document.documentElement.removeAttribute('style');
    document.documentElement.removeAttribute('dir');
  });

  it('follows a change of locale whose direction comes from CSS alone', () => {
    const page = (locale: string, direction: 'ltr' | 'rtl') => (
      <I18nProvider locale={locale}>
        <div style={{ direction }}>
          <DomDirectionLocale>
            {(ref) => (
              <div ref={ref}>
                <Direction />
              </div>
            )}
          </DomDirectionLocale>
        </div>
      </I18nProvider>
    );
    const { rerender } = render(page('en-US', 'ltr'));
    rerender(page('ar-EG', 'rtl'));
    expect(screen.getByTestId('direction')).toHaveTextContent('rtl');
  });

  // A slider's inline ref runs on each step of a drag, a list's on each of its renders.
  it('reads the element as it comes, not on every render', async () => {
    const spy = vi.spyOn(window, 'getComputedStyle');
    const reads = () => {
      const count = spy.mock.calls.filter(
        ([target]) => (target as HTMLElement).dataset.testid === 'laid-out',
      ).length;
      spy.mockClear();
      return count;
    };
    const page = (key: string, locale = 'en-US') => (
      <I18nProvider locale={locale}>
        <DomDirectionLocale>
          {(ref) => (
            <div key={key} ref={(element) => ref(element)} data-testid="laid-out">
              <Direction />
            </div>
          )}
        </DomDirectionLocale>
      </I18nProvider>
    );
    const { rerender } = render(page('a'));
    expect(reads()).toBeGreaterThan(0);
    rerender(page('a'));
    rerender(page('a'));
    expect(reads()).toBe(0);
    await turn(screen.getByTestId('laid-out'), 'rtl');
    expect(reads()).toBe(1);
    expect(screen.getByTestId('direction')).toHaveTextContent('rtl');
    // Another element.
    rerender(page('b'));
    expect(reads()).toBe(1);
    expect(screen.getByTestId('direction')).toHaveTextContent('ltr');
    // Another locale.
    rerender(page('b', 'fr-FR'));
    expect(reads()).toBe(1);
    vi.restoreAllMocks();
  });

  it('watches the page once for them all, until the last one leaves', () => {
    const observe = vi.spyOn(MutationObserver.prototype, 'observe');
    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
    const watching = () =>
      observe.mock.calls.filter(([, options]) => options?.attributeFilter?.includes('dir')).length;
    const item = (key: number) => (
      // An inline ref, called again on every render.
      <DomDirectionLocale key={key}>
        {(ref) => <div ref={(element) => ref(element)} />}
      </DomDirectionLocale>
    );
    const { rerender } = render(<>{[1, 2, 3].map(item)}</>);
    expect(watching()).toBe(1);
    disconnect.mockClear();
    rerender(<>{[1].map(item)}</>);
    rerender(<>{[1].map(item)}</>);
    expect(disconnect).not.toHaveBeenCalled();
    rerender(<></>);
    expect(disconnect).toHaveBeenCalledTimes(1);
    vi.restoreAllMocks();
  });
});

describe('a live change of direction', () => {
  it('turns the arrow keys of a RadioGroup', async () => {
    const region = renderIn(
      <RadioGroup label="Size" orientation="horizontal" defaultValue="b">
        <Radio value="a">A</Radio>
        <Radio value="b">B</Radio>
        <Radio value="c">C</Radio>
      </RadioGroup>,
    );
    await turn(region, 'rtl');
    act(() => screen.getByRole('radio', { name: 'B' }).focus());
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    expect(screen.getByRole('radio', { name: 'C' })).toBeChecked();
  });

  it('turns the arrow keys and the swipe of Tabs', async () => {
    const region = renderIn(
      <Tabs aria-label="Trip" swipeable defaultValue="hotels">
        <Tab key="flights" title="Flights">
          Flight details
        </Tab>
        <Tab key="hotels" title="Hotels">
          Hotel details
        </Tab>
        <Tab key="cars" title="Cars">
          Car details
        </Tab>
      </Tabs>,
    );
    await turn(region, 'rtl');
    act(() => screen.getByRole('tab', { name: 'Hotels' }).focus());
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    expect(screen.getByRole('tab', { name: 'Cars' })).toHaveFocus();
    // The finger moves right: towards the next tab, laid out to the left.
    const panel = screen.getByRole('tabpanel');
    const finger = { pointerId: 1, pointerType: 'touch', isPrimary: true, clientY: 0 };
    fireEvent.pointerDown(panel, { ...finger, clientX: 100 });
    fireEvent.pointerUp(panel, { ...finger, clientX: 200 });
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Car details');
  });
});
