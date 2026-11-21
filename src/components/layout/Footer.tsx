import { COLOPHON_ID } from '../../content/colophon.ts';
import { volume01 } from '../../content/volume01.ts';
import { focusTarget, hrefFor } from '../../lib/hashNavigation.ts';
import { Wordmark } from '../ui/Wordmark.tsx';

/**
 * Site footer: the wordmark and volume, a neutral line on what the project is, and a link
 * to the sources and image credits (the epilogue's colophon, just above). Owner details
 * (author, portfolio, contact, licence) are not set, so the footer names none of them.
 * The way back to the start is the epilogue's "Return to the Beginning" (and the header
 * wordmark), so the footer does not repeat it.
 */
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__brand">
          <Wordmark />
          <p className="eyebrow">{`Volume ${volume01.number}: ${volume01.title}`}</p>
        </div>

        <div className="site-footer__about">
          <p>An independent digital heritage project about the Malay Peninsula.</p>
          <a
            className="site-footer__link"
            href={hrefFor(COLOPHON_ID)}
            onClick={() => focusTarget(COLOPHON_ID)}
          >
            Sources and image credits
          </a>
        </div>
      </div>
    </footer>
  );
}
