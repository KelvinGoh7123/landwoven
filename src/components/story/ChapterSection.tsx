import type { ReactNode } from 'react';
import type { ChapterMeta } from '../../content/volume01.ts';
import { ChapterTitle } from './ChapterTitle.tsx';

/**
 * Minimal, accessible anchor target for a chapter (`#penang`, `#perak`, `#kuala-lumpur`).
 * Step 7 extends this section with its placeholder content; it should not be duplicated.
 * tabIndex={-1} lets navigation move focus here without adding a Tab stop.
 */
export function ChapterSection({
  chapter,
  children,
}: {
  chapter: ChapterMeta;
  children?: ReactNode;
}) {
  const headingId = `${chapter.id}-title`;
  return (
    <section id={chapter.id} aria-labelledby={headingId} tabIndex={-1} className="chapter-section">
      <ChapterTitle chapter={chapter} id={headingId} />
      {children}
    </section>
  );
}
