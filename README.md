# LANDWOVEN

> **Every Land Has a Story.**

A cinematic, scroll-driven storytelling website about Malaysia's cultural heritage, ancient landscapes and modern identity. It is a static, frontend-only site for GitHub Pages.

## Volume 01 — _Threads of the Peninsula_

1. **Penang** — The Streets of Memory
2. **Perak** — The Echoes of Time
3. **Kuala Lumpur** — Between Two Worlds

## Status

🟡 **Phase 1 (foundation) is complete locally; this is not a finished or production-ready site.** The responsive, accessible layout and story structure are in place, with provisional text. **The 3D journey is not built yet; it is planned for Phase 2.** Nothing has been deployed. See [PROJECT_STATUS.md](PROJECT_STATUS.md).

## Tech stack

React 19 · TypeScript 6 (strict) · Vite 8 · Tailwind CSS v4 · Vitest + React Testing Library · Playwright + axe-core · GitHub Actions. Fonts (Fraunces, Inter, JetBrains Mono) are self-hosted from Fontsource.

Planned for Phase 2: Three.js · React Three Fiber · Drei · GSAP ScrollTrigger.

## Getting started

Requires **Node.js 24** (see `.nvmrc`) and npm.

```bash
npm ci            # install exactly what package-lock.json records
npm run dev       # dev server at http://localhost:5173/landwoven/
```

| Command            | What it does                                                                                  |
| ------------------ | --------------------------------------------------------------------------------------------- |
| `npm run build`    | Production build to `dist/` (checks design tokens first)                                      |
| `npm run preview`  | Serve the production build locally                                                            |
| `npm run test`     | Unit and component tests (Vitest, single run); `npm run test:watch` to watch                  |
| `npm run test:e2e` | Browser tests and axe accessibility scans (Playwright, Chromium) against the production build |
| `npm run check`    | The pre-commit gate: `tokens:check`, `format:check`, `lint`, `typecheck`, `test` and `build`  |
| `npm run tokens`   | Regenerate `src/styles/tokens.css` from `src/styles/tokens.ts`                                |

For the first E2E run on a new machine, install the browser with `npx playwright install chromium`.

**Design tokens.** `src/styles/tokens.ts` is the single source of truth for colours, type, spacing and motion. `src/styles/tokens.css` is generated from it, so never edit it by hand. `npm run build` and `npm run check` fail if the generated file is stale.

**Base path.** The site is served from `/landwoven/`, the GitHub Pages project path. Set `VITE_BASE` to override it (for example `VITE_BASE=/` for a custom domain). In-page navigation uses fragment links (`#penang`), so it works under any base path.

**CI.** `.github/workflows/ci.yml` runs `npm ci`, `npm run check`, then the Playwright suite, reusing the `dist/` that `check` built. It hasn't run on GitHub yet because the repository has no remote.

## Documentation

- [PROJECT_PLAN.md](PROJECT_PLAN.md): architecture, sections, assets, performance, accessibility, phases, CI/CD
- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md): tokens, typography, motion, components, 3D art direction
- [PROJECT_STATUS.md](PROJECT_STATUS.md): progress, decisions, risks, Phase 2 handover
- [CLAUDE.md](CLAUDE.md): working conventions for AI-assisted development

## Licence

Code licence TBD. Third-party assets will be listed in `ASSETS_LICENSES.md` (from Phase 3).
