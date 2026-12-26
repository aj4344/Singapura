// `npm run screenshots` rewrites docs/screenshots/. Kept out of the normal browser tests.
import { defineConfig } from '@playwright/test';
import base from './playwright.config';

export default defineConfig({
  ...base,
  testMatch: '**/*.shots.ts',
  workers: 1,
  use: { ...base.use, deviceScaleFactor: 2 },
});
