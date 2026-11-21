import { Fragment, type CSSProperties } from 'react';
import type { ChapterMeta } from '../../content/volume01.ts';

/**
 * ChapterTitle (DESIGN_SYSTEM.md §8): numeral (step-7 italic) · place (mono caps) ·
 * title (step-5) · thread rule. The <h2> of its chapter section; it reads
 * "Chapter 01: Penang, The Streets of Memory". The large numeral is decorative because
 * the heading already announces the chapter number.
 *
 * Editorial reveal (Phase 6E, reveals.ts and layout.css): `data-reveal` opts the block in.
 * The numeral's glyphs and each word of the title sit in their own spans so they can rise
 * inside a mask; the words keep ordinary spaces between them, so wrapping, spacing and the
 * heading's accessible name are exactly as before.
 */
export function ChapterTitle({ chapter, id }: { chapter: ChapterMeta; id: string }) {
  return (
    <div className="chapter-title" data-reveal="">
      <p className="chapter-title__numeral" aria-hidden="true">
        <span className="chapter-title__numeral-glyphs">{chapter.number}</span>
      </p>
      <h2 id={id} className="chapter-title__heading">
        <span className="sr-only">Chapter {chapter.number}:</span>{' '}
        <span className="chapter-title__place">{chapter.place}</span>
        <span className="sr-only">,</span>{' '}
        <span className="chapter-title__title">
          {chapter.title.split(' ').map((word, index) => (
            <Fragment key={index}>
              {index > 0 ? ' ' : null}
              <span className="chapter-title__word" style={{ '--word': index } as CSSProperties}>
                <span className="chapter-title__word-inner">{word}</span>
              </span>
            </Fragment>
          ))}
        </span>
      </h2>
      <hr className="thread-rule chapter-title__rule" />
    </div>
  );
}
