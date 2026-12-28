import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  budgetsFor,
  checkBudgets,
  componentEntries,
  gzipSize,
  measure,
  moduleClosure,
  shippedCode,
} from './bundle-size';

/** Scratch space inside the project: nothing here writes to the system's temp folder. */
function scratchDir() {
  const dir = join(process.cwd(), 'node_modules', '.cache', 'windmorph-scripts');
  mkdirSync(dir, { recursive: true });
  return dir;
}

let dist: string;

function write(file: string, code: string) {
  mkdirSync(dirname(join(dist, file)), { recursive: true });
  writeFileSync(join(dist, file), code);
}

beforeAll(() => {
  dist = mkdtempSync(join(scratchDir(), 'bundle-size-'));
  write(
    'index.js',
    [
      'import { cn } from "./utils/cn.js";',
      'import { Button } from "./components/button/Button.js";',
      'import { ButtonContext } from "./components/button/ButtonContext.js";',
      'import { Dialog, DialogTrigger, dialogStyles } from "./components/dialog/Dialog.js";',
      'export { Button, ButtonContext, Dialog, DialogTrigger, cn, dialogStyles };',
    ].join('\n'),
  );
  write('utils/cn.js', 'import { clsx } from "clsx";\nexport const cn = clsx;');
  write(
    'components/button/Button.js',
    'import { cn } from "../../utils/cn.js";\nimport { ButtonContext } from "./ButtonContext.js";\nimport { jsx } from "react/jsx-runtime";\nexport function Button() {}',
  );
  write('components/button/ButtonContext.js', 'export const ButtonContext = {};');
  write(
    'components/menu/Menu.js',
    'import "../../utils/cn.js";\nconst loadSheet = () => import("../sheet/BottomSheet.js");\nexport function Menu() {}',
  );
  write('components/sheet/BottomSheet.js', 'export function BottomSheet() {}');
  write(
    'components/dialog/Dialog.js',
    'import { cn } from "../../utils/cn.js";\nconst loadHelp = () => import("./dialog-help.js");\nexport function Dialog() {}\nexport function DialogTrigger() {}\nexport const dialogStyles = {};',
  );
  write(
    'components/dialog/dialog-help.js',
    'import { cn } from "../../utils/cn.js";\nimport { extra } from "./help-extra.js";\nexport function DialogHelp() {}',
  );
  write('components/dialog/help-extra.js', 'export const extra = "help";');
});

afterAll(() => rmSync(dist, { recursive: true, force: true }));

describe('bundle size', () => {
  it('finds the component modules the main entry imports components from', () => {
    expect([...componentEntries(dist)]).toEqual([
      ['components/button/Button', ['Button']],
      ['components/dialog/Dialog', ['Dialog', 'DialogTrigger']],
    ]);
  });

  it("follows a module's library imports and leaves dependencies out", () => {
    expect(moduleClosure(dist, 'components/button/Button.js')).toEqual([
      'components/button/Button.js',
      'components/button/ButtonContext.js',
      'utils/cn.js',
    ]);
  });

  it('leaves out modules loaded with a dynamic import()', () => {
    expect(moduleClosure(dist, 'components/menu/Menu.js')).toEqual([
      'components/menu/Menu.js',
      'utils/cn.js',
    ]);
  });

  it('measures each component with what it imports', () => {
    const report = measure(dist);
    expect(report['components/button/Button']?.gzip).toBe(
      gzipSize(dist, moduleClosure(dist, 'components/button/Button.js')),
    );
    expect(report['components/button/Button']?.gzip).toBeGreaterThan(
      gzipSize(dist, ['components/button/Button.js']),
    );
  });

  it('measures a module a component loads on demand by what it adds as it loads', () => {
    expect(measure(dist)['components/dialog/dialog-help']).toEqual({
      exports: [],
      loadedBy: 'components/dialog/Dialog',
      gzip: gzipSize(dist, ['components/dialog/dialog-help.js', 'components/dialog/help-extra.js']),
    });
  });

  it('weighs what an app ships: no comments, and none of the code development alone runs', () => {
    const code = 'export function Fab(props) { return props.label; }';
    write('plain.js', code);
    write(
      'documented.js',
      `/** A button that floats. */\n${code.replace('{ return', '{\n// Only a warning.\nif (process.env.NODE_ENV !== "production" && !props.label) console.warn("Fab: give it a label.");\nreturn')}`,
    );
    expect(shippedCode(join(dist, 'documented.js'))).toBe(shippedCode(join(dist, 'plain.js')));
    expect(gzipSize(dist, ['documented.js'])).toBe(gzipSize(dist, ['plain.js']));
  });

  it('passes within the tolerance and fails past it, without a budget or for a removed module', () => {
    const report = {
      'components/button/Button': { exports: ['Button'], gzip: 1010 },
      'components/fab/Fab': { exports: ['Fab'], gzip: 500 },
    };
    expect(
      checkBudgets(report, {
        tolerance: 0.02,
        budgets: { 'components/button/Button': 1000, 'components/fab/Fab': 500 },
      }),
    ).toEqual([]);
    expect(
      checkBudgets(report, {
        tolerance: 0.02,
        budgets: { 'components/button/Button': 900, 'components/menu/Menu': 100 },
      }).map(({ entry }) => entry),
    ).toEqual(['components/button/Button', 'components/fab/Fab', 'components/menu/Menu']);
  });

  it('writes budgets rounded up to the next 50 bytes', () => {
    expect(
      budgetsFor({ 'components/button/Button': { exports: ['Button'], gzip: 1001 } }, 0.02),
    ).toEqual({ tolerance: 0.02, budgets: { 'components/button/Button': 1050 } });
  });
});
