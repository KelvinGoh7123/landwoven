import { useRef } from 'react';
import {
  COLOPHON_ID,
  colophon,
  creditId,
  type ColophonSource,
  type PhotoCredit,
} from '../../content/colophon.ts';
import type { Photograph } from '../../content/photographs.ts';
import { chapterContent, memoryPhotoOf, memoryPlate } from '../../content/story.ts';
import { volume01 } from '../../content/volume01.ts';
import { ExternalLink } from '../ui/ExternalLink.tsx';
import { hasSources, PhotoSources } from './PhotoSources.tsx';
import { EXHIBIT_SIZES, memorySizes, OPENING_PLATE_SIZES, THUMB_SIZES } from './photoSizes.ts';
import { useNearViewport } from './useNearViewport.ts';

const chapters = Object.values(chapterContent);
/** Each epilogue memory's photograph, by id, with its plate number there (E·1 to E·3). */
const memoryNumbers = new Map(
  volume01.chapters
    .flatMap(({ id }) => {
      const photo = memoryPhotoOf(chapterContent[id]);
      return photo ? [photo.id] : [];
    })
    .map((id, index) => [id, memoryPlate(index)] as const),
);
/** Chapter plates and exhibits by id, with the sizes they are shown at. */
const plateSizes = new Map<string, string>(
  chapters.flatMap(({ plate, exhibit }) => [
    ...(plate ? [[plate.photo.id, OPENING_PLATE_SIZES] as const] : []),
    ...(exhibit ? [[exhibit.photo.id, EXHIBIT_SIZES[exhibit.layout]] as const] : []),
  ]),
);

/**
 * The thumbnail asks for the same file as the photograph's appearance just before it (its
 * epilogue memory, else its chapter plate), which the browser already has on the way
 * here; the one shown only in a discovery asks for its smallest file.
 */
const thumbSizes = (photo: Photograph) =>
  memoryNumbers.has(photo.id) ? memorySizes(photo) : (plateSizes.get(photo.id) ?? THUMB_SIZES);

/**
 * Every plate number a photograph is shown under: its own, and its epilogue memory's
 * when that differs (the Lenggong aerial: 02·1 in Perak, E·2 in the epilogue).
 */
const plateNumbers = (photo: Photograph) => [
  ...new Set([photo.plate, memoryNumbers.get(photo.id) ?? photo.plate]),
];

/** A credit's small copy of the photograph (decorative). */
function thumbImage(photo: Photograph) {
  return (
    <img
      src={photo.src}
      srcSet={photo.srcSet}
      sizes={thumbSizes(photo)}
      width={photo.width}
      height={photo.height}
      alt=""
      loading="lazy"
      decoding="async"
    />
  );
}

/** A small arrow after an external link's text (decorative: the link says it opens a new tab). */
function OutArrow() {
  return (
    <svg className="colophon__out" viewBox="0 0 10 10" aria-hidden="true" focusable="false">
      <path d="M2.5 7.5 7.5 2.5M3.5 2.5h4v4" />
    </svg>
  );
}

/** Text between parts of a line: a middle dot to the eye, a comma to a screen reader. */
function Separator() {
  return (
    <>
      <span aria-hidden="true" className="colophon__sep">
        {' · '}
      </span>
      <span className="sr-only">, </span>
    </>
  );
}

/** One source: its title as the link, then who wrote or published it, where and when. */
function Source({ source }: { source: ColophonSource }) {
  const parts = [source.by, source.in].filter(Boolean);
  return (
    <li className="colophon__source">
      <p className="colophon__source-title">
        <ExternalLink href={source.href} after={<OutArrow />}>
          {source.title}
        </ExternalLink>
      </p>
      {parts.length > 0 || source.date ? (
        <p className="colophon__meta">
          {parts.map((part, index) => (
            <span key={part}>
              {index > 0 ? <Separator /> : null}
              {part === source.in ? <cite>{part}</cite> : part}
            </span>
          ))}
          {source.date ? (
            <>
              {parts.length > 0 ? <Separator /> : null}
              <span className="colophon__date">{source.date}</span>
            </>
          ) : null}
        </p>
      ) : null}
    </li>
  );
}

/**
 * One photograph's credit, beside a small copy of it. The thumbnail is decorative (the
 * photograph is described where it is shown) and only loads near the viewport.
 */
