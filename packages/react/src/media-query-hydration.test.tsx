import { act, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setMediaQueries } from '../test/setup';
import {
  Button,
  Carousel,
  CircularProgressIndicator,
  DateField,
  FabMenu,
  FabMenuItem,
  LinearProgressIndicator,
  LoadingIndicator,
  Menu,
  MenuItem,
  MenuTrigger,
  NavigationBar,
  NavigationBarItem,
  PullToRefresh,
  SearchBar,
  Select,
  SelectItem,
  Tab,
  Tabs,
  TimeField,
  TimePicker,
  TopAppBar,
} from './index';
import { AnimatedNumber } from './primitives';

const reducedMotion = vi.hoisted(() => ({ value: false }));
vi.mock('motion/react', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useReducedMotion: () => reducedMotion.value,
}));

const QUERIES = [
  '(prefers-reduced-motion: reduce)',
  '(prefers-color-scheme: dark)',
  '(max-width: 599.98px)',
  '(max-height: 567.98px)',
  '(max-height: 451.98px), (max-height: 567.98px) and (max-width: 639.98px)',
];

/** The person's own settings and window, which the server knows nothing of. */
function setPerson(isKnown: boolean) {
  reducedMotion.value = isKnown;
  setMediaQueries(Object.fromEntries(QUERIES.map((query) => [query, isKnown])));
}

let root: Root | undefined;
let container: HTMLElement | undefined;
afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  setPerson(false);
  vi.restoreAllMocks();
});

/** Draws it on a server, then takes it up in the browser of someone with reduced motion. */
function hydrate(element: ReactElement) {
  setPerson(false);
  const box = document.createElement('div');
  box.innerHTML = renderToString(element);
  document.body.append(box);
  container = box;
  setPerson(true);
  // React tells of an attribute that differs in the console, of an element in `onRecoverableError`.
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const onRecoverableError = vi.fn();
  act(() => {
    root = hydrateRoot(box, element, { onRecoverableError });
  });
  expect(error.mock.calls.map((call) => call.join(' '))).toEqual([]);
  expect(onRecoverableError).not.toHaveBeenCalled();
  return box;
}

const icon = <svg />;
const slides = ['One', 'Two', 'Three'].map((name) => <div key={name}>{name}</div>);
const CAROUSELS = ['multi-browse', 'hero', 'uncontained', 'multi-aspect', 'full-screen'] as const;

const COMPONENTS: [name: string, element: ReactElement][] = [
  ['LoadingIndicator', <LoadingIndicator aria-label="Loading" />],
  ['LoadingIndicator with a value', <LoadingIndicator value={0.4} aria-label="Loading" />],
  ['LinearProgressIndicator', <LinearProgressIndicator aria-label="Loading" />],
  [
    'LinearProgressIndicator, wavy',
    <LinearProgressIndicator wavy value={0.4} aria-label="Loading" />,
  ],
  ['CircularProgressIndicator', <CircularProgressIndicator aria-label="Loading" />],
  ['CircularProgressIndicator, wavy', <CircularProgressIndicator wavy aria-label="Loading" />],
  ...CAROUSELS.map((variant): [string, ReactElement] => [
    `Carousel ${variant}`,
    <Carousel aria-label="Photos" variant={variant} className="h-[200px]">
      {slides}
    </Carousel>,
  ]),
  [
    'PullToRefresh',
    <PullToRefresh onRefresh={() => {}} refreshing>
      Messages
    </PullToRefresh>,
  ],
  [
    'FabMenu',
    <FabMenu aria-label="Create" icon={icon} defaultOpen>
      <FabMenuItem icon={icon}>Note</FabMenuItem>
    </FabMenu>,
  ],
  [
    'NavigationBar',
    <NavigationBar aria-label="Main" scrollBehavior="hide-on-scroll">
      <NavigationBarItem icon={icon} current>
        Home
      </NavigationBarItem>
      <NavigationBarItem icon={icon}>Saved</NavigationBarItem>
      <NavigationBarItem icon={icon}>Profile</NavigationBarItem>
    </NavigationBar>,
  ],
  [
    'Tabs',
    <Tabs aria-label="Pages">
      <Tab key="one" title="One">
        First
      </Tab>
      <Tab key="two" title="Two">
        Second
      </Tab>
    </Tabs>,
  ],
  ['TopAppBar', <TopAppBar title="Messages" scrollBehavior="enter-always" />],
  ['SearchBar', <SearchBar aria-label="Search" />],
  [
    'Select',
    <Select label="Fruit" presentation="auto">
      <SelectItem key="apple">Apple</SelectItem>
    </Select>,
  ],
  [
    'Menu',
    <MenuTrigger>
      <Button>More</Button>
      <Menu presentation="auto">
        <MenuItem key="copy">Copy</MenuItem>
      </Menu>
    </MenuTrigger>,
  ],
  ['DateField', <DateField label="Date" />],
  ['TimeField', <TimeField label="Time" presentation="docked" />],
  ['TimePicker', <TimePicker layout="auto" />],
  ['AnimatedNumber', <AnimatedNumber value={12} />],
];

// What a media query answers is the person's, so it can't be in the server's HTML: read while
// hydrating, it draws something else than what is there, which React leaves as it was.
describe('hydrated with reduced motion, in a dark, small window', () => {
  it.each(COMPONENTS)('%s draws what the server drew', (_, element) => {
    hydrate(element);
  });

  it('LoadingIndicator turns without morphing from its first frame on', async () => {
    const box = hydrate(<LoadingIndicator aria-label="Loading" />);
    const path = box.querySelector('path')!;
    const turn = () =>
      Number(/rotate\((\S+)/.exec(path.parentElement!.getAttribute('transform')!)![1]);
    const shape = path.getAttribute('d');
    expect(turn()).toBe(90);
    await waitFor(() => expect(turn()).toBeGreaterThan(95));
    expect(path).toHaveAttribute('d', shape);
  });

  it('Carousel keeps its items the large size once it has taken up the server’s', () => {
    const box = hydrate(
      <Carousel aria-label="Photos" contentPadding={{ start: 24 }}>
        {slides}
      </Carousel>,
    );
    const scroller = box.querySelector<HTMLElement>('[role="region"] > div')!;
    // The layout's own padding, which the masked one leaves to its keylines.
    expect(scroller.style.paddingInlineStart).toBe('24px');
  });
});
