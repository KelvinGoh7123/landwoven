/**
 * Design-system preview for Phase 1 Step 3 (not the homepage).
 * The responsive layout shell and chapter navigation arrive in Steps 6–7.
 */
export function App() {
  return (
    <main className="grid min-h-svh place-content-center px-gutter py-section text-center">
      {/* Written in title case and uppercased with CSS so screen readers say the name, not letters. */}
      <h1 className="font-display text-[min(var(--step-7),12.5vw)] leading-display tracking-display uppercase">
        Landwoven<span className="text-thread-gold">.</span>
      </h1>

      <p className="mt-5 font-display text-step-3 italic">Every Land Has a Story.</p>

      <hr className="thread-rule mx-auto my-7 w-9" />

      <p className="flex flex-col items-center gap-2">
        <span className="eyebrow">Volume 01</span>
        {/* Visually stacked; the hidden separator keeps the text one readable phrase. */}
        <span className="sr-only"> — </span>
        <span className="font-display text-step-2">Threads of the Peninsula</span>
      </p>
    </main>
  );
}
