import type { ChapterMeta } from '../../content/volume01.ts';
import { Fragment } from 'react';
import { PROVISIONAL_NOTE, type ChapterContent } from '../../content/story.ts';
import { Beat } from './Beat.tsx';
import { ChapterTitle } from './ChapterTitle.tsx';
import { CinematicDocumentaryPlate } from './CinematicDocumentaryPlate.tsx';
import { DocumentaryPlate } from './DocumentaryPlate.tsx';
import { HeritageFeatures } from './HeritageFeatures.tsx';
import { EXHIBIT_SIZES, OPENING_PLATE_SIZES } from './photoSizes.ts';
import { RichText } from './RichText.tsx';

/** What the chapter exhibits are, set against the interpretive scenes (Phase 8A). */
export const DOCUMENTARY_KIND = 'Documentary photograph';
/** The label on Perak's landscape reveal, the one scene shown in a passage of its own. */
export const INTERPRETIVE_LABEL = 'Interpretive landscape';

/**
 * A chapter of the story (`#penang`, `#perak`, `#kuala-lumpur`): title, lede, optional
 * documentary plate after the opening, optional heritage features and beats, with the
 * chapter's documentary exhibit among them (Phase 8A): it follows the beat it names, and
 * the beats' grid takes the exhibit's composition (`chapter-section__beats--<layout>`).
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
  const exhibit = content.exhibit;
  return (
    <section id={chapter.id} aria-labelledby={headingId} tabIndex={-1} className="chapter-section">
      <div className="chapter-section__opening">
        <ChapterTitle chapter={chapter} id={headingId} />
        <p className="chapter-section__lede">
          <RichText text={content.lede} />
        </p>
        {content.provisional ? <p className="provisional">{PROVISIONAL_NOTE}</p> : null}
      </div>

      {plate ? (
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

      <div
        className={
          exhibit
            ? `chapter-section__beats chapter-section__beats--${exhibit.layout}`
            : 'chapter-section__beats'
        }
      >
        {content.beats.map((beat) => (
          <Fragment key={beat.id}>
            {typeof content.passage === 'object' && content.passage.before === beat.id ? (
              // A shorter landscape reveal among the beats (Phase 7D.1B), labelled as the
              // interpretation it is (Phase 8A). It and its label are shown only while the
              // camera travels (layout.css), when the scene has the passage to itself.
              <div id={`${chapter.id}-passage`} className="chapter-passage chapter-passage--reveal">
                <p className="scene-label">{INTERPRETIVE_LABEL}</p>
              </div>
            ) : null}
            {content.reveal?.before === beat.id ? (
              // The cinematic documentary moment (Phase 8C.2.3): the real place, after the
              // interpretive scene and before the beat it introduces. Always shown.
              <CinematicDocumentaryPlate
                photo={content.reveal.photo}
                kind={DOCUMENTARY_KIND}
                composition={content.reveal.composition}
                framing={content.reveal.framing}
              />
            ) : null}
            <Beat beat={beat} />
            {exhibit?.after === beat.id ? (
              <DocumentaryPlate
                photo={exhibit.photo}
                sizes={EXHIBIT_SIZES[exhibit.layout]}
                kind={DOCUMENTARY_KIND}
                details={exhibit.details}
                className={`plate--exhibit plate--${exhibit.layout}`}
              />
            ) : null}
            {content.secondaryExhibit?.after === beat.id ? (
              // A second, quieter exhibit beside the beat it documents (Phase 8C.2.4B).
              <DocumentaryPlate
                photo={content.secondaryExhibit.photo}
                sizes={EXHIBIT_SIZES.secondary}
                kind={DOCUMENTARY_KIND}
                className="plate--exhibit plate--secondary"
              />
            ) : null}
          </Fragment>
        ))}
      </div>
    </section>
  );
}
