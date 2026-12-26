import { act, fireEvent, render, screen } from '@testing-library/react';
import { Tab, Tabs } from '@windmorph/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DisplaySettingsProvider } from '../app/(docs)/display-settings';
import { ExampleViewer } from './example-viewer';
import { Playground } from './playground/playground';

/**
 * A component page is a swipeable tab panel, and what is live on it isn't: a swipe there is the
 * example's, or nothing. The tabs leave a swipe alone where `touch-action` says that content
 * takes sideways drags itself, so stopping the event isn't enough.
 */
const page = (content: React.ReactNode) =>
  render(
    <Tabs aria-label="Page" swipeable>
      <Tab key="overview" title="Overview">
        <p>Text of the page</p>
        {content}
      </Tab>
      <Tab key="api" title="API">
        Props
      </Tab>
    </Tabs>,
  );

/** A finger that moves 120px towards the start, as to the next tab. */
function swipe(target: Element) {
  const at = (clientX: number) => ({
    pointerId: 7,
    pointerType: 'touch',
    isPrimary: true,
    clientX,
    clientY: 10,
  });
  act(() => {
    fireEvent.pointerDown(target, at(200));
    fireEvent.pointerMove(target, at(140));
    fireEvent.pointerUp(target, at(80));
  });
}
const selected = () => screen.getAllByRole('tab', { selected: true })[0];

describe('a swipe on a component page', () => {
  // Tailwind's classes, which jsdom has no stylesheet for.
  let sheet: HTMLStyleElement;
  beforeEach(() => {
    sheet = document.createElement('style');
    sheet.textContent = '.touch-pan-y { touch-action: pan-y pinch-zoom }';
    document.head.append(sheet);
    // The playground's code measures itself; jsdom lays nothing out.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  });
  afterEach(() => {
    sheet.remove();
    vi.unstubAllGlobals();
  });

  it('changes the tab from its text', () => {
    page(null);
    swipe(screen.getByText('Text of the page'));
    expect(selected()).toHaveTextContent('API');
  });

  it.each([false, true])('stays on it from an example and its code (tabbed: %s)', (tabbed) => {
    page(
      <ExampleViewer code="const a = 1;" html="<pre>const a = 1;</pre>" tabbed={tabbed} defaultOpen>
        <button>Try it</button>
      </ExampleViewer>,
    );
    swipe(screen.getByRole('button', { name: 'Try it' }));
    expect(selected()).toHaveTextContent('Overview');
    if (tabbed) fireEvent.click(screen.getByRole('tab', { name: 'Code' }));
    swipe(screen.getByText('const a = 1;'));
    expect(selected()).toHaveTextContent('Overview');
  });

  it('stays on it from an example wider than its box, which scrolls sideways itself', async () => {
    const width = vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(500);
    page(
      <ExampleViewer title="Wide" code="const a = 1;" html="<pre>const a = 1;</pre>">
        <button>Try it</button>
      </ExampleViewer>,
    );
    // The class would keep the scroller itself from being swiped.
    expect(await screen.findByRole('region', { name: 'Wide' })).not.toHaveClass('touch-pan-y');
    swipe(screen.getByRole('button', { name: 'Try it' }));
    expect(selected()).toHaveTextContent('Overview');
    width.mockRestore();
  });

  it('stays on it from the playground', async () => {
    page(
      <DisplaySettingsProvider>
        <Playground slug="divider" componentName="Divider" componentProps={{ Divider: [] }} />
      </DisplaySettingsProvider>,
    );
    swipe(await screen.findByRole('group', { name: 'Divider props' }));
    expect(selected()).toHaveTextContent('Overview');
  });
});
