'use client';

import {
  Suspense,
  createElement,
  use,
  useCallback,
  useEffect,
  useRef,
  type ComponentType,
} from 'react';
import { loadable } from './loadable';

type ExampleModule = Record<string, ComponentType | undefined>;

interface ExampleProps {
  /** Hides the example from assistive tech, and lets nothing in it be focused or pressed. */
  decorative?: boolean | undefined;
  /** Called once the example is interactive. */
  onReady: () => void;
}

const examples = new Map<string, Promise<ComponentType<ExampleProps>>>();

/**
 * The example `name` exported by `examples/<file>.tsx`, loaded on demand. The template
 * import gives every example file its own chunk, so a page downloads only the examples it
 * shows. Each request is kept for the session, so a component always gets the same
 * promise, and so the same component, back. A file that doesn't come is `loadable`'s to handle.
 */
function loadExample(file: string, name: string): Promise<ComponentType<ExampleProps>> {
  const key = `${file}#${name}`;
  let example = examples.get(key);
  if (!example) {
    example = loadable(async () => {
      const module = (await import(`../examples/${file}.tsx`)) as ExampleModule;
      const Example = module[name];
      if (!Example) throw new Error(`examples/${file}.tsx has no export named ${name}`);
      return function ReadyExample({ decorative, onReady }: ExampleProps) {
        useEffect(onReady, [onReady]);
        if (!decorative) return <Example />;
        return (
          <div aria-hidden="true" inert className="contents">
            <Example />
          </div>
        );
      };
    });
    examples.set(key, example);
  }
  return example;
}

/** The loaded example. It suspends until its chunk has arrived. */
function LoadedExample({ file, name, ...props }: ExampleProps & { file: string; name: string }) {
  // `loadExample` caches per file and name, so this is the same component on every render.
  return createElement(use(loadExample(file, name)), props);
}

/**
 * Renders a live example from `examples/` without adding it to the page's own bundle. Its
 * own Suspense boundary lets the rest of the page hydrate at once while the example's chunk
 * loads; until then the example keeps its server-rendered HTML. The wrapper takes no layout
 * box (`display: contents`) and gets `data-ready` once the example is interactive, which
 * the browser tests wait for.
 */
export function LazyExample({
  file,
  name,
  decorative,
}: Omit<ExampleProps, 'onReady'> & { file: string; name: string }) {
  const wrapper = useRef<HTMLDivElement>(null);
  const markReady = useCallback(() => wrapper.current?.setAttribute('data-ready', ''), []);
  return (
    <div ref={wrapper} className="contents" data-example={file}>
      {/* The server sends many examples in a hidden part of the page, which a script puts here. */}
      <noscript>
        <p className="text-body-medium text-on-surface-variant">
          This live example needs JavaScript.
        </p>
      </noscript>
      <Suspense>
        <LoadedExample file={file} name={name} decorative={decorative} onReady={markReady} />
      </Suspense>
    </div>
  );
}
