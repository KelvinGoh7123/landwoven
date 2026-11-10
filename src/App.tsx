import { useEffect, useRef } from 'react';
import { MotionPreferenceProvider } from './app/MotionPreference.tsx';
import { useActiveChapter, useInitialHashScroll } from './app/useActiveChapter.ts';
import { ChapterRail } from './components/layout/ChapterRail.tsx';
import { Footer } from './components/layout/Footer.tsx';
import { Header } from './components/layout/Header.tsx';
import { SkipLink } from './components/layout/SkipLink.tsx';
import { ChapterSection } from './components/story/ChapterSection.tsx';
import { Epilogue, EPILOGUE_ID } from './components/story/Epilogue.tsx';
import { Hero } from './components/story/Hero.tsx';
import { chapterContent } from './content/story.ts';
import { volume01 } from './content/volume01.ts';
import { useScrollTracking } from './engine/useScrollTracking.ts';
import { MAIN_ID, TOP_ID } from './lib/hashNavigation.ts';
import { Stage } from './scenes/Stage.tsx';

const chapterIds = volume01.chapters.map((chapter) => chapter.id);
/** Story sections in scroll order; the camera path has one pose per section. */
const sectionIds = [TOP_ID, ...chapterIds, EPILOGUE_ID];

/**
 * Page shell: skip link, header, chapter rail, the fixed Stage placeholder, the story
 * (hero, three chapters, epilogue) and the footer.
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
  // Runs after the initial hash scroll (effect order), so the first measurement is in place.
  useScrollTracking(sectionIds);

  // Palette swap (DESIGN_SYSTEM.md §2.2): the active chapter remaps the --chapter-* roles,
  // so header, rail and story always use one approved bg/fg pair together. The background
  // blends only chapter → chapter (both dark, text stays paper); see globals.css.
  // Starts as "no chapter": before this effect first runs, <html> shows the light default
  // palette, so loading straight into #penang is a light → dark (instant) swap.
  const previousChapter = useRef<string | null>(null);
  useEffect(() => {
    const root = document.documentElement;
    const blend = previousChapter.current !== null && activeChapter !== null;
    previousChapter.current = activeChapter;
    if (blend) root.dataset.paletteTransition = 'blend';
    else delete root.dataset.paletteTransition;
    if (activeChapter) root.dataset.chapter = activeChapter;
    else delete root.dataset.chapter;
    return () => {
      delete root.dataset.chapter;
      delete root.dataset.paletteTransition;
    };
  }, [activeChapter]);

  return (
    <>
      <SkipLink />
      <Header activeChapter={activeChapter} />
      <ChapterRail activeChapter={activeChapter} />
      <Stage />

      <main id={MAIN_ID} tabIndex={-1} className="site-main">
        <Hero />
        {volume01.chapters.map((chapter) => (
          <ChapterSection key={chapter.id} chapter={chapter} content={chapterContent[chapter.id]} />
        ))}
        <Epilogue />
      </main>

      <Footer />
    </>
  );
}
