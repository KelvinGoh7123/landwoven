import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { FeatureIntro, HeritageFeature } from '../../content/heritage.ts';
import { featureStore } from '../../engine/featureStore.ts';
import { RichText } from './RichText.tsx';

/**
 * Heritage features (Phase 3 Step 3.4; Perak discoveries, Step 4.4): an editorial
 * disclosure set inside a chapter. Each numbered button opens one short, sourced
 * explanation; only one is open at a time across the page (the selection is shared, so
 * opening one chapter's feature closes another chapter's).
 *
 * - Plain HTML, so it works with or without WebGL; the Penang street only mirrors its own
 *   features as a decorative highlight, and ids from other chapters never match them.
 * - Disclosure semantics: aria-expanded / aria-controls on the buttons; the block and
 *   each panel are labelled groups (not landmarks). Focus stays on
 *   the button that opened a panel; closing (the Close button, or Escape) returns focus
 *   to it.
 * - Only the open panel takes space, so the closed block stays compact. Panels open below
 *   the buttons, so the buttons never move; the chapter's height change is picked up by
 *   the scroll tracking's resize re-measure (engine/useScrollTracking.ts).
 */
export function HeritageFeatures({
  idPrefix,
  intro,
  features,
}: {
  idPrefix: string;
  intro: FeatureIntro;
  features: readonly HeritageFeature[];
}) {
  const selected = useSyncExternalStore(featureStore.subscribe, featureStore.get, () => null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const headingId = `${idPrefix}-features-heading`;
  const openId = features.some((feature) => feature.id === selected) ? selected : null;

  const section = useRef<HTMLDivElement>(null);

  const close = () => {
    if (!openId) return;
    featureStore.select(null);
    buttons.current.get(openId)?.focus();
  };

  // Escape closes the open feature while focus is inside this block.
  useEffect(() => {
    if (!openId) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || !section.current?.contains(document.activeElement)) return;
      event.preventDefault();
      featureStore.select(null);
      buttons.current.get(openId)?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [openId]);

  return (
    <div ref={section} className="features" role="group" aria-labelledby={headingId}>
      <p className="eyebrow features__eyebrow">{intro.eyebrow}</p>
      <h3 id={headingId} className="features__heading">
        {intro.heading}
      </h3>
      <p className="features__note">{intro.note}</p>

      <ul className="features__list">
        {features.map((feature) => {
          const open = feature.id === openId;
          return (
            <li key={feature.id}>
              <button
                type="button"
                className="features__toggle"
                aria-expanded={open}
                aria-controls={`${feature.id}-panel`}
                ref={(element) => {
                  if (element) buttons.current.set(feature.id, element);
                  else buttons.current.delete(feature.id);
                }}
                onClick={() => featureStore.select(open ? null : feature.id)}
              >
                <span className="features__number" aria-hidden="true">
                  {feature.number}
                </span>
                <span className="features__title">{feature.title}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="features__panels">
        <p className="features__prompt" hidden={openId !== null}>
          {intro.prompt}
        </p>
        {features.map((feature) => (
          <div
            key={feature.id}
            id={`${feature.id}-panel`}
            className="features__panel"
            role="group"
            aria-labelledby={`${feature.id}-title`}
            hidden={feature.id !== openId}
          >
            <h4 id={`${feature.id}-title`} className="features__panel-title">
              {feature.title}
            </h4>
            <p className="features__in-scene">
              <span className="features__label">{feature.place.label}</span> {feature.place.text}
            </p>
            <p className="features__body">
              <RichText text={feature.body} />
            </p>
            <p className="features__label">
              Sources <span className="features__label-note">· open in a new tab</span>
            </p>
            <ul className="features__sources">
              {feature.sources.map((source) => (
                <li key={`${source.href}${source.locator ?? ''}`}>
                  <a href={source.href} target="_blank" rel="noopener noreferrer">
                    {source.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                  {source.locator ? `, ${source.locator}` : null}
                </li>
              ))}
            </ul>
            <button type="button" className="features__close" onClick={close}>
              Close<span className="sr-only">: {feature.title}</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
