# CLAUDE.md — LANDWOVEN

Cinematic, scroll-driven 3D storytelling site about Malaysian heritage. It's frontend-only, with no backend or database, and is deployed as a static site to GitHub Pages. Read `PROJECT_PLAN.md`, `DESIGN_SYSTEM.md` and `PROJECT_STATUS.md` before starting work.

## Identity

- Brand: **LANDWOVEN.** · Tagline: **Every Land Has a Story.**
- Volume 01: **Threads of the Peninsula**
  - 01 Penang: _The Streets of Memory_
  - 02 Perak: _The Echoes of Time_
  - 03 Kuala Lumpur: _Between Two Worlds_
- The experience is one **continuous, scroll-driven 3D camera journey** with no cuts between chapters.
- A **woven gold thread** is the visual motif connecting the UI, every scene and all three chapters.

## Stack

Node.js 24 LTS (`.nvmrc`) · npm (commit `package-lock.json`) · Vite · React 19 · TypeScript (strict) · Tailwind CSS v4 · Vitest + RTL · Playwright + axe

From Phase 2: three · @react-three/fiber v9 · @react-three/drei · gsap + ScrollTrigger. **Don't add these, or use them, before Phase 2.**

## Commands (from Phase 1)

- `npm run dev`: dev server
- `npm run tokens`: regenerate `src/styles/tokens.css` from `src/styles/tokens.ts` (the token source of truth; never edit the CSS by hand). `npm run tokens:check` verifies they're in sync. The generated `tokens.css` must be excluded from Prettier (`.prettierignore`, set up in Step 4).
- `npm run lint` / `npm run typecheck` / `npm run test` (Vitest, single run) / `npm run build`
- `npm run check`: runs six stages in order: `tokens:check`, `format:check`, `lint`, `typecheck`, `test` and `build`. **This must pass before you propose any commit.**
- `npm run test:e2e`: Playwright (Chromium) + axe against the production preview under `/landwoven/`. It builds first, unless `E2E_USE_EXISTING_BUILD=1` is set (CI does this, because `check` has already built `dist/`). Not part of `check`.

## Architecture rules

- One persistent `<Canvas>` (`src/scenes/Stage.tsx`) sits behind a semantic DOM story layer. All readable content lives in the DOM, and the Canvas is `aria-hidden`.
- From Phase 2, GSAP ScrollTrigger is the **only** source of scroll progress. It writes into `src/engine/scrollStore.ts` and replaces the Phase 1 IntersectionObserver in `src/app/useActiveChapter.ts` (hash handling stays). Read the store in `useFrame` imperatively, and never through `setState` per frame.
- Native scroll is preserved, so there's no scroll hijacking.
- Chapter content and camera keyframes live in typed config files under `src/content/`. Scenes are `React.lazy` and must dispose their resources on unmount.
- Respect the quality tier and the reduced-motion preference in every scene.
- Use design tokens only (`src/styles/tokens.css` / `tokens.ts`). No hard-coded colours.
- The site is served from the `/landwoven/` base path. Never hard-code root-relative URLs (`/assets/...`). Import assets through Vite, or build paths from `import.meta.env.BASE_URL`.
- The site must stay fully functional and readable without WebGL.
- Load fonts sparingly: Latin subset only, and only the styles in use.
- Mobile performance is a first-class target: stay within the budgets in `PROJECT_PLAN.md` §5 and keep the poster fallback working.
- All interactions must be keyboard- and screen-reader-accessible (WCAG 2.2 AA).
- Background audio is **off by default and never autoplays**. It's an optional Phase 6 enhancement that loads only after the user opts in.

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
