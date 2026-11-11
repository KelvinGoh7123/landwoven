import { Fragment } from 'react';
import { hero } from '../../content/story.ts';
import { volume01 } from '../../content/volume01.ts';
import { focusTarget, hrefFor, TOP_ID } from '../../lib/hashNavigation.ts';
import { FirstThread } from './FirstThread.tsx';
import { RichText } from './RichText.tsx';

const firstChapter = volume01.chapters[0];

/**
 * The opening, "The First Thread" (Phase 6): the wordmark, tagline and volume, then the
 * three destinations whose strands twist into one gold thread, and the call to explore.
 * The opening fills the first screen; the introduction follows beneath it. The 3D Stage
 * sits behind; the artwork is ordinary SVG, so the opening is complete without WebGL.
 */
export function Hero() {
  return (
    <section id={TOP_ID} aria-labelledby="hero-title" tabIndex={-1} className="hero">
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
            {/* The destinations, one above each strand of the artwork. */}
            <p className="eyebrow hero__route">
              {volume01.chapters.map((chapter, index) => (
                <Fragment key={chapter.id}>
                  {index > 0 && <span className="sr-only">, </span>}
                  <span>{chapter.place}</span>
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
        </div>
      </div>

      <p className="hero__lede">
        <RichText text={hero.lede} />
      </p>
    </section>
  );
}
