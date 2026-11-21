import { useLayoutEffect } from 'react';
import { useMotionPreference } from './MotionPreference.tsx';
import { startReveals } from './reveals.ts';

/**
 * Arms the editorial reveals (reveals.ts) while motion is allowed. It runs as a layout
 * effect, before the chapters are first painted and before the initial hash scroll, so a
 * chapter link's destination can make its entrance on arrival. Reduced motion (from the
 * start, or chosen part-way) disarms at once, completing every entrance.
 */
export function useReveals(): void {
  const { reducedMotion } = useMotionPreference();
  useLayoutEffect(() => (reducedMotion ? undefined : startReveals()), [reducedMotion]);
}
