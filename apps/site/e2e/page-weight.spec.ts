import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import { OUT_DIR, exportedPages, isTabPage } from './pages';

/*
 * What a component page loads before anything is pressed: its scripts, and the chunks its HTML
 * has the browser fetch with them (its playground). Every component page is one route, so one
 * static import too many, in a playground or a page's text, puts its component in all of them:
 * the calendar, the data grid and the video player once came with the tooltip's page.
 */

/** The most a component page may load, gzipped: the heaviest is about 60 KB under it. */
const BUDGET = 720_000;
/** The most of it every component page shares. */
const SHARED_BUDGET = 600_000;

const sizes = new Map<string, number>();

/** A script's gzipped size, by its URL. */
function gzipped(url: string): number {
  const path = decodeURIComponent(url.split('?')[0]!);
  const known = sizes.get(path);
  if (known !== undefined) return known;
  const size = gzipSync(readFileSync(join(OUT_DIR, path))).length;
  sizes.set(path, size);
  return size;
}

const total = (urls: Iterable<string>) => [...urls].reduce((bytes, url) => bytes + gzipped(url), 0);

/** The scripts a page runs, and the ones it only preloads. */
function scriptsOf(page: string) {
  const html = readFileSync(join(OUT_DIR, `${page}.html`), 'utf8');
  const urls = (pattern: RegExp) => new Set([...html.matchAll(pattern)].map(([, url]) => url!));
  const run = urls(/<script[^>]*\ssrc="([^"]+)"/g);
  const preloaded = urls(/<link rel="preload" href="([^"]+\.js[^"]*)" as="script"/g);
  return { run, preloaded: [...preloaded].filter((url) => !run.has(url)) };
}

const PAGES = exportedPages().filter((path) => path.startsWith('/components/') && !isTabPage(path));

test('a component page loads its own playground, not every one', () => {
  expect(PAGES.length).toBeGreaterThan(80);
  const heavy = PAGES.map((page) => {
    const { run, preloaded } = scriptsOf(page);
    return { page, shared: total(run), all: total(run) + total(preloaded) };
  }).filter(({ shared, all }) => shared > SHARED_BUDGET || all > BUDGET);
  expect(heavy).toEqual([]);
});
