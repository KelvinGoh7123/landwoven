import { useRef, type CSSProperties } from 'react';
import { creditId } from '../../content/colophon.ts';
import type { Photograph } from '../../content/photographs.ts';
import type { DocumentaryReveal } from '../../content/story.ts';
import { focusTarget, hrefFor } from '../../lib/hashNavigation.ts';
import { PlateCredit } from './DocumentaryPlate.tsx';
import { PhotoSources } from './PhotoSources.tsx';
import { CINEMATIC_SIZES } from './photoSizes.ts';
import { useNearViewport } from './useNearViewport.ts';

/**
 * Cinematic documentary plate (Phase 8C.2.3): the moment a chapter's interpretive 3D scene
 * hands over to a real photograph of the place. A large photograph on an opaque ground, as
 * a major exhibit rather than a picture beside a paragraph, built from the documentary
 * photograph records (photographs.ts) and credited exactly like every other plate.
 *
 * - The ground: an opaque band of the chapter colour across the whole screen (layout.css,
 *   `.cine-plate`), so the photograph is never seen through or over moving 3D geometry.
 * - The strand (optional `lead`): a short gold curve that comes down from the scene at the
 *   side where the 3D thread was (fading out towards it, so it suggests the thread rather
 *   than claiming to continue it) and settles into a fine line along the photograph's
 *   upper edge; the photograph starts opening beneath it while the line is still drawing.
 *   Both follow the reader's scroll (CSS scroll-driven animations), so they reverse with
 *   it. The strand is decorative (aria-hidden).
 * - The photograph: AVIF where supported, else WebP, at the widths the frame needs
 *   (`sizes`), and its own narrow crop on narrow screens when it has one (PhotoSources.tsx,
 *   Phase 8C.2.4B). The frame is art-directed (`framing`: aspect and focal point, wide and
 *   narrow), cropped by CSS from the export it shows, and reserves its space before the image
 *   arrives, so nothing moves. The image is created only near the viewport
 *   (useNearViewport.ts), so nothing is requested earlier.
 * - The label: the plate number (linked to its credit in Sources and Image Credits) and
 *   what the photograph is ("Documentary photograph"); then the caption and the full
 *   credit, always shown and never animated.
 * - Static wherever the camera does not travel or motion is unsupported: with reduced
 *   motion, on the low tier, without WebGL, without scroll-driven animations, without
 *   JavaScript and in print the complete photograph is shown, with the strand drawn.
 */
/** A CSS ratio ('2 / 1') as a number (2), for the frame's height on desktop. */
const ratioValue = (aspect: string) => {
  const [w, h = 1] = aspect.split('/').map(Number);
  return String(w! / h);
};

export function CinematicDocumentaryPlate({
  photo,
  kind,
  composition = 'full',
  framing,
  lead = true,
  sizes = CINEMATIC_SIZES[composition],
  className,
}: {
  photo: Photograph;
  /** What the photograph is, shown after its number. */
  kind: string;
  composition?: DocumentaryReveal['composition'];
  framing?: DocumentaryReveal['framing'];
  /** Whether the gold strand leads into the photograph. */
  lead?: boolean;
  /** The HTML sizes attribute: how wide the image is shown. */
  sizes?: string;
  className?: string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const near = useNearViewport(frame);
  const credit = creditId(photo);
  const ratio = `${photo.width} / ${photo.height}`;
  const style = {
    '--cine-ratio-wide': ratioValue(framing?.wide.aspect ?? ratio),
    '--cine-position-wide': framing?.wide.position ?? '50% 50%',
    '--cine-aspect-narrow': framing?.narrow.aspect ?? ratio,
    '--cine-position-narrow': framing?.narrow.position ?? '50% 50%',
  } as CSSProperties;

  return (
    <figure
      id={photo.id}
      className={[
        'cine-plate',
        `cine-plate--${composition}`,
        // Its own narrow crop (Phase 8C.2.4B): the wide one on short landscape screens.
        photo.narrow ? 'cine-plate--narrow-crop' : null,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      aria-labelledby={`${photo.id}-caption`}
      style={style}
    >
      <p className="plate__head cine-plate__head">
        <a className="plate__number" href={hrefFor(credit)} onClick={() => focusTarget(credit)}>
          Plate {photo.plate}
          <span className="sr-only">, image credit</span>
        </a>
        <span className="plate__kind">
          <span aria-hidden="true">· </span>
          {kind}
        </span>
      </p>
      <div ref={frame} className="cine-plate__frame">
        {lead ? (
          <span className="cine-plate__strand" aria-hidden="true">
            <svg
              className="cine-plate__lead"
              viewBox="0 0 160 48"
              preserveAspectRatio="none"
              focusable="false"
            >
              <path d="M0 47 C 64 47 104 42 159 1" pathLength="1" />
            </svg>
            <span className="cine-plate__line" />
          </span>
        ) : null}
        <div className="cine-plate__image-wrap">
          {near ? (
            <picture>
              <PhotoSources photo={photo} sizes={sizes} />
              <img
                className="cine-plate__image"
                src={photo.src}
                srcSet={photo.srcSet}
                sizes={sizes}
                width={photo.width}
                height={photo.height}
                alt={photo.alt}
                // Created only near the viewport (above), so it may load straight away;
                // lazy loading would wait on a clipped image that has not yet intersected.
                loading="eager"
                decoding="async"
              />
            </picture>
          ) : null}
        </div>
      </div>
      <figcaption className="cine-plate__caption">
        <span id={`${photo.id}-caption`} className="plate__text cine-plate__text">
          {photo.caption}
        </span>
        <PlateCredit photo={photo} />
      </figcaption>
    </figure>
  );
}
