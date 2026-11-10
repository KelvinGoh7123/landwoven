import { useMotionPreference } from '../../app/MotionPreference.tsx';

/**
 * Motion toggle (DESIGN_SYSTEM.md §8 "Toggle"): a pill switch, 44px target.
 * `aria-checked` is the *effective* setting, so it is already "on" when the OS asks for
 * reduced motion and the reader has not chosen otherwise.
 */
export function MotionToggle() {
  const { reducedMotion, setReducedMotion } = useMotionPreference();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={reducedMotion}
      className="motion-toggle"
      onClick={() => setReducedMotion(!reducedMotion)}
    >
      <span className="motion-toggle__track" aria-hidden="true">
        <span className="motion-toggle__thumb" />
      </span>
      <span className="motion-toggle__label">Reduce motion</span>
    </button>
  );
}
