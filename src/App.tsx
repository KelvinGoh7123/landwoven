import { useEffect, useRef } from 'react';
import { MotionPreferenceProvider } from './app/MotionPreference.tsx';
import { useChromeMetrics } from './app/useChromeMetrics.ts';
import { useReveals } from './app/useReveals.ts';
import {
  useActiveChapter,
  useInitialHashScroll,
  useOpeningActive,
} from './app/useActiveChapter.ts';
import { ChapterIndex } from './components/layout/ChapterIndex.tsx';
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
/** data-palette values for the dark ink opening and epilogue (layout.css). */
const OPENING_PALETTE = 'opening';
const EPILOGUE_PALETTE = 'epilogue';

/**
 * Page shell: skip link, header, chapter rail (or, on short screens and with enlarged
 * text, the compact chapter index), the fixed Stage placeholder, the story (hero, three
 * chapters, epilogue) and the footer.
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
  const openingActive = useOpeningActive(TOP_ID, sectionIds);
  // Navigation heights before the initial hash scroll, which lands below the header.
  useChromeMetrics();
  // Before the initial hash scroll (layout effect), so a linked chapter can reveal on arrival.
  useReveals();
  useInitialHashScroll();
  // Runs after the initial hash scroll (effect order), so the first measurement is in place.
  useScrollTracking(sectionIds);

  // Palette swap (DESIGN_SYSTEM.md §2.2): the active chapter remaps the --chapter-* roles,
  // so header, rail and story always use one approved bg/fg pair together. The opening
  // (hero) and the epilogue share a dark ink palette (data-palette="opening" or
  // "epilogue", layout.css; index.html sets the opening before scripts run). Every
  // palette is dark with paper text, so after the first (instant) swap the background
  // always blends; see globals.css. Outside a chapter and the opening, the reader is in
  // the epilogue (or the footer below it).
  const previousPalette = useRef<string | null>(null);
  useEffect(() => {
    const root = document.documentElement;
    const palette = activeChapter ?? (openingActive ? OPENING_PALETTE : EPILOGUE_PALETTE);
    const blend = previousPalette.current !== null;
    previousPalette.current = palette;
    if (blend) root.dataset.paletteTransition = 'blend';
    else delete root.dataset.paletteTransition;
    if (activeChapter) root.dataset.chapter = activeChapter;
    else delete root.dataset.chapter;
    if (activeChapter) delete root.dataset.palette;
    else root.dataset.palette = palette;
    return () => {
      delete root.dataset.chapter;
      delete root.dataset.palette;
      delete root.dataset.paletteTransition;
    };
  }, [activeChapter, openingActive]);

  return (
    <>
      <SkipLink />
      <Header activeChapter={activeChapter} />
      <ChapterRail activeChapter={activeChapter} />
      <ChapterIndex activeChapter={activeChapter} openingActive={openingActive} />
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
