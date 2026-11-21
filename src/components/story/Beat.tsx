import type { Beat as BeatContent } from '../../content/story.ts';
import { RichText } from './RichText.tsx';

/**
 * Beat (DESIGN_SYSTEM.md §8): mono eyebrow · h3 (step-2) · body at --measure. The eyebrow
 * and heading make a once-only editorial entrance (Phase 6E, `data-reveal`); the body
 * is never animated.
 */
export function Beat({ beat }: { beat: BeatContent }) {
  const headingId = `${beat.id}-heading`;
  return (
    <article className="beat" aria-labelledby={headingId} data-reveal="">
      <p className="eyebrow beat__eyebrow">{beat.eyebrow}</p>
      <h3 id={headingId} className="beat__heading">
        {beat.heading}
      </h3>
      <p className="beat__body">
        <RichText text={beat.body} />
      </p>
    </article>
  );
}
