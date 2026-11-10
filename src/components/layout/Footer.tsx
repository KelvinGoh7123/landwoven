import { volume01 } from '../../content/volume01.ts';
import { focusTarget, hrefFor, TOP_ID } from '../../lib/hashNavigation.ts';
import { Wordmark } from '../ui/Wordmark.tsx';

/**
 * Site footer. Author and portfolio details are placeholders until the author provides
 * them (PROJECT_STATUS.md "Open questions"): plain text, never invented names or links.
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

        <a className="site-footer__top" href={hrefFor(TOP_ID)} onClick={() => focusTarget(TOP_ID)}>
          Back to the start
        </a>
      </div>
    </footer>
  );
}
