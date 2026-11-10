import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MotionToggle } from '../components/ui/MotionToggle.tsx';
import { setSystemReducedMotion } from '../test/matchMedia.ts';
import { MOTION_STORAGE_KEY, MotionPreferenceProvider } from './MotionPreference.tsx';

function renderToggle() {
  render(
    <MotionPreferenceProvider>
      <MotionToggle />
    </MotionPreferenceProvider>,
  );
  return screen.getByRole('switch', { name: 'Reduce motion' });
}

const motionAttr = () => document.documentElement.dataset.motion;

describe('motion preference', () => {
  it('defaults to full motion when the OS has no preference', () => {
    const toggle = renderToggle();
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(motionAttr()).toBe('full');
  });

  it('starts reduced when the OS prefers reduced motion', () => {
    setSystemReducedMotion(true);
    const toggle = renderToggle();
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(motionAttr()).toBe('reduced');
  });

  it('follows OS changes while the reader has not chosen', () => {
    const toggle = renderToggle();
    act(() => setSystemReducedMotion(true));
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(motionAttr()).toBe('reduced');
  });

  it('toggles with pointer and keyboard, and saves the choice', async () => {
    const user = userEvent.setup();
    const toggle = renderToggle();

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(motionAttr()).toBe('reduced');
    expect(window.localStorage.getItem(MOTION_STORAGE_KEY)).toBe('reduced');

    toggle.focus();
    await user.keyboard('{Enter}');
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    await user.keyboard(' ');
    expect(toggle).toHaveAttribute('aria-checked', 'true');
  });

  it('lets an explicit choice override the OS preference, including later OS changes', async () => {
    setSystemReducedMotion(true);
    const user = userEvent.setup();
    const toggle = renderToggle();
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(motionAttr()).toBe('full');
    act(() => setSystemReducedMotion(false));
    act(() => setSystemReducedMotion(true));
    expect(toggle).toHaveAttribute('aria-checked', 'false');
  });

  it('restores a saved choice', () => {
    window.localStorage.setItem(MOTION_STORAGE_KEY, 'reduced');
    expect(renderToggle()).toHaveAttribute('aria-checked', 'true');
  });

  it('ignores an unrecognised saved value', () => {
    window.localStorage.setItem(MOTION_STORAGE_KEY, 'sideways');
    setSystemReducedMotion(true);
    expect(renderToggle()).toHaveAttribute('aria-checked', 'true');
  });

  it('keeps working in memory when storage throws', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const user = userEvent.setup();
    const toggle = renderToggle();
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(motionAttr()).toBe('reduced');
  });
});
