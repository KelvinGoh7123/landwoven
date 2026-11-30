import { Fragment, useRef, type CSSProperties, type ReactNode } from 'react';
import {
  ARCHIVE_PARTS,
  archivePartId,
  COLOPHON_ID,
  colophon,
  creditId,
  type ArchivePart,
  type ColophonSource,
  type PhotoCredit,
} from '../../content/colophon.ts';
import type { Photograph } from '../../content/photographs.ts';
import { chapterContent, memoryPhotoOf, memoryPlate } from '../../content/story.ts';
import { volume01 } from '../../content/volume01.ts';
import type { ChapterId } from '../../styles/tokens.ts';
import { focusTarget, hrefFor, navigateInstantly, TOP_ID } from '../../lib/hashNavigation.ts';
import { ExternalLink } from '../ui/ExternalLink.tsx';
import { EPILOGUE_ID } from './Epilogue.tsx';
import { GATEWAY } from './openingLand.ts';
import { ARCHIVE_SIZES, memorySizes, type ArchiveLayout } from './photoSizes.ts';
import { useNearViewport } from './useNearViewport.ts';

/** Each epilogue memory's photograph, by id, with its plate number there (E·1 to E·3). */
const memoryNumbers = new Map(
  volume01.chapters
    .flatMap(({ id }) => {
      const photo = memoryPhotoOf(chapterContent[id]);
      return photo ? [photo.id] : [];
    })
    .map((id, index) => [id, memoryPlate(index)] as const),
);

/**
 * Every plate number a photograph is shown under: its own, and its epilogue memory's
 * when that differs (the Lenggong aerial: 02·1 in Perak, E·2 in the epilogue).
 */
const plateNumbers = (photo: Photograph) => [
  ...new Set([photo.plate, memoryNumbers.get(photo.id) ?? photo.plate]),
];

/** One place a photograph is shown, and the section to go to there. */
export interface PhotoUse {
  label: string;
  target: string;
}

/** The chapter whose plates, exhibits or reveal show a photograph. */
const chapterOf = (photo: Photograph): ChapterId | undefined =>
  volume01.chapters.find(({ id }) => {
    const { plate, exhibit, secondaryExhibit, reveal } = chapterContent[id];
    return [plate, exhibit, secondaryExhibit, reveal].some((use) => use?.photo === photo);
  })?.id;

/**
 * Where a photograph is shown, in story order, read from where the story places it (Phase
 * 8D.1D: no longer written by hand beside the credit, where the opening's three had gone
 * unrecorded): the opening's gateway, its chapter, the epilogue's memories.
 */
export function photoUsage(photo: Photograph): PhotoUse[] {
  const uses: PhotoUse[] = [];
  if (GATEWAY.some((portal) => portal.photo === photo))
    uses.push({ label: 'Opening', target: TOP_ID });
  const chapter = chapterOf(photo);
  if (chapter) {
    const meta = volume01.chapters.find(({ id }) => id === chapter)!;
    uses.push({ label: `${meta.place} chapter`, target: chapter });
  }
  if (memoryNumbers.has(photo.id)) uses.push({ label: 'Epilogue', target: EPILOGUE_ID });
  return uses;
}

/** Which chapter's colour marks an entry: its chapter's, else (the epilogue's own) gold. */
const accentOf = (photo: Photograph) => chapterOf(photo) ?? 'epilogue';

/**
 * The catalogue's arrangement, in story order, as a curated gallery (Phase 8D.1D.2): it
 * opens with Penang's shophouses as a feature beside their record; then three rows of
 * two, each a place's photographs side by side, their captions on one line: Penang's
 * five-foot way (portrait) beside the clan jetty; Perak's valley from the air beside the
 * Gua Kajang shelter; Kampung Baru in 2010 beside the village under the 2023 skyline
 * ("Between Two Worlds", then and now). It closes with the epilogue's own street, its
 * record facing it.
 */
const LAYOUTS: Readonly<Record<string, { layout: ArchiveLayout; reverse?: boolean }>> = {
  'photo-penang-shophouses': { layout: 'feature' },
  'photo-penang-five-foot-way': { layout: 'portrait' },
  'photo-penang-lim-jetty': { layout: 'wide' },
  'photo-perak-lenggong-aerial': { layout: 'wide' },
  'photo-perak-gua-kajang': { layout: 'narrow' },
  'photo-kuala-lumpur-kampung-baru': { layout: 'narrow' },
  'photo-kuala-lumpur-skyline-2023': { layout: 'wide' },
  'photo-penang-street-junction': { layout: 'feature', reverse: true },
};

const layoutOf = (photo: Photograph) => LAYOUTS[photo.id] ?? { layout: 'narrow' as const };

