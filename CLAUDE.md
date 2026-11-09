# CLAUDE.md — LANDWOVEN

Cinematic, scroll-driven 3D storytelling site about Malaysian heritage. It's frontend-only and hosted on GitHub Pages. Read `PROJECT_PLAN.md`, `DESIGN_SYSTEM.md` and `PROJECT_STATUS.md` before starting work.

## Stack
Vite · React 18 · TypeScript (strict) · three · @react-three/fiber · @react-three/drei · gsap + ScrollTrigger · Tailwind CSS v4 · Vitest + RTL · Playwright + axe · npm

## Commands (from Phase 1)
- `npm run dev`: dev server
- `npm run lint` / `npm run typecheck` / `npm run test -- --run` / `npm run build` / `npm run e2e`
- `npm run check`: runs lint, typecheck, test and build. **This must pass before you propose any commit.**

## Architecture rules
- One persistent `<Canvas>` (`src/scenes/Stage.tsx`) sits behind a semantic DOM story layer. All readable content lives in the DOM, and the Canvas is `aria-hidden`.
- GSAP ScrollTrigger is the **only** source of scroll progress. It writes into `src/engine/scrollStore.ts`. Read the store in `useFrame` imperatively, and never through `setState` per frame.
- Native scroll is preserved, so there's no scroll hijacking.
- Chapter content and camera keyframes live in typed config files under `src/content/`. Scenes are `React.lazy` and must dispose their resources on unmount.
- Respect the quality tier and the reduced-motion preference in every scene.
- Use design tokens only (`src/styles/tokens.css` / `tokens.ts`). No hard-coded colours.

## Assets
- Assets are procedural first, with Blender props compressed via gltf-transform (meshopt) and textures as KTX2 or WebP. Stay within 500 KB of compressed assets per chapter.
- Use only original or CC0 assets, and log every third-party asset in `ASSETS_LICENSES.md`.
- **Never** call paid AI generation services (Higgsfield, Monid, etc.) without explicit approval.
- Use generic stylised forms for trademarked landmarks.

## Dependencies
- Don't add dependencies unless the current phase needs them, and justify each one in the phase report.

## Git rules (strict)
- Branch `main` holds only stable, verified code. Work on `feat/phase-N-*`, `fix/*` or `chore/*` branches.
- Use Conventional Commits (`feat:`, `fix:`, `docs:`, `perf:`, `test:`, `ci:`, `chore:`, `refactor:`).
- **Do not commit without the user's approval of the proposed commit.**
- **Never** merge, push, force-push, create remote repos or deploy without explicit approval.
- Don't run destructive git commands (`reset --hard`, `clean -f`, `checkout -- .`, branch `-D`, rebase on shared history) without approval.
- Before proposing a commit, run the relevant checks, review `git status` and `git diff`, and report results honestly. Never claim that a check passed unless it actually ran.

## Phase completion report
1. Features implemented. 2. Files changed. 3. Verification results. 4. Outstanding risks. 5. Proposed next step. 6. Wait for approval.
Update `PROJECT_STATUS.md` at the end of every phase.
