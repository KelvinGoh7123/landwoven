/**
 * Stage placeholder (PROJECT_PLAN.md §1.2, Phase 1). A fixed, decorative layer behind
 * the story where Phase 2 mounts the single persistent R3F <Canvas>. It is hidden from
 * assistive technology, never focusable and never intercepts pointer input; all
 * readable content stays in the DOM story layer above it.
 */
export function Stage() {
  return <div className="stage" aria-hidden="true" data-testid="stage" />;
}
