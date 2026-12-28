import { render, screen } from '@testing-library/react';
import { Suspense, act, createElement, use, type ComponentType } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { loadable } from './loadable';
import { Playground } from './playground/playground';

/** Loaded as `LazyExample` loads an example, whose files Vitest can't import by a variable name. */
const broken = loadable(async (): Promise<ComponentType<object>> => {
  return function Broken() {
    throw new Error('The example broke while rendering');
  };
});
const Example = () => createElement(use(broken));

vi.mock('./playground/playground-panel', () => ({
  PlaygroundPanel: () => {
    throw new Error('The playground broke while rendering');
  },
}));

beforeEach(() => {
  // React logs the error a boundary catches.
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

it.each([
  ['an example', <Example key="example" />],
  [
    'a playground',
    <Playground
      key="playground"
      slug="divider"
      componentName="Divider"
      componentProps={{ Divider: [] }}
    />,
  ],
])('keeps the page when %s throws', async (_, part) => {
  await act(async () => {
    render(
      <>
        <h1>Divider</h1>
        <Suspense>{part}</Suspense>
      </>,
    );
  });
  expect(await screen.findByRole('button', { name: 'Reload the page' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Divider' })).toBeInTheDocument();
  expect(
    await screen.findByText(
      'This part of the page stopped working. Reload the page to get it back.',
    ),
  ).toBeInTheDocument();
});
