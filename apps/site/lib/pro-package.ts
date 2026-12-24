import proPackage from '@windmorph/react-pro/package.json';

/**
 * The Windmorph Pro this site is built from, read from the installed package, so a page never
 * types a version that the next pin makes wrong.
 */
export const PRO_PACKAGE = {
  version: proPackage.version,
  /** The core versions Pro works with (its peer range). */
  coreRange: proPackage.peerDependencies['@windmorph/react'],
  /** The Motion versions Pro works with (its peer range). */
  motionRange: proPackage.peerDependencies.motion,
};

/** The lowest version a `^` or `>=` range takes, as people write it: `^14.12.0` is `14.12`. */
export function minimumVersion(range: string): string {
  return range.replace(/^(?:\^|>=)\s*/, '').replace(/\.0$/, '');
}
