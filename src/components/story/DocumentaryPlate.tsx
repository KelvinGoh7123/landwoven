import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Photograph } from '../../content/photographs.ts';

/**
 * How far ahead of the viewport an image starts loading: three quarters of a screen.
 * Native lazy loading alone starts much further out (about 1250px in Chromium), which
 * would fetch the first plate while the visitor is still at the hero.
 */
const LOAD_AHEAD = '75% 0px';

/** Width the plate is shown at: the editorial column on wide screens, the page width less its gutters on small ones. */
const PLATE_SIZES = '(min-width: 40rem) 34rem, calc(100vw - 2rem)';

/**
 * Documentary plate (Phase 6): one photograph with its caption and full attribution, as a
 * plain figure in the story layer, so it shows with or without WebGL.
 *
 * - The frame's aspect ratio (and the image's width and height) reserve the space before
 *   the image loads, so nothing moves when it arrives.
 * - The image element is only created once the frame comes within LOAD_AHEAD of the
 *   viewport (or its discovery panel opens), and then loads lazily with async decoding,
 *   so nothing is requested while the visitor is at the hero. Without
 *   IntersectionObserver it is created straight away.
 * - The credit names title (linked to its source), photographer, source and licence
 *   (linked to the deed), and what was changed. External links open in a new tab, and say so.
 */
export function DocumentaryPlate({
  photo,
  id = photo.id,
  sizes = PLATE_SIZES,
  className,
}: {
  photo: Photograph;
  /** The figure's id: the photo's own, unless the photograph appears more than once. */
  id?: string;
  /** The HTML sizes attribute: how wide the image is shown. */
  sizes?: string;
  className?: string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    const element = frame.current;
    if (near || !element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          setNear(true);
        }
      },
      { rootMargin: LOAD_AHEAD },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [near]);

  return (
    <figure
      id={id}
      className={className ? `plate ${className}` : 'plate'}
      aria-labelledby={`${id}-caption`}
    >
      <div
        ref={frame}
        className="plate__frame"
        style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
      >
        {near ? (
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
        ) : null}
      </div>
      <figcaption className="plate__caption">
        <span id={`${id}-caption`} className="plate__text">
          {photo.caption}
        </span>
        <span className="plate__credit">
          Photo: <ExternalLink href={photo.sourceUrl}>“{photo.title}”</ExternalLink> by{' '}
          {photo.credit}, {photo.sourceName},{' '}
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
      </figcaption>
    </figure>
  );
}

function ExternalLink({
  href,
  rel,
  children,
}: {
  href: string;
  rel?: string;
  children: ReactNode;
}) {
  return (
    <a href={href} target="_blank" rel={rel ? `${rel} noopener noreferrer` : 'noopener noreferrer'}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
