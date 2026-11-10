import type { Beat as BeatContent } from '../../content/story.ts';
import { RichText } from './RichText.tsx';

/** Beat (DESIGN_SYSTEM.md §8): mono eyebrow · h3 (step-2) · body at --measure. */
export function Beat({ beat }: { beat: BeatContent }) {
  const headingId = `${beat.id}-heading`;
  return (
    <article className="beat" aria-labelledby={headingId}>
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
