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
  // A run on another Next.js (`next-versions.yml`) checks what the pages do: the types of this app
  // follow the version it is written with.
  typescript: { ignoreBuildErrors: process.env.NEXT_OTHER_VERSION === 'true' },
  // `next dev` doesn't write its AGENTS.md notes file into this app, nor `next dev` and
  // `next build` their upgrade notes.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;
