import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import type { ChapterId } from '../../styles/tokens.ts';
import { COLOPHON_ID } from '../../content/colophon.ts';
import { volume01 } from '../../content/volume01.ts';
import { focusTarget, hrefFor, TOP_ID } from '../../lib/hashNavigation.ts';
import { onCompactNavigationChange } from '../../lib/navigationMode.ts';
import { MotionToggle } from '../ui/MotionToggle.tsx';

const NEXT_KEYS = new Set(['ArrowDown', 'ArrowRight']);
const PREV_KEYS = new Set(['ArrowUp', 'ArrowLeft']);

/** Rendered (not display: none, not inside a hidden panel). */
const isRendered = (el: Element | null): el is HTMLElement =>
  el instanceof HTMLElement && el.getClientRects().length > 0;

/**
 * After a navigation-mode change, focus that was on a control which is no longer shown
 * moves to the control that now does the same job, so the keyboard position is never
 * lost to <body> and no obsolete control stays reachable (Phase 8C.5B).
 */
function rescueFocus(previous: Element | null) {
  if (!(previous instanceof HTMLElement) || previous.getClientRects().length > 0) return;
  const wasToggle = previous.matches('.motion-toggle');
  const candidates = wasToggle
    ? ['.site-header .motion-toggle', '.chapter-index__trigger']
    : [
        '.chapter-index__trigger',
        '.chapter-rail a[tabindex="0"]',
        '.site-header__nav a[aria-current]',
        '.site-header__nav a',
      ];
  for (const selector of candidates) {
    const next = document.querySelector(selector);
    if (isRendered(next)) {
      next.focus({ preventScroll: true });
      return;
    }
  }
}

/**
 * The compact chapter control (Phase 8C.5B, DESIGN_SYSTEM.md §8): on short screens and
 * with enlarged text (layout.css, navigationMode.ts) one slim fixed bar at the bottom
 * replaces the three-chapter rail. It always says where the reader is ("02 Perak"; the
 * opening, or the volume outside the chapters) and opens a contents panel above it: the
 * opening, the three chapters, the sources and image credits, and the Motion toggle,
 * which in this mode is not in the header (one control, one shared preference).
 *
 * A "Contents" navigation landmark (the rail it replaces is "Chapters"; only one of the two
 * is ever shown). A native disclosure: the button's aria-expanded and aria-controls, a non-modal panel
 * (no focus trap). Escape closes it and returns focus to the button; choosing a
 * destination, a press outside, or Tab leaving it closes it too. Arrow keys and Home/End
 * move between its destinations, as on the rail; Tab and Shift+Tab move through it in
 * order. When closed the panel is `hidden`, so nothing in it can be focused or pressed.
 * In the other modes the whole control is display: none.
 */
export function ChapterIndex({
  activeChapter,
  openingActive,
}: {
  activeChapter: ChapterId | null;
  openingActive: boolean;
}) {
  const { chapters } = volume01;
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const nav = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  const active = chapters.find((c) => c.id === activeChapter) ?? null;
  const current = active
    ? { knot: 'filled', number: active.number, label: active.place }
    : openingActive
      ? { knot: 'hollow', number: null, label: 'Opening' }
      : { knot: 'hollow', number: null, label: `Volume ${volume01.number}` };
  // The visible words, in order (WCAG 2.5.3): "02 Perak, Chapters", "Opening, Chapters".
  const currentName = current.number ? `${current.number} ${current.label}` : current.label;

  // While open: a press outside closes the panel without moving focus; Escape closes it
  // and, if focus was in the control, returns it to the button.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!nav.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setOpen(false);
      if (nav.current?.contains(document.activeElement)) trigger.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  // A mode change (rotation, resizing, text size) closes the panel and keeps focus.
  useEffect(
    () =>
      onCompactNavigationChange(() => {
        const previous = document.activeElement;
        setOpen(false);
        rescueFocus(previous);
      }),
    [],
  );

  /** Arrow keys and Home/End move between the destinations, as on the rail. */
  function onItemKeyDown(event: KeyboardEvent<HTMLAnchorElement>) {
    const items = [
      ...(nav.current?.querySelectorAll<HTMLAnchorElement>('.chapter-index__item') ?? []),
    ];
    const index = items.indexOf(document.activeElement as HTMLAnchorElement);
    if (index < 0) return;
    const last = items.length - 1;
    let next: number | null = null;
    if (NEXT_KEYS.has(event.key)) next = index === last ? 0 : index + 1;
    else if (PREV_KEYS.has(event.key)) next = index === 0 ? last : index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    if (next === null) return;
    event.preventDefault(); // Arrow keys would otherwise scroll the page.
    items[next]?.focus();
  }

  const go = (id: string) => {
    setOpen(false);
    focusTarget(id);
  };

  return (
    <nav
      ref={nav}
      aria-label="Contents"
      className="chapter-index"
      data-open={open ? '' : undefined}
      onBlur={(event) => {
        // Tab (or a click on something focusable) outside the control closes the panel.
        const next = event.relatedTarget;
        if (open && next && !event.currentTarget.contains(next)) setOpen(false);
      }}
    >
      <div className="chapter-index__bar">
        <button
          ref={trigger}
          type="button"
          className="chapter-index__trigger"
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={`${currentName}, Chapters`}
          onClick={() => setOpen((value) => !value)}
        >
          <span className="chapter-index__knot" data-knot={current.knot} aria-hidden="true" />
          <span className="chapter-index__current">
            {current.number ? (
              <span className="chapter-index__numeral">{current.number}</span>
            ) : null}{' '}
            <span className="chapter-index__place">{current.label}</span>
          </span>
          <span className="chapter-index__divider" aria-hidden="true">
            ·
          </span>
          <span className="chapter-index__label">Chapters</span>
          <span className="chapter-index__chevron" aria-hidden="true" />
        </button>
      </div>

      <div id={panelId} className="chapter-index__panel" hidden={!open}>
        <ol className="chapter-index__list">
          <li>
            <a
              className="chapter-index__item chapter-index__item--opening"
              href={hrefFor(TOP_ID)}
              onClick={() => go(TOP_ID)}
              onKeyDown={onItemKeyDown}
            >
              <span className="chapter-index__item-knot" aria-hidden="true" />
              <span className="chapter-index__item-place">Opening</span>
            </a>
          </li>
          {chapters.map((chapter) => (
            <li key={chapter.id} data-accent={chapter.id}>
              <a
                className="chapter-index__item"
                href={hrefFor(chapter.id)}
                aria-current={chapter.id === activeChapter ? 'step' : undefined}
                onClick={() => go(chapter.id)}
                onKeyDown={onItemKeyDown}
              >
                <span className="chapter-index__item-knot" aria-hidden="true" />
                {/* Read as "Chapter 01 Penang: The Streets of Memory". */}
                <span className="chapter-index__item-numeral">
                  <span className="sr-only">Chapter</span> {chapter.number}
                </span>{' '}
                <span className="chapter-index__item-place">{chapter.place}</span>
                <span className="sr-only">:</span>{' '}
                <span className="chapter-index__item-title">{chapter.title}</span>
              </a>
            </li>
          ))}
        </ol>
        <ul className="chapter-index__links">
          <li>
            <a
              className="chapter-index__item chapter-index__item--sources"
              href={hrefFor(COLOPHON_ID)}
              onClick={() => go(COLOPHON_ID)}
              onKeyDown={onItemKeyDown}
            >
              Sources and image credits
            </a>
          </li>
        </ul>
        <div className="chapter-index__setting">
          <MotionToggle />
        </div>
      </div>
    </nav>
  );
}
