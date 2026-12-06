import { defineConfig, devices } from '@playwright/test';

const PORT = 3917;
const DEV_PORT = 3919;
const BASE_PATH_PORT = 3921;

export default defineConfig({
  testDir: './e2e',
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  use: { trace: 'retain-on-failure' },
  projects: [
    {
      // Every suite against the production build (`turbo run test:e2e` builds first).
      name: 'chromium',
      testIgnore: 'base-path.spec.ts',
      use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${PORT}` },
    },
    {
      // Back closes dialogs in Firefox and WebKit too, against the production build: their own
      // history and Navigation API timing (Firefox rejects a step's promise for a write made during it, and takes the step,
      // docs/plans/close-on-back.md decision 22). The browsers' own Back buttons are still
      // checked by hand.
      name: 'firefox',
      testMatch: 'close-on-back.spec.ts',
      use: { ...devices['Desktop Firefox'], baseURL: `http://localhost:${PORT}` },
    },
    {
      name: 'webkit',
      testMatch: 'close-on-back.spec.ts',
      use: { ...devices['Desktop Safari'], baseURL: `http://localhost:${PORT}` },
    },
    {
      // What a Server Component gives, again under `next dev`: development resolves client
      // references lazily and reports hydration mismatches in full.
      name: 'next-dev',
      testMatch: ['server-components.spec.ts', 'long-links.spec.ts', 'close-on-back.spec.ts'],
      // The dev server compiles the page on its first request.
      timeout: 120_000,
      use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${DEV_PORT}` },
    },
    {
      // Addresses in a build with a `basePath`, trailing slashes and locales.
      name: 'base-path',
      testMatch: 'base-path.spec.ts',
      use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${BASE_PATH_PORT}` },
    },
  ],
  webServer: [
    {
      command: `next start -p ${PORT}`,
      port: PORT,
      reuseExistingServer: !process.env.CI,
    },
    {
      // Its own build directory, so it runs beside `next start` and a developer's `next dev`.
      command: `next dev --port ${DEV_PORT}`,
      env: { NEXT_DIST_DIR: '.next-e2e' },
      port: DEV_PORT,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
    {
      command: `next build && next start -p ${BASE_PATH_PORT}`,
      env: { NEXT_DIST_DIR: '.next-base-path', NEXT_PUBLIC_BASE_PATH: '/docs' },
      port: BASE_PATH_PORT,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
    },
  ],
});
