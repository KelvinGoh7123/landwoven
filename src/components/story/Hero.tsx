import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { hero } from '../../content/story.ts';
import { volume01 } from '../../content/volume01.ts';
import { focusTarget, hrefFor, TOP_ID } from '../../lib/hashNavigation.ts';
import { FirstThread } from './FirstThread.tsx';
import { OpeningLand } from './OpeningLand.tsx';
import { GATEWAY } from './openingLand.ts';
import {
  markOpeningStart,
  OPENING_FINAL_ANIMATION,
  OPENING_FINAL_CLASS,
  shouldPlayOpening,
} from './openingSequence.ts';
import { RichText } from './RichText.tsx';

const firstChapter = volume01.chapters[0];

/**
 * The opening, "The First Thread" (Phase 6): the wordmark, tagline and volume, then the
 * three destinations whose strands twist into one gold thread, and the call to explore.
 * "The Woven Gateway" (Phase 8D.1B, after "The Land Awakens", 8D.1): three documentary
 * photographs stand as destination portals above their strands (OpeningLand.tsx), each
 * with its chapter's number, place and title and each a link to its chapter; pointing at
 * or focusing one brings it forward and lights its strand (layout.css). They are credited
 * beside the call to begin, and in full on their chapter plates and in the colophon.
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

  // The sequence's clock starts with its first frame: the 3D thread keeps time with it.
  useLayoutEffect(() => {
    if (playing) markOpeningStart(performance.now());
  }, [playing]);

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
          {/*
            The masthead, one block so it recedes as one as the opening scrolls away (8D.1B
            signature motion, layout.css), its text scrims still beneath all of its words.
          */}
          <div className="hero__masthead">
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
          </div>

          <div className="hero__weave">
            {/* The destinations, one portal over each strand: chapter links. */}
            <OpeningLand />
            <FirstThread />
          </div>

          {/* The invitation, with the portals' credit beside it on wide screens (layout.css). */}
          <div className="hero__invite">
            {firstChapter && (
              <a
                className="hero__begin"
                href={hrefFor(firstChapter.id)}
                onClick={() => focusTarget(firstChapter.id)}
              >
                {hero.cta}
              </a>
            )}

            {/* The portals' photographs: plate, photographer and licence, as on their plates. */}
            <p className="hero__credit">
              <span className="hero__credit-head">Photographs</span>{' '}
              {GATEWAY.map(({ id, photo }, index) => (
                <Fragment key={id}>
                  {index > 0 && <span className="hero__credit-sep"> · </span>}
                  <span className="hero__credit-item">
                    Plate {photo.plate}, {photo.credit} ({photo.licence.name})
                  </span>
                </Fragment>
              ))}
            </p>
          </div>
        </div>
      </div>

      <p className="hero__lede">
        <RichText text={hero.lede} />
      </p>
    </section>
  );
}
