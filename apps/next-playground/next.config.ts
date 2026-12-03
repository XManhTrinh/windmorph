import type { NextConfig } from 'next';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH;

const config: NextConfig = {
  // The dev-mode Playwright project runs `next dev` with its own build directory.
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  // The second build the link suite runs: every part of an address that Next adds by itself.
  ...(basePath && {
    basePath,
    trailingSlash: true,
    i18n: { locales: ['en', 'fr'], defaultLocale: 'en' },
  }),
  // `next dev` doesn't write its AGENTS.md notes file into this app.
  agentRules: false,
};

export default config;
