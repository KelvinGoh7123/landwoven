import { useRef, useState, type KeyboardEvent } from 'react';
import type { ChapterId } from '../../styles/tokens.ts';
import { volume01 } from '../../content/volume01.ts';
import { ChapterLink } from './ChapterLink.tsx';

const NEXT_KEYS = new Set(['ArrowDown', 'ArrowRight']);
const PREV_KEYS = new Set(['ArrowUp', 'ArrowLeft']);

/**
 * ChapterRail (PROJECT_PLAN.md §3.6, DESIGN_SYSTEM.md §8): the chapter navigation below
 * lg, a compact bottom bar above the safe-area inset. From lg it is not rendered (CSS
 * display: none, Phase 6I.5): the header's chapter list is the one chapter navigation there.
 *
 * Keyboard: the rail is one Tab stop (roving tabindex). Arrow keys move focus between
 * chapters, Home/End jump to the ends, Enter follows the link. The active chapter is
 * marked with aria-current="step" and a filled knot (shape, not colour alone).
 */
export function ChapterRail({ activeChapter }: { activeChapter: ChapterId | null }) {
  const { chapters } = volume01;
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  const activeIndex = chapters.findIndex((c) => c.id === activeChapter);
  const tabbableIndex = focusedIndex ?? (activeIndex >= 0 ? activeIndex : 0);

  function onKeyDown(event: KeyboardEvent<HTMLAnchorElement>, index: number) {
    const last = chapters.length - 1;
    let next: number | null = null;
    if (NEXT_KEYS.has(event.key)) next = index === last ? 0 : index + 1;
    else if (PREV_KEYS.has(event.key)) next = index === 0 ? last : index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    if (next === null) return;
    event.preventDefault(); // Arrow keys would otherwise scroll the page.
    links.current[next]?.focus();
  }

  return (
    <nav
      aria-label="Chapters"
      className="chapter-rail"
      onBlur={(event) => {
        // Forget the roving position once focus leaves the rail; it returns to the active chapter.
        if (!event.currentTarget.contains(event.relatedTarget)) setFocusedIndex(null);
      }}
    >
      <ol className="chapter-rail__list">
        {chapters.map((chapter, index) => (
          <li key={chapter.id}>
            <ChapterLink
              ref={(el) => {
                links.current[index] = el;
              }}
              chapter={chapter}
              active={index === activeIndex}
              tabIndex={index === tabbableIndex ? 0 : -1}
              className="chapter-link chapter-link--rail"
              onFocus={() => setFocusedIndex(index)}
              onKeyDown={(event) => onKeyDown(event, index)}
            />
          </li>
        ))}
      </ol>
    </nav>
  );
}
