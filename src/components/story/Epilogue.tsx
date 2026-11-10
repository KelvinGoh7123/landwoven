import { epilogue } from '../../content/story.ts';
import { RichText } from './RichText.tsx';

export const EPILOGUE_ID = 'epilogue';

/** Epilogue / colophon placeholder (PROJECT_PLAN.md §3.5). */
export function Epilogue() {
  return (
    <section id={EPILOGUE_ID} aria-labelledby="epilogue-title" tabIndex={-1} className="epilogue">
      <p className="eyebrow">Epilogue</p>
      <h2 id="epilogue-title" className="epilogue__heading">
        {epilogue.heading}
      </h2>
      <hr className="thread-rule epilogue__rule" />
      <p className="epilogue__body">
        <RichText text={epilogue.body} />
      </p>
      <p className="epilogue__next">{epilogue.next}</p>

      <dl className="epilogue__colophon">
        {epilogue.colophon.map(({ term, detail }) => (
          <div key={term}>
            <dt className="eyebrow">{term}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
