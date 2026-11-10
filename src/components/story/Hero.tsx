import { hero } from '../../content/story.ts';
import { volume01 } from '../../content/volume01.ts';
import { focusTarget, hrefFor, TOP_ID } from '../../lib/hashNavigation.ts';
import { RichText } from './RichText.tsx';

const firstChapter = volume01.chapters[0];

/**
 * Cinematic introduction placeholder (PROJECT_PLAN.md §3.1). Phase 2 places the
 * thread-to-peninsula scene behind it; the text layer stays the same.
 */
export function Hero() {
  return (
    <section id={TOP_ID} aria-labelledby="hero-title" tabIndex={-1} className="hero">
      {/* Written in title case and uppercased with CSS so screen readers say the name, not letters. */}
      <h1
        id="hero-title"
        className="font-display text-[min(var(--step-7),12.5vw)] leading-display tracking-display uppercase"
      >
        Landwoven<span className="text-thread-gold">.</span>
      </h1>

      <p className="mt-5 font-display text-step-3 italic">Every Land Has a Story.</p>

      <hr className="thread-rule mx-auto my-7 w-9" />

      <p className="flex flex-col items-center gap-2">
        <span className="eyebrow">Volume {volume01.number}</span>
        {/* Visually stacked; the hidden separator keeps the text one readable phrase. */}
        <span className="sr-only"> — </span>
        <span className="font-display text-step-2">{volume01.title}</span>
      </p>

      <p className="hero__lede">
        <RichText text={hero.lede} />
      </p>
      <p className="eyebrow hero__route">{hero.route}</p>

      {firstChapter && (
        <a
          className="hero__begin"
          href={hrefFor(firstChapter.id)}
          onClick={() => focusTarget(firstChapter.id)}
        >
          {hero.cta}
        </a>
      )}
    </section>
  );
}
