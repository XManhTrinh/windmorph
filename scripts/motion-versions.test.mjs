import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const workflow = read('.github/workflows/motion-versions.yml');
const next = read('.github/workflows/next-versions.yml');

describe('the Motion versions workflow', () => {
  it('tests the oldest Motion the library takes, the start of its peer range', () => {
    const { peerDependencies } = JSON.parse(read('packages/react/package.json'));
    const oldest = /^\^(\d+\.\d+\.\d+)/.exec(peerDependencies.motion)?.[1];
    assert.ok(oldest, `no lowest version in ${peerDependencies.motion}`);
    assert.equal(/MOTION_VERSION: '([^']+)'/.exec(workflow)?.[1], oldest);
  });

  it('runs on the events the Next.js versions do, and only reads the repository', () => {
    const events = (text) => [...text.matchAll(/^ {2}(\w+):$/gm)].map(([, name]) => name);
    const untilJobs = (text) => text.slice(text.indexOf('\non:'), text.indexOf('\npermissions:'));
    assert.deepEqual(events(untilJobs(workflow)), events(untilJobs(next)));
    assert.match(workflow, /\npermissions:\n {2}contents: read\n/);
  });

  it('pins each action to the commit the Next.js versions pin', () => {
    const actions = (text) => [
      ...new Set([...text.matchAll(/uses: (\S+)/g)].map(([, use]) => use)),
    ];
    for (const use of actions(workflow)) assert.ok(actions(next).includes(use), use);
  });
});
