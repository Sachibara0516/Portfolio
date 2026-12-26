import { defineConfig } from '@playwright/test';

// Tests run against the production build. Set BASE_PATH to test the GitHub Pages variant.
const base = (process.env.BASE_PATH ?? '').replace(/\/$/, '');
const port = 4332;

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: { baseURL: `http://localhost:${port}${base}/`, reducedMotion: 'reduce', colorScheme: 'light' },
  webServer: {
    command: `npx astro build && npx astro preview --ignore-lock --port ${port}`,
    url: `http://localhost:${port}${base}/`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
