import type { ChapterId } from '../../styles/tokens.ts';
import { volume01 } from '../../content/volume01.ts';
import { focusTarget, hrefFor, TOP_ID } from '../../lib/hashNavigation.ts';
import { MotionToggle } from '../ui/MotionToggle.tsx';
import { Wordmark } from '../ui/Wordmark.tsx';
import { ChapterLink } from './ChapterLink.tsx';

/**
 * Site header (DESIGN_SYSTEM.md §8): wordmark linking to the start, the chapter list and
 * the Motion toggle. Below `lg` the chapter list lives in the bottom ChapterRail instead,
 * and from `lg` the rail is not rendered, so no screen shows two copies of the same
 * navigation.
 */
export function Header({ activeChapter }: { activeChapter: ChapterId | null }) {
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <a className="site-header__home" href={hrefFor(TOP_ID)} onClick={() => focusTarget(TOP_ID)}>
          <Wordmark /> <span className="sr-only">Back to the start</span>
        </a>

        <nav aria-label="Primary" className="site-header__nav">
          <ul>
            {volume01.chapters.map((chapter) => (
              <li key={chapter.id}>
                <ChapterLink
                  chapter={chapter}
                  active={chapter.id === activeChapter}
                  className="chapter-link chapter-link--header"
                />
              </li>
            ))}
          </ul>
        </nav>

        <MotionToggle />
      </div>
    </header>
  );
}
