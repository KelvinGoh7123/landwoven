import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react';
import { hero } from '../../content/story.ts';
import { volume01 } from '../../content/volume01.ts';
import { focusTarget, hrefFor, TOP_ID } from '../../lib/hashNavigation.ts';
import { FirstThread } from './FirstThread.tsx';
import { OpeningLand } from './OpeningLand.tsx';
import { OPENING_LAND } from './openingLand.ts';
import {
  OPENING_FINAL_ANIMATION,
  OPENING_FINAL_CLASS,
  shouldPlayOpening,
} from './openingSequence.ts';
import { RichText } from './RichText.tsx';

const firstChapter = volume01.chapters[0];

/**
 * The opening, "The First Thread" (Phase 6): the wordmark, tagline and volume, then the
 * three destinations whose strands twist into one gold thread, and the call to explore.
 * "The Land Awakens" (Phase 8D.1): three documentary photographs stand as feathered views
 * over their names (OpeningLand.tsx), credited beneath the call to explore and in full on
 * their chapter plates; each name is a link to its chapter, and pointing at or focusing
 * one brings its view forward and thickens its strand (layout.css).
 * The opening fills the first screen; the introduction follows beneath it. The 3D Stage
 * sits behind; the artwork is ordinary SVG, so the opening is complete without WebGL.
 *
 * On arrival it can play a short, one-time opening sequence (openingSequence.ts; the
 * choreography is CSS, layout.css): `data-opening="play"` starts it, and it is removed
 * when its last animation (the glint along the woven thread) ends, so the sequence never
 * replays.
 */
export function Hero() {
  const [playing, setPlaying] = useState(shouldPlayOpening);
  const section = useRef<HTMLElement>(null);

  // Ends with the glint, or at once if motion is reduced part-way (cancelled).
  useEffect(() => {
    const element = section.current;
    if (!playing || !element) return;
    const settle = (event: AnimationEvent) => {
      const last =
        event.animationName === OPENING_FINAL_ANIMATION &&
        (event.target as Element).classList.contains(OPENING_FINAL_CLASS);
      if (last || event.type === 'animationcancel') setPlaying(false);
    };
    element.addEventListener('animationend', settle);
    element.addEventListener('animationcancel', settle);
    return () => {
      element.removeEventListener('animationend', settle);
      element.removeEventListener('animationcancel', settle);
    };
  }, [playing]);
  return (
    <section
      id={TOP_ID}
      aria-labelledby="hero-title"
      tabIndex={-1}
      className="hero"
      ref={section}
      data-opening={playing ? 'play' : undefined}
    >
      <div className="hero__opening">
        {/* One block, so every text scrim paints beneath all of the opening's text. */}
        <div className="hero__content">
          {/* Written in title case and uppercased with CSS so screen readers say the name, not letters. */}
          <h1 id="hero-title" className="hero__title">
            Landwoven<span className="text-thread-gold">.</span>
          </h1>

          <p className="hero__tagline">Every Land Has a Story.</p>

          <p className="hero__volume">
            <span className="eyebrow">Volume {volume01.number}</span>
            <span className="hero__dash"> — </span>
            <span className="hero__volume-title">{volume01.title}</span>
          </p>

          <div className="hero__weave">
            <OpeningLand />
            {/* The destinations, one under each place and above its strand: chapter links. */}
            <p className="eyebrow hero__route">
              {volume01.chapters.map((chapter, index) => (
                <Fragment key={chapter.id}>
                  {index > 0 && <span className="sr-only">, </span>}
                  {/* Its order sets its moment in the opening sequence (layout.css). */}
                  <a
                    className={`hero__place hero__place--${chapter.id}`}
                    href={hrefFor(chapter.id)}
                    onClick={() => focusTarget(chapter.id)}
                    style={{ '--place': index } as CSSProperties}
                  >
                    {chapter.place}
                  </a>
                </Fragment>
              ))}
            </p>
            <FirstThread />
          </div>

          {firstChapter && (
            <a
              className="hero__begin"
              href={hrefFor(firstChapter.id)}
              onClick={() => focusTarget(firstChapter.id)}
            >
              {hero.cta}
            </a>
          )}

          {/* The horizon's photographs: photographer and licence, as on their plates. */}
          <p className="hero__credit">
            Photographs:{' '}
            {OPENING_LAND.map(({ id, photo }, index) => (
              <Fragment key={id}>
                {index > 0 && ' · '}
                <span className="hero__credit-item">
                  {photo.credit} ({photo.licence.name}, Plate {photo.plate})
                </span>
              </Fragment>
            ))}
          </p>
        </div>
      </div>

      <p className="hero__lede">
        <RichText text={hero.lede} />
      </p>
    </section>
  );
}
