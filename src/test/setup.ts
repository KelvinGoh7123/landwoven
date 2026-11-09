/**
 * Vitest setup: runs before every test file.
 * - Adds jest-dom matchers (toBeInTheDocument, toHaveAccessibleName, …) to Vitest's expect.
 * - Unmounts React trees after each test (needed because Vitest globals are disabled).
 */
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup();
});
