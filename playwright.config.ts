import { defineConfig, devices } from '@playwright/test';

/**
 * E2E tests run against the production build served by `vite preview` under the
 * GitHub Pages base path. A dedicated port with --strictPort and no server reuse means
 * a running dev server is never picked up by mistake (and a clash fails loudly).
 */
const PORT = 4180;
const isCI = !!process.env.CI;
/** CI sets this after `npm run check` has already built dist/, so the build isn't repeated. */
const useExistingBuild = process.env.E2E_USE_EXISTING_BUILD === '1';
const preview = `npx vite preview --port ${PORT} --strictPort`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 1 : undefined,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}/landwoven/`,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'off',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    command: useExistingBuild ? preview : `npm run build && ${preview}`,
    url: `http://localhost:${PORT}/landwoven/`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
