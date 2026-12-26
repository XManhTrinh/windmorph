import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

// Turborepo replays a task whose inputs haven't changed, so a file a task reads and doesn't list
// leaves a stale result: old props tables, or a check that passes without having run.
const root = fileURLToPath(new URL('..', import.meta.url));
const site = join(root, 'apps/site');

/** The inputs Turborepo hashes for each of the site's own tasks, as paths from `apps/site`. */
const { tasks } = JSON.parse(
  execFileSync(
    join(root, 'node_modules/.bin/turbo'),
    ['run', 'generate', 'test', '--filter=site', '--dry=json'],
    { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 },
  ),
);
const inputsOf = (task) =>
  new Set(Object.keys(tasks.find(({ taskId }) => taskId === `site#${task}`).inputs));

/** A script and the site's own modules it imports, and theirs. */
function modulesOf(file, seen = new Set()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const [, path] of readFileSync(file, 'utf8').matchAll(/from '(\.{1,2}\/[^']+)'/g)) {
    const target = resolve(dirname(file), path);
    const found = ['.ts', '.tsx', '/index.ts', '/index.tsx']
      .map((end) => target + end)
      .find((candidate) => existsSync(candidate));
    assert.ok(found, `${relative(root, file)} imports ${path}, which isn't found`);
    modulesOf(found, seen);
  }
  return seen;
}

describe("the site's Turborepo inputs", () => {
  it('hold every module that generates the props tables', () => {
    const inputs = inputsOf('generate');
    const modules = [...modulesOf(join(site, 'scripts/generate-props.ts'))];
    assert.ok(modules.length > 2);
    assert.deepEqual(
      modules.map((file) => relative(site, file)).filter((file) => !inputs.has(file)),
      [],
    );
  });

  it("hold Storybook's stories and specs, which the layout-safety test reads", () => {
    const inputs = [...inputsOf('test')];
    for (const folder of ['../docs/stories/', '../docs/e2e/']) {
      assert.ok(
        inputs.some((file) => file.startsWith(folder)),
        `${folder} is no input of the site's tests`,
      );
    }
  });

  it("hold the site's own files too", () => {
    assert.ok(inputsOf('test').has('content/components/layout-safety-coverage.test.ts'));
  });
});
