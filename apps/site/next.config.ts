import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'export',
  // The dev-mode Playwright project runs `next dev` with its own build directory, so it can
  // run while a developer's own `next dev` (which holds the `.next` dev lock) is open.
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  experimental: {
    // No upgrade notes in an AGENTS.md file, written by `next dev` and `next build` otherwise.
    agentUpgrade: false,
    // Rewrites imports from the libraries' entry files to the modules that define them, so a
    // server component that imports one export (a token set, say) doesn't put every client
    // component the entry re-exports into the page's bundle.
    optimizePackageImports: [
      '@windmorph/react',
      '@windmorph/react-pro',
      '@windmorph/react-pro/rich-text',
      '@windmorph/react-pro/data-grid',
      '@windmorph/react-pro/calendar',
      '@windmorph/react-pro/charts',
      '@windmorph/react-pro/emoji-picker',
    ],
  },
  // No next/image is used in this phase; a later phase that adds one must set
  // images.unoptimized = true, which output: 'export' requires.
  // `next dev` doesn't write its AGENTS.md notes file into this app.
  agentRules: false,
};

export default nextConfig;
