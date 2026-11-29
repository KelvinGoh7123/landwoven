import type { CSSProperties } from 'react';
import {
  LAND_GROUND,
  LAND_H,
  LAND_HORIZON,
  LAND_TOP,
  LAND_W,
  LAND_X0,
  OPENING_LAND,
  viewBox,
} from './openingLand.ts';
import { PhotoSources } from './PhotoSources.tsx';

/**
 * Each view is about 45% of the strand artwork's width: at most ~290px (the artwork is at
 * most 40rem), and about 45vw on phones, where the artwork spans the screen.
 */
const SIZES = '(width >= 64rem) 300px, 46vw';

/**
 * "The Land Awakens" (Phase 8D.1): the opening's horizon, three documentary photographs
 * standing as feathered views over their names (openingLand.ts), on the sky glows and gold
 * horizon line drawn in SVG beneath them. Decorative here, like the strand artwork: hidden
 * from assistive technology (the names below are the links; each photograph is described
 * on its chapter plate), with nothing focusable, and shown with or without WebGL. The
 * opening's credit line (Hero.tsx) attributes them. Static at rest; the opening sequence
 * raises it once (layout.css). The horizon's height
 * follows the room the screen has (layout.css); the views, set as shares of it, grow with
 * it and their photographs show more of the scene, and both SVG layers stretch with it, so
 * the glows, ground and gold line stay in register.
 */
export function OpeningLand() {
  return (
    <div className="opening-land" aria-hidden="true">
      <svg
        className="opening-land__sky"
        viewBox={`${LAND_X0} ${LAND_TOP} ${LAND_W} ${LAND_H - LAND_TOP}`}
        preserveAspectRatio="none"
        focusable="false"
      >
        <defs>
          {OPENING_LAND.map(({ id }) => (
            <radialGradient key={id} id={`opening-land-glow-${id}`}>
              <stop
                offset="0"
                className={`opening-land__glow-stop opening-land__glow-stop--${id}`}
              />
              <stop
                offset="1"
                className={`opening-land__glow-stop opening-land__glow-stop--${id} opening-land__glow-stop--clear`}
              />
            </radialGradient>
          ))}
        </defs>
        {OPENING_LAND.map(({ id, glow }) => (
          <ellipse
            key={id}
            className={`opening-land__glow opening-land__glow--${id}`}
            cx={glow.cx}
            cy={glow.cy}
            rx={glow.rx}
            ry={glow.ry}
            fill={`url(#opening-land-glow-${id})`}
          />
        ))}
        <path className="opening-land__ground" d={LAND_GROUND} />
      </svg>
      {OPENING_LAND.map((land, index) => (
        <div
          key={land.id}
          className={`opening-land__place opening-land__place--${land.id}`}
          style={{ ...viewBox(land), '--place': index } as CSSProperties}
        >
          <picture>
            <PhotoSources photo={land.photo} sizes={SIZES} />
            <img
              src={land.photo.src}
              srcSet={land.photo.srcSet}
              sizes={SIZES}
              width={land.photo.width}
              height={land.photo.height}
              alt=""
              decoding="async"
              style={{ objectPosition: land.focus }}
            />
          </picture>
        </div>
      ))}
      <svg
        className="opening-land__line"
        viewBox={`${LAND_X0} ${LAND_TOP} ${LAND_W} ${LAND_H - LAND_TOP}`}
        preserveAspectRatio="none"
        focusable="false"
      >
        <path className="opening-land__horizon" d={LAND_HORIZON} pathLength={1} />
      </svg>
    </div>
  );
}
