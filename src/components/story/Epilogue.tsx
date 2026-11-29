import { Fragment, type CSSProperties } from 'react';
import { chapterContent, epilogue, memoryPhotoOf, memoryPlate } from '../../content/story.ts';
import { volume01 } from '../../content/volume01.ts';
import { focusTarget, hrefFor, navigateInstantly, TOP_ID } from '../../lib/hashNavigation.ts';
import { Colophon } from './Colophon.tsx';
import { DocumentaryPlate } from './DocumentaryPlate.tsx';
import { memorySizes } from './photoSizes.ts';
import { RichText } from './RichText.tsx';
import {
  BRAID_ROW,
  cqi,
  MEMORY_GAP,
  MEMORY_H,
  MEMORY_OFFSETS,
  MEMORY_STAGGER,
  MEMORY_W,
  MEMORY_WEIGHTS,
} from './wovenMemory.ts';
import { WovenArrival, WovenBraid, WovenLink } from './WovenMemory.tsx';

export const EPILOGUE_ID = 'epilogue';

/** "Three places. One woven story." → one line per sentence (the second set in italic). */
const headingLines = epilogue.heading.split(/(?<=\.)\s+/);

/** The three remembered places, each with a photograph (memoryPhotoOf). */
const memories = volume01.chapters.flatMap((chapter) => {
  const photo = memoryPhotoOf(chapterContent[chapter.id]);
  return photo ? [{ chapter, photo }] : [];
});

/** The band's proportions, shared with the thread's geometry (wovenMemory.ts). */
const rowStyle = {
  '--memory-gap': `${MEMORY_GAP * 100}%`,
  '--memory-columns': MEMORY_WEIGHTS.map((weight) => `minmax(0, ${weight.toFixed(4)}fr)`).join(' '),
  '--memory-stagger': cqi(MEMORY_STAGGER),
  '--arrive-h': cqi(MEMORY_H / MEMORY_W),
  '--close-h': cqi(BRAID_ROW.height / MEMORY_W),
} as CSSProperties;

/** The tagline, a word at a time (each revealed in turn; read as one sentence). */
const taglineWords = epilogue.tagline.split(' ');

/**
 * The epilogue, "The Eternal Thread" (Phase 8D.1C.2; "The Final Weave", 8D.1C; first "The
 * Woven Memory", Phase 6): three places, three memories, one eternal thread. A closing
 * reflection; the thread returning from the journey and dividing into a strand for each
 * place; the three places remembered through a photograph each (with its full credit);
 * their three strands plaited into one braid that resolves into LANDWOVEN's diamond; and a
 * closing title: the tagline, the signature and the way back to the beginning. Then the
 * colophon: sources and image credits (Colophon.tsx). The reader's scroll choreographs it
 * (layout.css); every part is complete without that.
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
        // Shared with the thread's geometry, so its strands land on the columns.
        style={rowStyle}
      >
        <WovenArrival />
        <ol className="memories" aria-label="Three remembered places">
          {memories.map(({ chapter, photo }, index) => (
            <li
              key={chapter.id}
              className={`memory memory--${chapter.id}`}
              style={{ '--memory-offset': cqi(MEMORY_OFFSETS[index] ?? 0) } as CSSProperties}
            >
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
                // Revealed by the reader's scroll instead (layout.css, "The Final Weave").
                reveal={false}
              />
              {/* Stacked: the thread on to the next memory, a strand for each one passed. */}
              {index < memories.length - 1 ? <WovenLink strands={index + 1} /> : null}
            </li>
          ))}
        </ol>
        <div className="epilogue__close">
          <WovenBraid />
        </div>
      </div>

      {/* The closing title: the tagline, the signature, the way back. */}
      <div className="epilogue__finale">
        <p className="epilogue__tagline">
          {taglineWords.map((word, index) => (
            <Fragment key={index}>
              {index > 0 ? ' ' : null}
              <span className="epilogue__word" style={{ '--word': index } as CSSProperties}>
                {word}
              </span>
            </Fragment>
          ))}
        </p>
        <p className="epilogue__signature">
          <span className="epilogue__wordmark">
            <span>
              Landwoven<span className="text-thread-gold">.</span>
            </span>
          </span>{' '}
          <span className="epilogue__volume">
            Volume {volume01.number} · {volume01.title}
          </span>
        </p>
        <div className="epilogue__way">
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
        </div>
      </div>

      <Colophon />
    </section>
  );
}
