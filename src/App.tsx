import { MotionPreferenceProvider } from './app/MotionPreference.tsx';
import { useActiveChapter, useInitialHashScroll } from './app/useActiveChapter.ts';
import { ChapterRail } from './components/layout/ChapterRail.tsx';
import { Footer } from './components/layout/Footer.tsx';
import { Header } from './components/layout/Header.tsx';
import { SkipLink } from './components/layout/SkipLink.tsx';
import { ChapterSection } from './components/story/ChapterSection.tsx';
import { volume01 } from './content/volume01.ts';
import { MAIN_ID, TOP_ID } from './lib/hashNavigation.ts';

const chapterIds = volume01.chapters.map((chapter) => chapter.id);

/**
 * Layout shell (Phase 1 Step 6): skip link, header, chapter rail, the story landmark and
 * the footer. Chapter sections are minimal anchor targets; Step 7 adds their content.
 */
export function App() {
  return (
    <MotionPreferenceProvider>
      <Shell />
    </MotionPreferenceProvider>
  );
}

function Shell() {
  const activeChapter = useActiveChapter(chapterIds);
  useInitialHashScroll();

  return (
    <>
      <SkipLink />
      <Header activeChapter={activeChapter} />
      <ChapterRail activeChapter={activeChapter} />

      <main id={MAIN_ID} tabIndex={-1} className="site-main">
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
        </section>

        {volume01.chapters.map((chapter) => (
          <ChapterSection key={chapter.id} chapter={chapter} />
        ))}
      </main>

      <Footer />
    </>
  );
}
