// @ts-check
/**
 * LANDWOVEN ESLint flat config (ESLint 9).
 * Formatting is Prettier's job: eslint-config-prettier is applied last to disable
 * any stylistic rules that would conflict with it.
 */
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  // node_modules/ is ignored by ESLint by default.
  globalIgnores(['dist/', 'coverage/', 'playwright-report/', 'blob-report/', 'test-results/']),

  // All JavaScript and TypeScript.
  {
    files: ['**/*.{js,mjs,cjs,ts,tsx}'],
    extends: [js.configs.recommended],
    linterOptions: { reportUnusedDisableDirectives: 'error' },
  },

  // TypeScript (parser + recommended rules).
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommended],
  },

  // Browser application code: React hooks + JSX accessibility.
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended, jsxA11y.flatConfigs.recommended],
    languageOptions: {
      globals: globals.browser,
    },
  },

  // Node.js: config files and build scripts.
  {
    files: ['*.{js,mjs,cjs,ts}', 'scripts/**/*.{js,mjs,ts}'],
    languageOptions: {
      globals: globals.node,
    },
  },

  // Playwright E2E: Node test code plus browser callbacks run via page.evaluate.
  {
    files: ['e2e/**/*.ts'],
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
    },
  },

  // Must stay last.
  prettier,
]);
