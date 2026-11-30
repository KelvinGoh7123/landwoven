/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/** Default public path for GitHub Pages: https://<user>.github.io/landwoven/ */
const DEFAULT_BASE = '/landwoven/';

/**
 * Normalises the base path so it always starts and ends with "/".
 * Override with the VITE_BASE environment variable (e.g. VITE_BASE=/ for a custom domain).
 */
function resolveBase(raw: string | undefined): string {
  const value = raw?.trim();
  if (!value) return DEFAULT_BASE;
  if (value === '/' || value === './') return value;
  return `/${value.replace(/^\/+|\/+$/g, '')}/`;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    base: resolveBase(env.VITE_BASE),
    plugins: [react(), tailwindcss()],
    build: {
      target: 'es2022',
      sourcemap: false,
    },
    // Vitest reuses this config (plugins, base). Tests never enter the production bundle:
    // only modules imported from index.html → src/main.tsx are built.
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      css: false,
      restoreMocks: true,
      // A fixed, conservative concurrency (Phase 9B.2): the default (CPU threads - 1, 31
      // here) forks about 250 MB of jsdom per worker and exhausted memory. `--maxWorkers`
      // on the command line still overrides it.
      maxWorkers: 3,
    },
  };
});
