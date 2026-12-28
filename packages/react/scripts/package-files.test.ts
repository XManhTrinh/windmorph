import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/** A file of the package: Vitest runs from its folder. */
const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

const LICENCE = 'LICENSE-APACHE-2.0.txt';

/**
 * The package holds Apache-2.0 code (the bundled colour library, the port of Android's shapes),
 * and that licence asks for a copy of itself with the code (section 4a).
 */
describe('the Apache License the package ships', () => {
  it("is the bundled colour library's own copy, word for word", () => {
    const entry = createRequire(resolve(process.cwd(), 'package.json')).resolve(
      '@material/material-color-utilities',
    );
    expect(read(LICENCE)).toBe(readFileSync(resolve(dirname(entry), 'LICENSE'), 'utf8'));
  });

  it('is in the published files, with the notice that names it', () => {
    const { files } = JSON.parse(read('package.json')) as { files: string[] };
    expect(files).toEqual(expect.arrayContaining([LICENCE, 'NOTICE']));
    expect(read('NOTICE')).toContain(LICENCE);
  });
});
