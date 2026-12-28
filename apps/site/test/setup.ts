import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';

const hasDom = typeof document !== 'undefined';

// `findBy*` and `waitFor` wait up to 10s, not 1s, as in `@windmorph/test-utils/setup`.
configure({ asyncUtilTimeout: 10_000 });

// Capturing or releasing the pointer of a made-up event does nothing, as in `@windmorph/test-utils/setup`:
// jsdom knows no pointer but its mouse, and throws.
if (hasDom) {
  for (const name of ['setPointerCapture', 'releasePointerCapture'] as const) {
    const original = Element.prototype[name];
    Element.prototype[name] = function (this: Element, pointerId: number) {
      try {
        original.call(this, pointerId);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'NotFoundError')) throw error;
      }
    };
  }
}

afterEach(() => {
  if (!hasDom) return;
  cleanup();
});
