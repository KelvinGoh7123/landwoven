import type { CSSProperties } from 'react';
import { focusTarget, hrefFor } from '../../lib/hashNavigation.ts';
import { GATEWAY } from './openingLand.ts';
import { PhotoSources } from './PhotoSources.tsx';

/**
 * The image's rendered width, for the browser's choice of file. A window crops its
 * photograph to cover it, so the image is drawn wider than its window: on wide screens
 * about 60% of the screen's height across (the windows are about a third of it tall, and
 * the photographs about 2:1), and on narrow ones about half the screen's width (the narrow
 * crops, or Lenggong's 16:9, cover a slender window). Phase 8D.1B; the 8D.1 views were
 * 300px / 46vw.
 */
const SIZES = '(width >= 64rem) 60vh, 46vw';

/**
 * "The Woven Gateway" (Phase 8D.1B): the opening's three destination portals, a
 * photographic triptych whose windows stand on one gold horizon above their strands of
 * "The First Thread". Each portal, its photograph and its chapter's number, place and
 * title, is one link to its chapter: a plain fragment link (hash, focus and history as
 * everywhere else). The photograph is decorative here (each is described on its chapter
 * plate, and credited beside the call to begin); the link is named by its words.
 *
 * Static at rest. The opening sequence reveals the windows once, and pointing at or
 * focusing a portal lifts its veil, draws its scene a little nearer and lights its strand
 * (layout.css): transitions only, so nothing runs while the visitor is idle.
 */
export function OpeningLand() {
  return (
    <ul className="gateway">
      {GATEWAY.map(({ id, chapter, photo, focus, tall }, index) => (
        <li
          key={id}
          className={`gateway__item gateway__item--${id}${tall ? ' gateway__item--tall' : ''}`}
          style={{ '--place': index } as CSSProperties}
        >
          <a className={`portal portal--${id}`} href={hrefFor(id)} onClick={() => focusTarget(id)}>
            <span className="portal__window" aria-hidden="true">
              <picture>
                <PhotoSources photo={photo} sizes={SIZES} />
                <img
                  src={photo.src}
                  srcSet={photo.srcSet}
                  sizes={SIZES}
                  width={photo.width}
                  height={photo.height}
                  alt=""
                  decoding="async"
                  style={{ objectPosition: focus }}
                />
              </picture>
            </span>
            <span className="portal__label">
              {/* Spaces between the parts, so the link's name reads as its words do. */}
              <span className="portal__number">{chapter.number}</span>{' '}
              <span className="portal__place">{chapter.place}</span>{' '}
              <span className="portal__title">{chapter.title}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
