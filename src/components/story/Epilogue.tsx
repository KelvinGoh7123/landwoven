import { Fragment, type CSSProperties } from 'react';
import { chapterContent, epilogue } from '../../content/story.ts';
import { volume01 } from '../../content/volume01.ts';
import { focusTarget, hrefFor, TOP_ID } from '../../lib/hashNavigation.ts';
import { DocumentaryPlate } from './DocumentaryPlate.tsx';
import { RichText } from './RichText.tsx';
import { MEMORY_GAP } from './wovenMemory.ts';
import { WovenMemory } from './WovenMemory.tsx';

export const EPILOGUE_ID = 'epilogue';

/**
 * Memory photographs are shown at under a third of the row when side by side (from
 * 72rem), at about two fifths of it beside their text (from 40rem), and at the page width
 * above it on phones (layout.css).
 */
const MEMORY_SIZES = '(min-width: 72rem) 25vw, (min-width: 40rem) 40vw, 100vw';

/** "Three places. One woven story." → one line per sentence (the second set in italic). */
const headingLines = epilogue.heading.split(/(?<=\.)\s+/);

/**
 * The three remembered places, each with a photograph: its epilogue memory if it has one,
 * otherwise its chapter plate's.
 */
const memories = volume01.chapters.flatMap((chapter) => {
  const content = chapterContent[chapter.id];
  const photo = content.memoryPhoto ?? content.plate?.photo;
  return photo ? [{ chapter, photo }] : [];
});

/**
 * The epilogue, "The Woven Memory" (Phase 6): a closing reflection, the three places
 * remembered through a photograph each (with its full credit), the gold thread
 * resolving into one strand for each, those strands gathering into the closing knot,
 * the tagline, and the way back to the beginning. The colophon is still a placeholder
 * (PROJECT_PLAN.md §3.5).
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
          {memories.map(({ chapter, photo }) => (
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
                sizes={MEMORY_SIZES}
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
      <a className="epilogue__return" href={hrefFor(TOP_ID)} onClick={() => focusTarget(TOP_ID)}>
        {epilogue.returnCta}
      </a>

      <dl className="epilogue__colophon">
        {epilogue.colophon.map(({ term, detail }) => (
          <div key={term}>
            <dt className="eyebrow">{term}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