function Credit({ credit: { photo, shown } }: { credit: PhotoCredit }) {
  const frame = useRef<HTMLDivElement>(null);
  const near = useNearViewport(frame);
  const numbers = plateNumbers(photo);
  return (
    // A focus target for the plate numbers' links (DocumentaryPlate.tsx).
    <li id={creditId(photo)} tabIndex={-1} className="colophon__credit">
      <div
        ref={frame}
        className="colophon__thumb"
        style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
      >
        {near ? (
          // An epilogue memory with AVIF (the Lenggong aerial, Phase 8C.2.6) offers the same
          // sources as its memory, so the thumbnail reuses the file the memory loaded
          // rather than fetching its WebP as well.
          memoryNumbers.has(photo.id) && hasSources(photo) ? (
            <picture>
              <PhotoSources photo={photo} sizes={thumbSizes(photo)} />
              {thumbImage(photo)}
            </picture>
          ) : (
            thumbImage(photo)
          )
        ) : null}
      </div>
      <div className="colophon__credit-body">
        <p className="colophon__plates">
          {numbers.length > 1 ? 'Plates ' : 'Plate '}
          {numbers.join(' and ')}
        </p>
        <p className="colophon__shown">Shown in: {shown}</p>
        <p className="colophon__credit-title">
          <ExternalLink href={photo.sourceUrl} after={<OutArrow />}>
            “{photo.title}”
          </ExternalLink>
        </p>
        <p className="colophon__meta">
          by {photo.credit}, {photo.sourceName}.
        </p>
        <p className="colophon__licence">
          Licence:{' '}
          <ExternalLink href={photo.licence.url} rel="license">
            {photo.licence.name}
          </ExternalLink>
          . {photo.changes}
          {photo.adaptationLicence ? (
            <>
              {' '}
              <span className="colophon__share-alike">
                This adapted image is licensed under{' '}
                <ExternalLink href={photo.adaptationLicence.url} rel="license">
                  {photo.adaptationLicence.name}
                </ExternalLink>
                .
              </span>
            </>
          ) : null}
        </p>
      </div>
    </li>
  );
}

/**
 * Sources and image credits (Phase 6): the publication colophon at the end of the
 * epilogue, set as a quiet research archive.
 *
 * - The introduction: the title, a line and a short note on what follows, over a short
 *   length of thread.
 * - Cultural sources: a chapter index, each chapter's number and title beside its sources.
 *   Each source sets its title (the link) apart from its author or body, journal and date.
 * - Documentary photography: the seven photographs, each credited in full (source,
 *   photographer, licence, changes, any ShareAlike notice, where it is shown) beside a
 *   small copy of it. They are also credited in full where they appear.
 * - The original artwork and how the site was built, side by side, then what the project
 *   is, as a closing statement.
 *
 * It is a focus target for the footer's link (tabIndex=-1). Every link is external and
 * says it opens a new tab.
 */
export function Colophon() {
  const { sources, photography, artwork, development, project } = colophon;
  return (
    <section
      id={COLOPHON_ID}
      aria-labelledby={`${COLOPHON_ID}-title`}
      tabIndex={-1}
      className="colophon"
    >
      <div className="colophon__head">
        <p className="eyebrow">{colophon.eyebrow}</p>
        <h3 id={`${COLOPHON_ID}-title`} className="colophon__heading">
          {colophon.heading}
        </h3>
        <p className="colophon__motto">{colophon.motto}</p>
        <p className="colophon__intro">{colophon.intro}</p>
        <hr className="colophon__rule" />
      </div>

      <div className="colophon__block">
        <h4 className="colophon__label">{sources.heading}</h4>
        <p className="colophon__note">{sources.note}</p>
        <div className="colophon__index">
          {sources.groups.map((group) => {
            const chapter = volume01.chapters.find((c) => c.place === group.place);
            return (
              <div key={group.place} className="colophon__group">
                <div className="colophon__chapter">
                  <h5 className="colophon__place">
                    {chapter ? (
                      <span className="colophon__numeral">
                        <span className="sr-only">Chapter </span>
                        {chapter.number}
                        <span className="sr-only">: </span>
                      </span>
                    ) : null}
                    <span className="colophon__place-name">{group.place}</span>
                  </h5>
                  {chapter ? <p className="colophon__chapter-title">{chapter.title}</p> : null}
                </div>
                <ul className="colophon__sources">
                  {group.sources.map((source) => (
                    <Source key={source.href} source={source} />
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      <div className="colophon__block">
        <h4 className="colophon__label">{photography.heading}</h4>
        <p className="colophon__note">{photography.note}</p>
        <ol className="colophon__credits">
          {photography.credits.map((credit) => (
            <Credit key={credit.photo.id} credit={credit} />
          ))}
        </ol>
      </div>

      <div className="colophon__about">
        {[artwork, development].map((block) => (
          <div key={block.heading} className="colophon__block">
            <h4 className="colophon__label">{block.heading}</h4>
            {block.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        ))}
      </div>

      <div className="colophon__block colophon__project">
        <h4 className="colophon__label">{project.heading}</h4>
        {project.body.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </section>
  );
}
