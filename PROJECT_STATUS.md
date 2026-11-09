# LANDWOVEN — Project Status

_Last updated: 2026-11-09_

## Current phase: **1 — Foundation** (in progress)

| #   | Phase                             | Branch                        | Status                                        |
| --- | --------------------------------- | ----------------------------- | --------------------------------------------- |
| 0   | Planning & repository setup       | `feat/phase-0-planning`       | 🟢 Complete (fast-forward merged into `main`) |
| 1   | Foundation                        | `feat/phase-1-foundation`     | 🟡 In progress (Step 1 of 10: docs)           |
| 2   | Cinematic hero & scroll engine    | `feat/phase-2-cinematic-hero` | ⚪ Not started                                |
| 3   | Penang — The Streets of Memory    | `feat/phase-3-penang`         | ⚪ Not started                                |
| 4   | Perak — The Echoes of Time        | `feat/phase-4-perak`          | ⚪ Not started                                |
| 5   | Kuala Lumpur — Between Two Worlds | `feat/phase-5-kuala-lumpur`   | ⚪ Not started                                |
| 6   | Polish, a11y, perf, deploy        | `feat/phase-6-polish`         | ⚪ Not started                                |

## Phase 0 log: complete (2026-11-09)

**Done**

- Inspected the project. It contained only `prompt.txt` and had no git repository.
- Toolchain: Node v24.13.0, npm 11.6.2, git 2.52.0, Windows 11. The `gh` CLI is **not installed**.
- Ran `git init -b main` locally. No remote is configured.
- Added `.gitignore`, `.gitattributes`, `README.md`, `CLAUDE.md`, `PROJECT_PLAN.md`, `DESIGN_SYSTEM.md` and `PROJECT_STATUS.md`. `prompt.txt` stays local and git-ignored.
- Final documentation review: brand identity, chapter titles, the continuous camera journey, the thread motif, accessibility, mobile and audio rules are now consistent across `PROJECT_PLAN.md`, `DESIGN_SYSTEM.md` and `CLAUDE.md`.

**Commits (approved)**

| Hash          | Branch                  | Message                                                  |
| ------------- | ----------------------- | -------------------------------------------------------- |
| `125a2c1`     | `main`                  | `chore: initialize repository`                           |
| `3ad0cf2`     | `feat/phase-0-planning` | `docs: establish project architecture and design system` |
| (this commit) | `feat/phase-0-planning` | `docs: close phase 0 and align project documentation`    |

**Verification**

- No dependencies installed, and there's no `package.json` yet, so there's nothing to lint, test or build in this phase.
- The working tree was clean before each commit. No remote, nothing pushed, nothing deployed.

## Decisions log

| Date       | Decision                                                                                                       |
| ---------- | -------------------------------------------------------------------------------------------------------------- |
| 2026-11-09 | Stack: Vite + React + TS, three/R3F/drei, GSAP ScrollTrigger, Tailwind v4, npm                                 |
| 2026-11-09 | React 19 (approved); React Three Fiber v9 + drei + GSAP installed in Phase 2                                   |
| 2026-11-09 | Node.js 24 LTS via `.nvmrc` (`24`) and `engines` `>=24 <25`; npm with `package-lock.json` committed (approved) |
| 2026-11-09 | One persistent Canvas plus a semantic DOM story layer; no router (hash anchors)                                |
| 2026-11-09 | Assets are procedural first with a few Blender hero props; no paid AI generation                               |
| 2026-11-09 | The deploy workflow starts as manual (`workflow_dispatch`) only                                                |
| 2026-11-09 | GitHub repository name: `landwoven` (approved)                                                                 |
| 2026-11-09 | Branding: `LANDWOVEN.` · Tagline: `Every Land Has a Story.` · Volume 01: `Threads of the Peninsula`            |
| 2026-11-09 | Background audio: disabled by default, never autoplays; an optional Phase 6 enhancement                        |
| 2026-11-09 | `prompt.txt` stays local and git-ignored                                                                       |

## Open questions

- Author name and portfolio links: placeholders until the user provides them.

## Risks

| Risk                                        | Mitigation                                                     |
| ------------------------------------------- | -------------------------------------------------------------- |
| 3D performance on low-end mobile            | Quality tiers, budgets, poster fallback                        |
| Scope creep in the scenes                   | Per-chapter budgets and exit criteria                          |
| Cultural misrepresentation                  | Stylised depictions, factual captions, sources in the colophon |
| Trademarked landmarks (e.g. the KL skyline) | Generic stylised tower forms                                   |
| `gh` CLI missing                            | Manual repo creation via the web UI when approved              |
