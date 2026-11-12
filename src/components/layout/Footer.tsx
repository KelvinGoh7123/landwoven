import { volume01 } from '../../content/volume01.ts';
import { Wordmark } from '../ui/Wordmark.tsx';

/**
 * Site footer. Author and portfolio details are placeholders until the author provides
 * them (PROJECT_STATUS.md "Open questions"): plain text, never invented names or links.
 * The way back to the start is the epilogue's "Return to the Beginning", just above (and
 * the header wordmark), so the footer does not repeat it.
 */
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__brand">
          <Wordmark />
          <p className="eyebrow">{`Volume ${volume01.number}: ${volume01.title}`}</p>
        </div>

        <dl className="site-footer__credits">
          <div>
            <dt className="eyebrow">Author</dt>
            <dd>Author credit to be added</dd>
          </div>
          <div>
            <dt className="eyebrow">Portfolio</dt>
            <dd>Portfolio link to be added</dd>
          </div>
        </dl>
      </div>
    </footer>
  );
}
