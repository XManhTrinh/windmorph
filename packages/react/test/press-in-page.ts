import { screen } from '@testing-library/react';
import { vi } from 'vitest';

/**
 * Presses as in a page: in `act`, a transition is rendered before anything else can run. Then lets
 * the 50ms pass after which a reset that an action holds back is answered.
 */
export async function pressInPage(name: string) {
  const react = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
  react.IS_REACT_ACT_ENVIRONMENT = false;
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  try {
    screen.getByRole('button', { name }).click();
    while (!screen.queryByText('Saved')) await new Promise((resolve) => setImmediate(resolve));
    vi.advanceTimersByTime(60);
    await new Promise((resolve) => setImmediate(resolve));
  } finally {
    vi.useRealTimers();
    react.IS_REACT_ACT_ENVIRONMENT = true;
  }
}
