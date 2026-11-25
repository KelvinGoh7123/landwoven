import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { creditId } from '../../content/colophon.ts';
import type { Photograph } from '../../content/photographs.ts';
import type { PhotoDetail } from '../../content/story.ts';
import { focusTarget, hrefFor } from '../../lib/hashNavigation.ts';
import { ExternalLink } from '../ui/ExternalLink.tsx';
import { hasSources, PhotoSources } from './PhotoSources.tsx';
import { PLATE_SIZES } from './photoSizes.ts';
import { useNearViewport } from './useNearViewport.ts';

/**
 * Exhibition plate (Phase 6, refined in Phase 6G): one documentary photograph shown as
 * an exhibit, as a plain figure in the story layer, so it shows with or without WebGL.
 *
 * - The photograph sits in a thin mount (a hairline set just outside the image, layout.css)
 *   on the chapter's own ground, with no card behind it.
 * - Its plate number (e.g. "Plate 01·1") hangs from a short gold thread above it (in the
 *   epilogue, where the woven thread already reaches each photograph, it opens the
 *   caption instead). The number links to the photograph's entry in Sources and Image
 *   Credits and moves focus there, like the footer's link.
 * - The caption is set as a museum label: the photograph's title, any historical context,
 *   then the full credit, unchanged: title (linked to its source), photographer, source,
 *   licence (linked to the deed), what was changed and any ShareAlike notice. External
 *   links open in a new tab, and say so. The figure is named by its title.
 * - The frame's aspect ratio (and the image's width and height) reserve the space before
 *   the image loads, so nothing moves when it arrives. The image element is only created
 *   once the frame comes near the viewport (useNearViewport.ts), or its discovery panel
 *   opens, and then loads lazily with async decoding, so nothing is requested at the hero.
 *   Without IntersectionObserver it is created straight away.
 * - With `reveal`, the plate opts into the editorial reveals (reveals.ts, `data-reveal`):
 *   the first time it comes into view the photograph is unveiled and its thread draws,
 *   once. The caption and credit are never hidden or animated, and nothing is hidden
 *   without JavaScript, with reduced motion, in print or if the reveals fail to start.
 * - Phase 8A: `kind` names what the photograph is beside its number ("Documentary
 *   photograph"), where the chapter sets it against the interpretive 3D scene, and
 *   `details` adds the optional "Look closer" (PhotoDetails, below).
 * - Phase 8C.2.4B: a photograph with AVIF or a narrow crop (Penang's Lim Jetty) is shown
 *   in a <picture> (PhotoSources.tsx), and its frame takes the narrow crop's ratio below
 *   64rem; every other plate keeps its single WebP image.
 */
