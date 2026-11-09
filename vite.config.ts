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
  };
});
