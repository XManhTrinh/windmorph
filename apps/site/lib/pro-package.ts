import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The installed Windmorph Pro, the commit `package.json` pins, read at build time. */
const here = dirname(fileURLToPath(import.meta.url));
const installed = JSON.parse(
  readFileSync(resolve(here, '../node_modules/@windmorph/react-pro/package.json'), 'utf8'),
) as { version: string; peerDependencies: Record<string, string> };

/** The range of a package Pro lists as a peer: a build fails here rather than print a blank. */
function peerRange(name: string): string {
  const range = installed.peerDependencies[name];
  if (!range) throw new Error(`Windmorph Pro no longer lists ${name} as a peer dependency`);
  return range;
}

/**
 * The Windmorph Pro this site is built from, so a page never types a version that the next pin
 * makes wrong.
 */
export const PRO_PACKAGE = {
  version: installed.version,
  /** The core versions Pro works with (its peer range). */
  coreRange: peerRange('@windmorph/react'),
  /** The Motion versions Pro works with (its peer range). */
  motionRange: peerRange('motion'),
};

/**
 * The lowest version a `^` or `>=` range takes, as people write it: `^14.12.0` is `14.12`. Of
 * several (`^14.12.0 || ^15.0.0`, lowest first), the first.
 */
export function minimumVersion(range: string): string {
  return range
    .replace(/\s*\|\|.*$/, '')
    .replace(/^(?:\^|>=)\s*/, '')
    .replace(/\.0$/, '');
}
