import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { minimumVersion, PRO_PACKAGE } from './pro-package';

const installed = JSON.parse(
  readFileSync(createRequire(import.meta.url).resolve('@windmorph/react-pro/package.json'), 'utf8'),
) as { version: string; peerDependencies: Record<string, string> };

describe('PRO_PACKAGE', () => {
  it('is the Pro this site is built from', () => {
    expect(PRO_PACKAGE.version).toBe(installed.version);
    expect(PRO_PACKAGE.coreRange).toBe(installed.peerDependencies['@windmorph/react']);
    expect(PRO_PACKAGE.motionRange).toBe(installed.peerDependencies.motion);
  });
});

describe('minimumVersion', () => {
  it('is the lowest version a caret range takes, as people write it', () => {
    expect(minimumVersion('^0.2.28')).toBe('0.2.28');
    expect(minimumVersion('^14.12.0')).toBe('14.12');
    expect(minimumVersion('>=15.3.0')).toBe('15.3');
    expect(minimumVersion('^14.12.0 || ^15.0.0')).toBe('14.12');
  });
});
