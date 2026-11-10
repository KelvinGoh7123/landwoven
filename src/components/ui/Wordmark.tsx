/**
 * LANDWOVEN. wordmark: Fraunces tracked caps with the closing full stop in thread-gold.
 * Written in title case and uppercased with CSS so screen readers say the name, not letters.
 * The gold full stop is decorative punctuation; the text stays ink/paper for contrast.
 */
export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`wordmark ${className}`.trim()}>
      Landwoven<span className="text-thread-gold">.</span>
    </span>
  );
}
