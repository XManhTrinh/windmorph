import { defineConfig, devices } from '@playwright/test';

/** Override with `E2E_PORT` to run several checkouts' suites side by side. */
const PORT = Number(process.env.E2E_PORT ?? 6007);

/** The specs that run in Firefox and WebKit too. */
const ENGINE_SPECS = /direction-engines\.spec\.ts$/;

export default defineConfig({
  testDir: './e2e',
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  // Baselines are platform-specific; CI must render them in the same container image.
  snapshotPathTemplate:
    '{testDir}/__screenshots__/{testFilePath}/{arg}-{projectName}-{platform}{ext}',
  expect: {
    toHaveScreenshot: { animations: 'disabled', caret: 'hide', maxDiffPixelRatio: 0.0002 },
  },
  // 127.0.0.1, not `localhost`: sirv binds `localhost` to IPv6 alone on macOS, which Firefox
  // doesn't try.
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], deviceScaleFactor: 1 } },
    // Behaviour that depends on the engine (how it reads a locale's direction), never a
    // screenshot: the baselines are Chromium's.
    { name: 'firefox', testMatch: ENGINE_SPECS, use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', testMatch: ENGINE_SPECS, use: { ...devices['Desktop Safari'] } },
  ],
  // Serves the static Storybook build (`turbo run test:e2e` builds it first). `--dev` reads
  // files per request, so a reused server never serves a previous build's asset list.
  webServer: {
    command: `sirv storybook-static --host 127.0.0.1 --port ${PORT} --quiet --dev`,
    // The address the tests use: a server on `localhost` alone (another checkout's) isn't it.
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
});
