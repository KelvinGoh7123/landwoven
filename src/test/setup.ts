/**
 * Vitest setup: runs before every test file.
 * - Adds jest-dom matchers (toBeInTheDocument, toHaveAccessibleName, …) to Vitest's expect.
 * - Unmounts React trees after each test (needed because Vitest globals are disabled).
 * - Reports no WebGL, so the Stage renders its static fallback (three.js never loads).
 * - Gives every test a clean browser state: no-preference matchMedia, empty storage,
 *   no URL hash and no motion attribute.
 */
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import { installMatchMedia } from './matchMedia.ts';

// jsdom has no WebGL (and logs "not implemented" for getContext); report "unavailable".
HTMLCanvasElement.prototype.getContext = (() =>
  null) as typeof HTMLCanvasElement.prototype.getContext;

beforeEach(() => {
  installMatchMedia();
  window.localStorage.clear();
  window.history.replaceState(null, '', window.location.pathname);
});

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.motion;
});
