import type { ChapterMeta } from '../../content/volume01.ts';
import { Fragment } from 'react';
import { PROVISIONAL_NOTE, type ChapterContent } from '../../content/story.ts';
import { Beat } from './Beat.tsx';
import { ChapterTitle } from './ChapterTitle.tsx';
import { DocumentaryPlate } from './DocumentaryPlate.tsx';
import { HeritageFeatures } from './HeritageFeatures.tsx';
import { OPENING_PLATE_SIZES } from './photoSizes.ts';
import { RichText } from './RichText.tsx';

/**
 * A chapter of the story (`#penang`, `#perak`, `#kuala-lumpur`): title, lede, optional
 * documentary plate, optional heritage features and beats. The plate follows the opening
 * (`after: 'lede'`) or sits beside the beat it names.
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
  const plate = content.plate;
  return (
    <section id={chapter.id} aria-labelledby={headingId} tabIndex={-1} className="chapter-section">
      <div className="chapter-section__opening">
        <ChapterTitle chapter={chapter} id={headingId} />
        <p className="chapter-section__lede">
          <RichText text={content.lede} />
        </p>
        {content.provisional ? <p className="provisional">{PROVISIONAL_NOTE}</p> : null}
      </div>

      {plate?.after === 'lede' ? (
        <DocumentaryPlate
          photo={plate.photo}
          sizes={OPENING_PLATE_SIZES}
          className="plate--opening"
        />
      ) : null}

      {content.passage === true ? (
        // Text-free scroll for the camera's passage (Phase 7B); empty, so hidden from AT.
        <div id={`${chapter.id}-passage`} className="chapter-passage" aria-hidden="true" />
      ) : null}

      {content.features ? (
        <HeritageFeatures
          idPrefix={chapter.id}
          intro={content.features.intro}
          features={content.features.items}
        />
      ) : null}

      <div className="chapter-section__beats">
        {content.beats.map((beat) => (
          <Fragment key={beat.id}>
            {typeof content.passage === 'object' && content.passage.before === beat.id ? (
              // A shorter landscape reveal among the beats (Phase 7D.1B); empty, so hidden
              // from AT.
              <div
                id={`${chapter.id}-passage`}
                className="chapter-passage chapter-passage--reveal"
                aria-hidden="true"
              />
            ) : null}
            <Beat beat={beat} />
            {plate?.after === beat.id ? (
              <DocumentaryPlate photo={plate.photo} className="plate--beside" />
            ) : null}
          </Fragment>
        ))}
      </div>
    </section>
  );
}
