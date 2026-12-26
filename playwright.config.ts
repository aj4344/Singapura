import { defineConfig } from '@playwright/test';

const url = 'http://localhost:4173';

export default defineConfig({
  testDir: 'tests/e2e',
  // Shared CI runners are slow: one browser at a time, and one retry for a timing hiccup.
  ...(process.env.CI ? { workers: 1, retries: 1 } : {}),
  use: { baseURL: url, viewport: { width: 288, height: 512 } },
  webServer: {
    command: 'npm run build && npm run preview -- --strictPort',
    url,
    // Serve from the root even inside GitHub Actions, where the build defaults to /<repo>/.
    env: { CHOPE_BASE: './' },
    timeout: 120_000,
  },
});
