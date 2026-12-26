import { defineConfig } from '@playwright/test';

const url = 'http://localhost:4173';

export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: url, viewport: { width: 288, height: 512 } },
  webServer: {
    command: 'npm run build && npm run preview -- --strictPort',
    url,
    // Serve from the root even inside GitHub Actions, where the build defaults to /<repo>/.
    env: { CHOPE_BASE: './' },
    timeout: 120_000,
  },
});
