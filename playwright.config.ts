import { defineConfig, devices } from '@playwright/test';

// Runs against the PRODUCTION build served by `vite preview` (so the service worker is real).
// Requires browsers: `npx playwright install chromium webkit` (needs network access to Playwright's CDN).
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4173/', serviceWorkers: 'allow' },
  webServer: { command: 'npm run build && npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173/', reuseExistingServer: !process.env.CI, timeout: 120_000 },
  projects: [
    { name: 'chromium', use: { ...devices['iPhone 13'], browserName: 'chromium' } },
    { name: 'webkit', use: { ...devices['iPhone 13'] } },
  ],
});
