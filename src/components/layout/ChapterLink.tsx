import type { AnchorHTMLAttributes, Ref } from 'react';
import type { ChapterMeta } from '../../content/volume01.ts';
import { focusTarget, hrefFor } from '../../lib/hashNavigation.ts';

type ChapterLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'children'> & {
  chapter: ChapterMeta;
  active: boolean;
  ref?: Ref<HTMLAnchorElement>;
};

/**
 * A native fragment link to a chapter section. The browser performs the navigation and
 * the scroll (one history entry per new chapter; re-selecting the current chapter adds
 * none). Focus is moved to the section so screen readers continue reading from there.
 * Accessible name: "Chapter 01 Penang", which contains the visible "01" and "Penang".
 */
export function ChapterLink({ chapter, active, onClick, ref, ...rest }: ChapterLinkProps) {
  return (
    <a
      {...rest}
      ref={ref}
      href={hrefFor(chapter.id)}
      aria-current={active ? 'step' : undefined}
      onClick={(event) => {
        onClick?.(event);
        focusTarget(chapter.id);
      }}
    >
      <span className="chapter-link__knot" aria-hidden="true" />
      <span className="chapter-link__numeral">
        <span className="sr-only">Chapter</span> {chapter.number}
      </span>{' '}
      <span className="chapter-link__place">{chapter.place}</span>
    </a>
  );
}
