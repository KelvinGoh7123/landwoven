import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config.ts';

/**
 * Focused WebKit regression (`npm run test:e2e:webkit`): only `e2e/*.webkit.ts`, which the
 * default config's test pattern never matches, so `npm run test:e2e` stays Chromium-only.
 * WebKit has no native scroll anchoring, so it is where cross-chapter viewport bugs show.
 * Same production preview, port and build step as the default config.
 */
export default defineConfig({
  ...base,
  testMatch: '**/*.webkit.ts',
  // One browser at a time: a parallel run on the development machine hit GPU-memory
  // exhaustion (Direct3D OUT_OF_MEMORY, WebGL context loss); serial runs pass.
  workers: 1,
  projects: [{ name: 'webkit', use: { ...devices['Desktop Safari'] } }],
});