export function DocumentaryPlate({
  photo,
  id = photo.id,
  number = photo.plate,
  sizes = PLATE_SIZES,
  caption = photo.caption,
  context = photo.context,
  numberIn = 'head',
  reveal = true,
  kind,
  details,
  className,
}: {
  photo: Photograph;
  /** The figure's id: the photo's own, unless the photograph appears more than once. */
  id?: string;
  /** The plate number shown here: the photo's own, unless this appearance has another. */
  number?: string;
  /** The HTML sizes attribute: how wide the image is shown. */
  sizes?: string;
  /** The visible caption: the photo's own, unless this appearance needs another (the epilogue). */
  caption?: string;
  /** Historical context beneath the caption; null leaves it out (the epilogue). */
  context?: string | null;
  /** Where the plate number goes: above the photograph, or opening the caption. */
  numberIn?: 'head' | 'caption';
  /** Whether the photograph makes the once-only entrance (not inside a discovery panel). */
  reveal?: boolean;
  /** What the photograph is, shown after its number (Phase 8A). */
  kind?: string;
  /** Visible details for the optional "Look closer" (Phase 8A). */
  details?: readonly PhotoDetail[] | undefined;
  className?: string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const near = useNearViewport(frame);
  const credit = creditId(photo);
  const [inspecting, setInspecting] = useState(false);
  const image = (
    <img
      className="plate__image"
      src={photo.src}
      srcSet={photo.srcSet}
      sizes={sizes}
      width={photo.width}
      height={photo.height}
      alt={photo.alt}
      loading="lazy"
      decoding="async"
    />
  );

  const plateNumber = (
    <p className="plate__head">
      {numberIn === 'head' ? <span className="plate__thread" aria-hidden="true" /> : null}
      <a className="plate__number" href={hrefFor(credit)} onClick={() => focusTarget(credit)}>
        Plate {number}
        <span className="sr-only">, image credit</span>
      </a>
      {kind ? (
        <span className="plate__kind">
          <span aria-hidden="true">· </span>
          {kind}
        </span>
      ) : null}
    </p>
  );

  return (
    <figure
      id={id}
      className={className ? `plate ${className}` : 'plate'}
      aria-labelledby={`${id}-caption`}
      data-reveal={reveal ? '' : undefined}
    >
      {numberIn === 'head' ? plateNumber : null}
      <div
        ref={frame}
        className={photo.narrow ? 'plate__frame plate__frame--narrow-crop' : 'plate__frame'}
        style={
          {
            aspectRatio: `${photo.width} / ${photo.height}`,
            // Its narrow crop's ratio, which layout.css applies below 64rem (Phase 8C.2.4B).
            ...(photo.narrow
              ? { '--plate-aspect-narrow': `${photo.narrow.width} / ${photo.narrow.height}` }
              : {}),
          } as CSSProperties
        }
      >
        {near ? (
          hasSources(photo) ? (
            // AVIF and a narrow crop where the photograph has them (PhotoSources.tsx).
            <picture>
              <PhotoSources photo={photo} sizes={sizes} />
              {image}
            </picture>
          ) : (
            image
          )
        ) : null}
        {details && inspecting ? (
          // The markers repeat the numbers of the list below, which carries their meaning.
          <ol className="plate__markers" aria-hidden="true">
            {details.map((detail, index) => (
              <li
                key={detail.text}
                className="plate__marker"
                style={{ insetInlineStart: `${detail.x}%`, insetBlockStart: `${detail.y}%` }}
              >
                {index + 1}
              </li>
            ))}
          </ol>
        ) : null}
      </div>
      {details ? (
        <PhotoDetails
          id={`${id}-details`}
          details={details}
          open={inspecting}
          onToggle={setInspecting}
        />
      ) : null}
      <figcaption className="plate__caption">
        {numberIn === 'caption' ? plateNumber : null}
        <span id={`${id}-caption`} className="plate__text">
          {caption}
        </span>
        {context ? <span className="plate__context">{context}</span> : null}
        <PlateCredit photo={photo} />
      </figcaption>
    </figure>
  );
}

/**
 * A photograph's full credit, as every plate shows it: title (linked to its source),
 * photographer, source, licence (linked to the deed), what was changed and any ShareAlike
 * notice. Shared with the cinematic plates (CinematicDocumentaryPlate.tsx).
 */
export function PlateCredit({ photo }: { photo: Photograph }) {
  return (
    <span className="plate__credit">
      Photo: <ExternalLink href={photo.sourceUrl}>“{photo.title}”</ExternalLink> by {photo.credit},{' '}
      {photo.sourceName},{' '}
      <ExternalLink href={photo.licence.url} rel="license">
        {photo.licence.name}
      </ExternalLink>
      . {photo.changes}
      {photo.adaptationLicence ? (
        <>
          {' '}
          This adapted image is licensed under{' '}
          <ExternalLink href={photo.adaptationLicence.url} rel="license">
            {photo.adaptationLicence.name}
          </ExternalLink>
          .
        </>
      ) : null}
    </span>
  );
}

/**
 * "Look closer" (Phase 8A, Penang's five-foot way): one optional disclosure under the
 * photograph, in the discoveries' own pattern (a button with aria-expanded and
 * aria-controls, the gold plus that turns to a minus). Opening it numbers a few visible
 * details on the photograph (decorative markers, aria-hidden) and lists the same details,
 * numbered, as text beneath the button, which is what a screen reader reads. Nothing in it
 * is needed to follow the story: the photograph, caption and credit are always shown.
 *
 * Focus stays on the button; Escape, while focus is inside, closes it and returns focus
 * there. The list opens below the button, so nothing above it moves and the page keeps
 * the reader's place. No animation, so reduced motion needs no exception.
 */
function PhotoDetails({
  id,
  details,
  open,
  onToggle,
}: {
  id: string;
  details: readonly PhotoDetail[];
  open: boolean;
  onToggle: (open: boolean) => void;
}) {
  const block = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const listId = `${id}-list`;
  const labelId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || !block.current?.contains(document.activeElement)) return;
      event.preventDefault();
      onToggle(false);
      button.current?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onToggle]);

  return (
    <div ref={block} id={id} className="plate__details">
      <button
        ref={button}
        type="button"
        className="plate__inspect"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => onToggle(!open)}
      >
        <span id={labelId}>Look closer</span>
        <span className="features__indicator" aria-hidden="true" />
      </button>
      <ol id={listId} className="plate__legend" aria-labelledby={labelId} hidden={!open}>
        {details.map((detail) => (
          <li key={detail.text}>{detail.text}</li>
        ))}
      </ol>
    </div>
  );
}