/** An in-page link to a part of the story, at once (a smooth scroll would rush past it all). */
function StoryLink({ target, children }: { target: string; children: string }) {
  return (
    <a
      href={hrefFor(target)}
      onClick={() => {
        navigateInstantly();
        focusTarget(target);
      }}
    >
      {children}
    </a>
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
 * One photograph in the archive, shown whole in its own proportion beside (or above) its
 * complete record. The photograph is decorative here (it is described where the story
 * shows it), reserves its space before it loads and is only created near the viewport.
 */
function Credit({ credit: { photo } }: { credit: PhotoCredit }) {
  const frame = useRef<HTMLDivElement>(null);
  const near = useNearViewport(frame);
  const numbers = plateNumbers(photo);
  const { layout, reverse } = layoutOf(photo);
  // A photograph the epilogue has just shown asks for the file it showed (the browser has it
  // already), so the archive never fetches a second width of it; the rest, as wide as shown.
  const sizes = memoryNumbers.has(photo.id) ? memorySizes(photo) : ARCHIVE_SIZES[layout];
  const uses = photoUsage(photo);
  const image = (
    <img
      src={photo.src}
      srcSet={photo.srcSet}
      sizes={sizes}
      width={photo.width}
      height={photo.height}
      alt=""
      loading="lazy"
      decoding="async"
    />
  );
  return (
    // A focus target for the plate numbers' links (DocumentaryPlate.tsx).
    <li
      id={creditId(photo)}
      tabIndex={-1}
      className={`colophon__credit archive-photo archive-photo--${layout}${reverse ? ' archive-photo--reverse' : ''}`}
      data-accent={accentOf(photo)}
    >
      <div
        ref={frame}
        className="colophon__thumb archive-photo__frame"
        style={
          {
            '--photo-ratio': `${photo.width} / ${photo.height}`,
            '--photo-r': (photo.width / photo.height).toFixed(4),
          } as CSSProperties
        }
      >
        {near ? (
          // With AVIF, the archive offers it first, as the story does; the wide export
          // only (the archive shows each photograph whole, never a narrow crop).
          photo.avifSrcSet ? (
            <picture>
              <source type="image/avif" srcSet={photo.avifSrcSet} sizes={sizes} />
              {image}
            </picture>
          ) : (
            image
          )
        ) : null}
      </div>
      <div className="colophon__credit-body archive-photo__record">
        <p className="colophon__plates">
          {numbers.length > 1 ? 'Plates ' : 'Plate '}
          {numbers.join(' and ')}
        </p>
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
        <p className="colophon__shown">
          <span className="colophon__shown-label">Shown in</span>{' '}
          {uses.map((use, index) => (
            <span key={use.target}>
              {index > 0 ? <Separator /> : null}
              <StoryLink target={use.target}>{use.label}</StoryLink>
            </span>
          ))}
        </p>
      </div>
    </li>
  );
}

/** An act's head: its number, its heading (the named part), its line and its note. */
function ActHead({
  part,
  number,
  heading,
  title,
  note,
}: {
  part: ArchivePart | 'project';
  number?: string;
  heading: string;
  title?: string;
  note?: string;
}) {
  return (
    <div className="archive-act__head">
      {number ? (
        <p className="archive-act__number" aria-hidden="true">
          {number}
        </p>
      ) : null}
      <h4 id={`${COLOPHON_ID}-${part}-title`} className="colophon__label">
        {heading}
      </h4>
      {title ? <p className="archive-act__title">{title}</p> : null}
      {note ? <p className="colophon__note">{note}</p> : null}
    </div>
  );
}

/** A part of the archive: a named region, and a focus target for the archive's index. */
function Act({
  part,
  className = '',
  children,
}: {
  part: ArchivePart;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      id={archivePartId(part)}
      role="region"
      aria-labelledby={`${COLOPHON_ID}-${part}-title`}
      tabIndex={-1}
      className={`colophon__block archive-act archive-act--${part} ${className}`.trim()}
    >
      {children}
    </div>
  );
}

const sourceCount = colophon.sources.groups.reduce((sum, group) => sum + group.sources.length, 0);

/** The index's three entries: number, name and what each holds. */
const INDEX: Readonly<Record<ArchivePart, { heading: string; detail: string }>> = {
  sources: { heading: colophon.sources.heading, detail: `${sourceCount} references` },
  photography: {
    heading: colophon.photography.heading,
    detail: `${colophon.photography.credits.length} photographs`,
  },
  creation: { heading: colophon.creation.heading, detail: 'Artwork and production' },
};

/**
 * "The Living Archive" (Phase 8D.1D; Phase 6's sources and image credits before it): the
 * record behind the journey, after the Eternal Thread's emotional close and before the
 * footer's publication signature. Set as the closing pages of an exhibition catalogue.
 *
 * - Entering the archive: "Colophon · Volume 01", the display title "The Living Archive.",
 *   the explicit heading "Sources and Image Credits", the motto and the note, over a gold
 *   thread with its knot; then the index of its three parts (native in-page links).
 * - 01 Cultural Sources: a research index by destination, each chapter's large number,
 *   place and title in its chapter's colour beside its sources (title as the link, then
 *   author or body, journal and date).
 * - 02 Documentary Photography: the eight photographs, each shown whole in its own
 *   proportion, larger, in a varied catalogue arrangement, beside its complete record
 *   (plate numbers, source, photographer, licence, changes, any ShareAlike notice) and
 *   where the story shows it, with links back there.
 * - 03 Art & Creation: the three strands the volume is woven from, then the original
 *   artwork (and what it is not) and how the site was made.
 * - Project information: what the project is, and is not affiliated with.
 *
 * It is a focus target for the footer's link (tabIndex=-1); so is each part, for the
 * index. External links open a new tab and say so; in-page links do not.
 */
export function Colophon() {
  const { sources, photography, creation, artwork, development, project } = colophon;
  return (
    <section
      id={COLOPHON_ID}
      aria-labelledby={`${COLOPHON_ID}-title`}
      tabIndex={-1}
      className="colophon"
    >
      <div className="colophon__head">
        <p className="archive__kicker">
          {colophon.eyebrow}
          <span aria-hidden="true" className="archive__kicker-sep">
            {' · '}
          </span>
          <span className="sr-only">, </span>
          Volume {volume01.number}
        </p>
        <p className="archive__title">
          {/* The space between the lines stays outside them (an inline block drops its own). */}
          {colophon.title.map((line, index) => (
            <Fragment key={line}>
              {index > 0 ? ' ' : null}
              <span className="archive__title-line">{line}</span>
            </Fragment>
          ))}
        </p>
        <h3 id={`${COLOPHON_ID}-title`} className="colophon__heading">
          {colophon.heading}
        </h3>
        <p className="colophon__motto">{colophon.motto}</p>
        <p className="colophon__intro">{colophon.intro}</p>
        <span className="archive__thread" aria-hidden="true" />
        <nav className="archive__index" aria-label="The archive">
          <ol>
            {ARCHIVE_PARTS.map((part, index) => (
              <li key={part}>
                <a
                  href={hrefFor(archivePartId(part))}
                  onClick={() => focusTarget(archivePartId(part))}
                >
                  {/* Read as "01 Cultural Sources, 15 references" (the spaces are text). */}
                  <span className="archive__index-number">{`0${index + 1}`}</span>{' '}
                  <span className="archive__index-name">{INDEX[part].heading}</span>
                  <span className="sr-only">,</span>{' '}
                  <span className="archive__index-detail">{INDEX[part].detail}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>

      <Act part="sources">
        <ActHead
          part="sources"
          number="01"
          heading={sources.heading}
          title={sources.title}
          note={sources.note}
        />
        <div className="colophon__index">
          {sources.groups.map((group) => {
            const chapter = volume01.chapters.find((c) => c.place === group.place);
            return (
              <div key={group.place} className="colophon__group" data-accent={chapter?.id}>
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
                  <p className="colophon__count">
                    {group.sources.length} {group.sources.length === 1 ? 'source' : 'sources'}
                  </p>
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
      </Act>

      <Act part="photography">
        <ActHead
          part="photography"
          number="02"
          heading={photography.heading}
          title={photography.title}
          note={photography.note}
        />
        <ol className="colophon__credits archive-catalogue">
          {photography.credits.map((credit) => (
            <Credit key={credit.photo.id} credit={credit} />
          ))}
        </ol>
      </Act>

      <Act part="creation">
        <ActHead part="creation" number="03" heading={creation.heading} title={creation.title} />
        <div className="archive-strands">
          <ol className="archive-strands__list">
            {creation.strands.map((strand, index) => (
              <li key={strand.term} className="archive-strands__strand" data-strand={index}>
                <span className="archive-strands__term">{strand.term}</span>
                <span className="archive-strands__detail">{strand.detail}</span>
              </li>
            ))}
          </ol>
          {/* Where the three strands are drawn together, into the diamond (from 44rem). */}
          <svg
            className="archive-strands__weave"
            viewBox="0 0 600 48"
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M100 0C100 30 300 18 300 48" />
            <path d="M300 0V48" />
            <path d="M500 0C500 30 300 18 300 48" />
          </svg>
          <span className="archive-strands__knot" aria-hidden="true" />
        </div>
        <div className="colophon__about">
          {[artwork, development].map((block) => (
            <div key={block.heading} className="colophon__about-block">
              <h5 className="colophon__about-heading">{block.heading}</h5>
              {block.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          ))}
        </div>
      </Act>

      <div
        id={`${COLOPHON_ID}-project`}
        role="region"
        aria-labelledby={`${COLOPHON_ID}-project-title`}
        className="colophon__block colophon__project"
      >
        <ActHead part="project" heading={project.heading} />
        {/* The publication's identity, as on a title page; the footer below signs it. */}
        <p className="colophon__identity">
          <span className="colophon__identity-mark">
            LANDWOVEN.
            <span aria-hidden="true" className="colophon__sep">
              {' · '}
            </span>
            <span className="sr-only">, </span>
            Volume {volume01.number}
          </span>{' '}
          <span className="colophon__identity-title">{volume01.title}</span>
        </p>
        <p className="colophon__places">
          {volume01.chapters.map((chapter, index) => (
            <span key={chapter.id} data-accent={chapter.id}>
              {index > 0 ? <Separator /> : null}
              {chapter.place}
            </span>
          ))}
        </p>
        {project.body.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </section>
  );
}
