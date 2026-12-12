// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// Tests run from the package root.
const CLI = resolve('src/cli.ts');
const TSX = resolve('node_modules/.bin/tsx');

/** Runs the CLI from source; returns its output, or its error text when it exits non-zero. */
function run(...args: string[]): { ok: boolean; out: string } {
  try {
    return {
      ok: true,
      out: execFileSync(TSX, [CLI, ...args], { encoding: 'utf8', stdio: 'pipe' }),
    };
  } catch (error) {
    return { ok: false, out: String((error as { stderr?: string }).stderr) };
  }
}

const theme = ['theme', '--seed', '#6750A4', '--name', 'classic', '--contrast', 'standard'];

describe('CLI --spec', () => {
  it('builds with 2025 by default, and says nothing of it', () => {
    const { ok, out } = run(...theme);
    expect(ok).toBe(true);
    expect(out).toContain('(tonal-spot). */');
    expect(out).toContain('--md-sys-color-surface: #0f0d12;');
  });

  it('builds with 2021 when asked, and names it in the header', () => {
    const { ok, out } = run(...theme, '--spec', '2021');
    expect(ok).toBe(true);
    expect(out).toContain('(tonal-spot, 2021 spec). */');
    expect(out).toContain('--md-sys-color-surface: #141218;');
  });

  it('refuses an unknown spec with the usage text', () => {
    const { ok, out } = run(...theme, '--spec', '2023');
    expect(ok).toBe(false);
    expect(out).toContain('--spec must be one of 2021, 2025.');
    expect(out).toContain('Usage:');
  });
}, 60_000);
