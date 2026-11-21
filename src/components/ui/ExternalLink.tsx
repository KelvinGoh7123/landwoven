import type { ReactNode } from 'react';

/** A link that opens in a new tab, and says so to screen readers. */
export function ExternalLink({
  href,
  rel,
  after,
  children,
}: {
  href: string;
  /** Extra link relations, e.g. "license"; noopener and noreferrer are always added. */
  rel?: string;
  /** A decorative mark after the text (e.g. an arrow), outside the accessible name's words. */
  after?: ReactNode;
  children: ReactNode;
}) {
  return (
    <a href={href} target="_blank" rel={rel ? `${rel} noopener noreferrer` : 'noopener noreferrer'}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
      {after}
    </a>
  );
}
