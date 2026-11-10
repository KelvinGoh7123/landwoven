import type { ChapterMeta } from '../../content/volume01.ts';
import { PROVISIONAL_NOTE, type ChapterContent } from '../../content/story.ts';
import { Beat } from './Beat.tsx';
import { ChapterTitle } from './ChapterTitle.tsx';
import { HeritageFeatures } from './HeritageFeatures.tsx';
import { RichText } from './RichText.tsx';

/**
 * A chapter of the story (`#penang`, `#perak`, `#kuala-lumpur`): title, lede, optional
 * heritage features and beats.
 * Identity comes from volume01.ts and copy from story.ts, so neither is duplicated here.
 * tabIndex={-1} lets navigation move focus here without adding a Tab stop.
 */
export function ChapterSection({
  chapter,
  content,
}: {
  chapter: ChapterMeta;
  content: ChapterContent;
}) {
  const headingId = `${chapter.id}-title`;
  return (
    <section id={chapter.id} aria-labelledby={headingId} tabIndex={-1} className="chapter-section">
      <div className="chapter-section__opening">
        <ChapterTitle chapter={chapter} id={headingId} />
        <p className="chapter-section__lede">
          <RichText text={content.lede} />
        </p>
        {content.provisional ? <p className="provisional">{PROVISIONAL_NOTE}</p> : null}
      </div>

      {content.features ? (
        <HeritageFeatures
          idPrefix={chapter.id}
          intro={content.features.intro}
          features={content.features.items}
        />
      ) : null}

      <div className="chapter-section__beats">
        {content.beats.map((beat) => (
          <Beat key={beat.id} beat={beat} />
        ))}
      </div>
    </section>
  );
}
