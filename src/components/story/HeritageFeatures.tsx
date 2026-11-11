import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import type { FeatureIntro, HeritageFeature } from '../../content/heritage.ts';
import { featureStore } from '../../engine/featureStore.ts';
import { DocumentaryPlate } from './DocumentaryPlate.tsx';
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
 * - A feature may carry a documentary photograph, shown in its panel; closed panels are
 *   hidden, so a lazy image is not requested until its panel opens.
 * - Only the open panel takes space, so the closed block stays compact. Panels open below
 *   the buttons, so the buttons never move; the chapter's height change is picked up by
 *   the scroll tracking's resize re-measure (engine/useScrollTracking.ts).
 * - Opening a feature that closes another chapter's panel above the viewport keeps the
 *   activated button in place, with or without native scroll anchoring (see below).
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

  // Viewport anchor for the button just activated: its on-screen top before the
  // selection changed. Consumed by the layout effect below in the same commit.
  const anchor = useRef<{ id: string; top: number } | null>(null);

  const toggle = (id: string, open: boolean) => {
    const box = buttons.current.get(id)?.getBoundingClientRect();
    // Only a button the visitor can see is anchored; for one scrolled out of view the
    // browser's own behaviour stands.
    const visible = box && box.bottom > 0 && box.top < window.innerHeight;
    anchor.current = visible ? { id, top: box.top } : null;
    featureStore.select(open ? null : id);
  };

  // Keep the activated (visible) button where the visitor saw it. Selecting a feature can
  // close a panel in an earlier chapter, above the viewport; browsers with native scroll
  // anchoring compensate for that collapse, others (WebKit) let the page jump. After React
  // commits, and before paint, measure the button again and scroll by only the
  // displacement that remains, so a browser that already compensated gets no second
  // adjustment, and a selection that moves nothing above the button (opening or closing
  // within this chapter) changes nothing. It runs once per activation, never on scroll.
  useLayoutEffect(() => {
    const pending = anchor.current;
    anchor.current = null;
    if (!pending) return;
    const button = buttons.current.get(pending.id);
    if (!button?.isConnected) return;
    const shift = button.getBoundingClientRect().top - pending.top;
    if (Math.abs(shift) > 1) window.scrollBy({ top: shift, behavior: 'instant' });
  }, [openId]);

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
                onClick={() => toggle(feature.id, open)}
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
            {feature.photo ? (
              <DocumentaryPlate
                photo={feature.photo}
                sizes="(min-width: 24rem) 20rem, calc(100vw - 5rem)"
                className="plate--panel"
              />
            ) : null}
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
