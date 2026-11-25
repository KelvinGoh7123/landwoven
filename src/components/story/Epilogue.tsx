import { Fragment, type CSSProperties } from 'react';
import { chapterContent, epilogue, memoryPhotoOf, memoryPlate } from '../../content/story.ts';
import { volume01 } from '../../content/volume01.ts';
import { focusTarget, hrefFor, navigateInstantly, TOP_ID } from '../../lib/hashNavigation.ts';
import { Colophon } from './Colophon.tsx';
import { DocumentaryPlate } from './DocumentaryPlate.tsx';
import { memorySizes } from './photoSizes.ts';
import { RichText } from './RichText.tsx';
import { MEMORY_GAP } from './wovenMemory.ts';
import { WovenMemory } from './WovenMemory.tsx';

export const EPILOGUE_ID = 'epilogue';

/** "Three places. One woven story." → one line per sentence (the second set in italic). */
const headingLines = epilogue.heading.split(/(?<=\.)\s+/);

/** The three remembered places, each with a photograph (memoryPhotoOf). */
const memories = volume01.chapters.flatMap((chapter) => {
  const photo = memoryPhotoOf(chapterContent[chapter.id]);
  return photo ? [{ chapter, photo }] : [];
});

/**
 * The epilogue, "The Woven Memory" (Phase 6): a closing reflection, the three places
 * remembered through a photograph each (with its full credit), the gold thread
 * resolving into one strand for each, those strands gathering into the closing knot,
 * the tagline, the way back to the beginning, and the colophon: sources and image credits
 * (Colophon.tsx).
 */
export function Epilogue() {
  return (
    <section id={EPILOGUE_ID} aria-labelledby="epilogue-title" tabIndex={-1} className="epilogue">
      <div className="epilogue__intro">
        <p className="eyebrow">Epilogue</p>
        <h2 id="epilogue-title" className="epilogue__heading">
          {headingLines.map((line, index) => (
            <Fragment key={line}>
              {index > 0 ? ' ' : null}
              <span className="epilogue__line">{line}</span>
            </Fragment>
          ))}
        </h2>
        <hr className="epilogue__rule" />
        <p className="epilogue__body">
          <RichText text={epilogue.body} />
        </p>
      </div>

      <div
        className="epilogue__memories"
        // Shared with the motif's geometry, so its strands drop over the columns.
        style={{ '--memory-gap': `${MEMORY_GAP * 100}%` } as CSSProperties}
      >
        <WovenMemory part="arrive" />
        <ol className="memories" aria-label="Three remembered places">
          {memories.map(({ chapter, photo }, index) => (
            <li key={chapter.id} className="memory">
              <h3 className="memory__label">
                <span className="memory__numeral">
                  <span className="sr-only">Chapter </span>
                  {chapter.number}
                </span>
                <span className="sr-only">:</span>{' '}
                <span className="memory__place">{chapter.place}</span>
                <span className="sr-only">,</span>{' '}
                <span className="memory__title">{chapter.title}</span>
              </h3>
              <DocumentaryPlate
                photo={photo}
                id={`memory-${photo.id}`}
                number={memoryPlate(index)}
                caption={photo.memoryCaption ?? photo.caption}
                context={photo.memoryCaption ? null : (photo.context ?? null)}
                numberIn="caption"
                sizes={memorySizes(photo)}
                className="plate--memory"
              />
            </li>
          ))}
        </ol>
        <div className="epilogue__close">
          <WovenMemory part="close" />
        </div>
      </div>

      <p className="epilogue__tagline">{epilogue.tagline}</p>
      {/* Instant: a smooth scroll would rush back through every chapter (Phase 8B.1). */}
      <a
        className="epilogue__return"
        href={hrefFor(TOP_ID)}
        onClick={() => {
          navigateInstantly();
          focusTarget(TOP_ID);
        }}
      >
        {epilogue.returnCta}
      </a>

      <Colophon />
    </section>
  );
}
