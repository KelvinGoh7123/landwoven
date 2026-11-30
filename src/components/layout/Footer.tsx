import { COLOPHON_ID } from '../../content/colophon.ts';
import { epilogue } from '../../content/story.ts';
import { volume01 } from '../../content/volume01.ts';
import { focusTarget, hrefFor, navigateInstantly, TOP_ID } from '../../lib/hashNavigation.ts';
import { Wordmark } from '../ui/Wordmark.tsx';

/**
 * The final signature (Phase 8D.1D, "The Living Archive"): the back cover of the volume,
 * after the Eternal Thread's emotional close and the archive's record. A short gold thread
 * resolves into the diamond above the wordmark; the tagline and the volume beneath; then
 * the volume's contents (its three chapters), the sources and image credits, and the way
 * back to the opening; last, a neutral line on what the project is.
 *
 * Owner details (author, portfolio, contact, licence) are not set, so the footer names none
 * of them. Its links are plain in-page fragment links with the usual focus handling; the
 * way back is instant, like the epilogue's "Return to the Beginning", and named apart from
 * it ("Back to the opening").
 */
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__signature">
          <span className="site-footer__thread" aria-hidden="true" />
          <p className="site-footer__wordmark">
            <Wordmark />
          </p>
          <p className="site-footer__tagline">{epilogue.tagline}</p>
          <p className="site-footer__volume">{`Volume ${volume01.number} — ${volume01.title}`}</p>
        </div>

        <nav className="site-footer__nav" aria-label={`Volume ${volume01.number}`}>
          <ol className="site-footer__chapters">
            {volume01.chapters.map((chapter) => (
              <li key={chapter.id} data-accent={chapter.id}>
                <a href={hrefFor(chapter.id)} onClick={() => focusTarget(chapter.id)}>
                  {/* Read as "01 Penang: The Streets of Memory" (the spaces are text). */}
                  <span className="site-footer__number">{chapter.number}</span>{' '}
                  <span className="site-footer__place">{chapter.place}</span>
                  <span className="sr-only">:</span>{' '}
                  <span className="site-footer__title">{chapter.title}</span>
                </a>
              </li>
            ))}
          </ol>
          <ul className="site-footer__links">
            <li>
              <a
                className="site-footer__link"
                href={hrefFor(COLOPHON_ID)}
                onClick={() => focusTarget(COLOPHON_ID)}
              >
                Sources and image credits
              </a>
            </li>
            <li>
              {/* Instant: a smooth scroll would rush back through every chapter. */}
              <a
                className="site-footer__link site-footer__link--back"
                href={hrefFor(TOP_ID)}
                onClick={() => {
                  navigateInstantly();
                  focusTarget(TOP_ID);
                }}
              >
                Back to the opening
              </a>
            </li>
          </ul>
        </nav>

        <p className="site-footer__about">
          An independent digital heritage project about the Malay Peninsula.
        </p>
      </div>
    </footer>
  );
}
