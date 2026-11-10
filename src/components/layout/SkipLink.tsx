import { focusTarget, hrefFor, MAIN_ID } from '../../lib/hashNavigation.ts';

/** "Skip to story": first focusable element; visible only while focused (DESIGN_SYSTEM.md §8). */
export function SkipLink() {
  return (
    <a className="skip-link" href={hrefFor(MAIN_ID)} onClick={() => focusTarget(MAIN_ID)}>
      Skip to story
    </a>
  );
}
