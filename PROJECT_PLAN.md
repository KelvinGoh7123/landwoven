# LANDWOVEN — Project Plan

> **Every Land Has a Story.**
> Volume 01 — _Threads of the Peninsula_

An immersive, cinematic, scroll-driven 3D storytelling site exploring Malaysia's cultural heritage, ancient landscapes and modern identity. Frontend-only and hosted free on GitHub Pages.

| Chapter | Place        | Title                 |
| ------- | ------------ | --------------------- |
| 01      | Penang       | The Streets of Memory |
| 02      | Perak        | The Echoes of Time    |
| 03      | Kuala Lumpur | Between Two Worlds    |

See also: [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) · [PROJECT_STATUS.md](PROJECT_STATUS.md) · [CLAUDE.md](CLAUDE.md)

---

## 1. Architecture

### 1.1 Stack

| Concern           | Choice                                                                                   | Notes                                                                                                                                                                                              |
| ----------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Build             | Vite                                                                                     | Fast dev server, code-splitting, `base` set for GitHub Pages                                                                                                                                       |
| Runtime / tooling | Node.js 24 LTS + npm                                                                     | `.nvmrc` = `24`; `package.json` `engines.node` = `>=24 <25`; `package-lock.json` committed; CI uses `npm ci`                                                                                       |
| UI                | React 19 + TypeScript (strict)                                                           | `noUncheckedIndexedAccess` on                                                                                                                                                                      |
| 3D                | three, @react-three/fiber **v9**, @react-three/drei (the release compatible with R3F v9) | One persistent `<Canvas>`. Installed in **Phase 2**, not Phase 1                                                                                                                                   |
| Motion            | gsap + ScrollTrigger                                                                     | The only source of scroll progress                                                                                                                                                                 |
| Styling           | Tailwind CSS v4                                                                          | Theme driven by CSS-variable tokens (`@theme`)                                                                                                                                                     |
| Fonts             | `@fontsource-variable/*`                                                                 | Self-hosted, OFL, no third-party requests. Import only the Latin subset and only the needed styles (Fraunces normal and italic; Inter and JetBrains Mono normal), never every weight or style file |
| Unit tests        | Vitest + React Testing Library (jsdom)                                                   |                                                                                                                                                                                                    |
| E2E tests         | Playwright (Chromium) + `@axe-core/playwright`                                           |                                                                                                                                                                                                    |
| Lint/format       | ESLint (typescript-eslint, react-hooks) + Prettier                                       |                                                                                                                                                                                                    |
| CI/CD             | GitHub Actions → GitHub Pages                                                            | Deploy is gated on manual approval                                                                                                                                                                 |

**Dependency policy:** add a package only when a phase needs it. Prefer the platform and small in-house code (for example, a `useSyncExternalStore` store instead of zustand). Every new runtime dependency is justified in the phase report.

### 1.2 Runtime model: one Canvas plus a DOM story layer

```
┌──────────────────────────── viewport ─────────────────────────────┐
│  <Stage> fixed, aria-hidden  ← R3F Canvas (z-0)                   │
│     CameraRig ← reads scrollStore every frame (useFrame)          │
│     <ActiveScenes> ← lazy: current chapter ± 1 neighbour          │
│                                                                   │
│  <main> normal document flow (z-10)                               │
│     <section id="hero">          ScrollTrigger → scrollStore      │
│     <section id="penang">        ScrollTrigger → scrollStore      │
│     <section id="perak">         ScrollTrigger → scrollStore      │
│     <section id="kuala-lumpur">  ScrollTrigger → scrollStore      │
│     <section id="epilogue">                                       │
│  <ChapterRail>, <Header>, toggles (z-20)                          │
└───────────────────────────────────────────────────────────────────┘
```

- **Native scroll is preserved.** ScrollTrigger only _reads_ scroll position; there is no scroll hijacking.
- **`scrollStore`** is a tiny external store holding `{ activeChapter, chapterProgress, globalProgress, beatIndex }`. React DOM subscribes with `useSyncExternalStore`, and the Canvas reads it imperatively inside `useFrame`, so there are no React re-renders per frame.
- **CameraRig** turns each chapter's `cameraKeyframes` into a `CatmullRomCurve3` for position and a second curve for the look-at target. It samples them by eased progress and damps toward the target (`maath/easing`, declared as a direct dependency rather than relied on transitively through drei). The chapter boundaries share keyframes, so the camera flight is continuous with no cuts.
- **Scene lifecycle:** each chapter scene is a `React.lazy` module. `ActiveScenes` mounts the current chapter and its nearest neighbour, and unmounting disposes geometries, materials and textures. The next chapter preloads at about 70% progress through the current one.
- **Quality tiers** (`low | standard | high`, in `engine/quality.ts`) set the DPR cap (low 1.0 / standard 1.25 / high 1.25) and the procedural geometry and surface detail of the thread, knots, arcade and chapter environments. `high` is the full detail: it shares the standard tier's DPR cap since Phase 6I.1 (lowered from 1.5, see `PROJECT_STATUS.md`) but keeps greater geometry and surface detail. Every tier renders the same cinematic lighting; only the faint rim is limited to standard and high. Environmental motion (Phase 6I.4, DESIGN_SYSTEM.md §9.5: Penang's light passage, Perak's mist opening, Kuala Lumpur's river highlight and, since Phase 7C, its scroll-driven nightfall in place of the awakening) runs on standard and high only; the low tier and reduced motion show the settled scenes, and nothing renders once a scene is still. The tier is chosen once per visit and deterministically, only after WebGL 2 is confirmed (three.js r187 requires it; WebGL 1-only and no-WebGL browsers get the static fallback and never download the 3D chunk). Rules: Data Saver, ≤ 2 CPU cores or ≤ 2 GB memory → `low`; ≥ 8 cores **and** ≥ 8 GB reported memory → `high`; everything else, including unknown hints, → `standard` (the safe default). Viewport size is not used. `?quality=low|standard|high` overrides the choice for development and testing (read-only, no UI, and it can't force rendering without WebGL 2). The reduced-motion preference is independent of the tier. Automatic runtime adaptation (for example drei `<PerformanceMonitor>`) is a possible later enhancement, not a current feature or requirement.
- _As implemented (Phase 7A):_ the camera samples **journey keyframes** (`engine/cameraJourney.ts`): each chapter's primary pose, held at its milestone (the section middle unless stated), and optional `stations` held when the reading line reaches a named story element, with a fallback position until measured. The current journey has one station per chapter, so the camera is unchanged. Reduced motion and the low tier (`cameraTravel: false`) hold primary viewpoints only. **Chapter preparation** (`scenes/chapterPreparation.ts`) compiles one not-yet-drawn chapter's shader programs at a time with `compileAsync` in idle time, never during the hero opening or a handover, never rendering, and not on the low tier (`prepareChapters: false`); a chapter reached first (a deep link, a very early scroll) still compiles on arrival.
- _As implemented (Phase 7B):_ Penang has two stations after its arrival pose, anchored to `penang-passage` (0.7) and `penang-features-heading`. A text-free passage (`round(80svh, 1px)`, `round(60svh, 1px)` below 64rem) exists only while the camera travels (`data-camera-travel`). The last station's opt-in `rejoin` blends its exit into the flight the arrival pose would have taken, so from Perak's top the camera is exactly the established trajectory. When travel switches on or off, `app/cameraTravel.ts` keeps the story block at the reading line in place.
- _As implemented (Phase 7D):_ Perak has one station after its arrival pose, anchored to `perak-passage` (0.75). That passage is a short text-free reveal placed among the beats, before Beat 03 (`passage: { before }` in `story.ts`; `round(50svh, 1px)`, `round(40svh, 1px)` below 64rem), present only while the camera travels and adding exactly its own height. The station rejoins the flight to Kuala Lumpur, exact from Kuala Lumpur's start. `app/cameraTravel.ts` treats each beat as its own anchor block when travel switches.
- _As implemented (Phase 7C):_ Kuala Lumpur has two stations after its arrival pose, anchored to `kuala-lumpur-passage` (0.7) and `kuala-lumpur-features-heading`, with its own passage of the same size; its last station rejoins the flight to the epilogue, exact from the epilogue's start. A rejoining last station keeps its own exit waypoint. Kuala Lumpur's nightfall is a pure function of camera progress (`klNightfall`), passed to the city material through the existing environmental-motion uniform; there is no timer.
- **No router.** It's one page with hash anchors (`#penang`, `#perak`, `#kuala-lumpur`), which avoids SPA 404 handling on GitHub Pages. In Phase 1 the active chapter is read from the hash and the scroll position and the URL is never rewritten; syncing the hash with `history.replaceState` is planned for Phase 2.

### 1.3 Data-driven content

Each chapter is a typed config, and both the DOM and the scene read from it:

```ts
interface Chapter {
  id: 'penang' | 'perak' | 'kuala-lumpur';
  number: string; // "01"
  place: string; // "Penang"
  title: string; // "The Streets of Memory"
  palette: ChapterPalette; // tokens mirrored for three.js
  beats: Beat[]; // story text blocks, each mapped to a progress range
  cameraKeyframes: CameraKeyframe[]; // { at: 0..1, position, target, fov? }
  hotspots: Hotspot[]; // 3D anchor + DOM twin (label, caption, beatId)
  poster: string; // static fallback image
}
```

### 1.4 Folder layout

Planned layout. Phase 1 built the parts not marked _(Phase 2+)_; `App.tsx` lives at `src/App.tsx`.

```
src/
  App.tsx         page shell (skip link, header, rail, Stage, story, footer)
  app/            MotionPreference.tsx, useActiveChapter.ts; Quality and Sound providers (Phase 2+)
  content/        volume01.ts (chapter identity), story.ts (chapter copy);
                  per-chapter configs with beats/camera keyframes (Phase 2+)
  engine/         (Phase 2+) scrollStore.ts, useChapterProgress.ts, cameraPath.ts,
                  CameraRig.tsx, quality.ts, preload.ts
  scenes/         Stage.tsx (Phase 1: empty fixed placeholder); ActiveScenes.tsx,
                  shared/, hero/, penang/, perak/, kualaLumpur/, epilogue/ (Phase 2+)
  components/     ui/ (MotionToggle, Wordmark)
                  layout/ (Header, ChapterRail, ChapterLink, Footer, SkipLink)
                  story/ (Hero, ChapterSection, ChapterTitle, Beat, RichText, Epilogue);
                  Caption, HotspotList, Preloader (Phase 2+)
  styles/         tokens.ts (source of truth) → tokens.css (generated), globals.css,
                  layout.css, fonts.css, contrast.test.ts
  lib/            contrast.ts, hashNavigation.ts, storage.ts; math, dispose, webgl (Phase 2+)
  test/           setup.ts, matchMedia.ts
public/
  assets/models/      *.glb (meshopt-compressed)
  assets/textures/    *.ktx2 / *.webp
  assets/posters/     per-chapter fallback stills
  assets/audio/       optional CC0 ambience
assets-src/       Blender sources and raw exports (not served)
e2e/              Playwright specs (journeys, axe) + shared fixtures
.github/workflows/ ci.yml, deploy.yml
```

---

## 2. Design system

The full specification is in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).

---

## 3. Sections and interactions

### 3.0 Preloader / threshold

- A single gold thread draws across a paper-coloured screen. Its length tracks real loading progress from drei `useProgress` for the hero assets only.
- The text reads "LANDWOVEN. Every Land Has a Story." The visitor begins by scrolling, pressing **Enter** or using the **Begin** button, and the thread then pulls taut and leads into the hero.
- If loading takes more than 8s, a "Continue without 3D" option appears.

### 3.1 Hero: Volume 01, _Threads of the Peninsula_

- The thread loops and weaves (a songket-like over-and-under pattern) into a stylised outline of Peninsular Malaysia, while the camera pulls back from macro to an atlas view.
- Three glowing knots mark Penang, Perak and Kuala Lumpur. Each knot is a link: hover or focus shows the chapter title, and click or Enter jumps to the chapter.
- The display type is very large serif ("Threads of the Peninsula"), with a mono caption giving the coordinates.
- _As implemented (Phase 6):_ the hero is the editorial opening "The First Thread" (DESIGN_SYSTEM.md §10.2), whose woven SVG braid continues into the 3D thread on desktop as the signature opening "Living Thread" (§10.2.2, Phase 6I.2), with demand rendering and the DPR caps unchanged.

### 3.2 Chapter 01: Penang, _The Streets of Memory_

- **Scene:** a George Town shophouse street at dusk, with parametric shophouse rows (pastel façades, timber shutters, clay roof tiles), a covered five-foot way, swaying lanterns, mural-style wall planes, and a clan jetty on stilts over the water.
- **Beats:**
  1. _Arrival by sea._ The camera comes in low over the water toward the jetty.
  2. _The five-foot way._ It tracks through the arcade with lantern light.
  3. _The clan jetties._ It drifts along the planks between stilt houses.
  4. _Memory on the walls._ It slows past mural planes and rises to the rooftops.
- **Interactions:** hotspots on a façade detail, a jetty house and a mural. Hover, focus or tap opens a numbered caption. Lanterns respond to pointer movement with a gentle sway.
- _As implemented (Phase 6I.3):_ the shophouses vary along the street (restrained pastels, three shutter colours, parapet, plain and pilaster fronts, fanlight vents), so neighbouring units always differ, and an integrated road with kerbside drains runs between the rows (DESIGN_SYSTEM.md §9.4).
- _As implemented (Phase 8A):_ the real five-foot-way photograph (Plate 01·2) beside the four beats in a portrait exhibit, after the 3D five-foot way, with one optional "Look closer" naming five visible features (DESIGN_SYSTEM.md, Documentary exhibits).
- _As implemented (Phase 7B + 7B.1):_ an immersive camera journey (the architectural arrival, a kerb-level passage down the colonnade, a five-foot-way heritage detail, and an exit that rejoins the established flight to Perak) and a refined street (deeper five-foot way, beams and joists, reveals, lamplit transoms, granite kerbs), still four draw calls (DESIGN_SYSTEM.md §9.7). Lanterns, murals and the jetty are not modelled.
- _As implemented (Phase 8C.2.4B, Direction B):_ the enlarged Armenian Street shophouse photograph as the full-width cinematic Plate 01·1 between Beats 01 and 02 (the small opening plate removed), the five-foot way unchanged as Plate 01·2 beside Beat 02, and the Lim Jetty panorama as Plate 01·3 beside Beat 03 (DESIGN_SYSTEM.md §7.3). The jetty is still not modelled in 3D.

### 3.3 Chapter 02: Perak, _The Echoes of Time_

- **Setting:** the Lenggong Valley, inscribed by UNESCO in 2012 as the Archaeological Heritage of the Lenggong Valley. The chapter's themes are the ancient landscape, prehistoric human activity, archaeological discovery, the limestone and its caves in their geological setting, and heritage conservation. The earlier Kinta Valley concept is superseded (see §8).
- **Scene (Step 4.1, implemented):** a stylised valley blockout, not a reconstruction of the valley or of any site. The Perak River runs as a narrow ribbon beside the thread across a broad valley floor, enclosed by layered, forested granite ranges and lower foothills, with four steep-walled, round-topped limestone towers. It fades in after the Penang street and out before Kuala Lumpur, and every quality tier shows the same forms. No caves, artefacts, excavations or people are depicted.
- **Implemented (Steps 4.2–4.4):**
  - **Step 4.2, materials and geological detail:** bare limestone walls and forested tops kept distinct from the granite ranges under forest; procedural weathering and faceting; a quiet river surface.
  - **Step 4.3, atmosphere and visual depth:** shader-based atmospheric perspective graded in the landscape shader (no volumetric fog, mist geometry, extra lights or passes), within the existing camera choreography. Low: a basic directional grade (warm key against cool forest shade) and a lightweight distance haze. Standard: adds valley-floor shading. High: adds elevation-sensitive haze that settles in the valley. Every tier keeps the Perak frame at six draw calls.
  - **Step 4.4, archaeological storytelling and accessible interaction:** the final, sourced beats below, and three HTML discoveries (keyboard- and screen-reader-accessible, like Penang's hotspots) on the stone-tool workshops, Perak Man and the valley's protection. Each says it lies beyond the scene, so they carry no 3D highlight. The chapter is no longer `provisional`.
- **Status:** the Phase 4 completion cleanup is finished and Phase 4 is merged into the local `main`. The dedicated Penang and Perak fallback posters, further visual refinement of the landscape and real-device performance measurement are deferred to Phase 6.
- **Beats (final, sourced from UNESCO and the Department of National Heritage Malaysia):**
  1. _A valley through time._ The record reaches back about 1.83 million years, through the Palaeolithic, Neolithic and Metal ages.
  2. _Traces in stone._ Stone-tool workshops by an ancient lake and on river gravels: Bukit Bunuh and Kota Tampan.
  3. _Beneath the limestone._ Cave burials in Bukit Kepala Gajah and Perak Man at Gua Gunung Runtuh, marked as lying beyond the view.
  4. _A landscape of memory._ The 2012 UNESCO inscription and the sites' management.
- **Interactions:** the Step 4.4 discoveries (above). A pointer-stirred mist was an optional Step 4.3 idea and was not built.
- _As implemented (Phase 6I.3):_ ten irregular limestone formations (erosion, ledges, forested skirts, a secondary formation beside the largest) on an efficient, tiered valley floor (DESIGN_SYSTEM.md §9.4).
- _As implemented (Phase 8C.2.1):_ seven deterministic limestone massifs in near, middle and distant layers replace the towers, with greyer matte limestone, grounded talus and forested crowns; the arrival and Camera B were adjusted within the unchanged reveal (DESIGN_SYSTEM.md §9.11).
- _As implemented (Phase 7D, proof of concept):_ taller, varied limestone towers with a darker, matte, bedded material; a low valley-floor camera view reached in a short text-free reveal before Beat 03; the unchanged arrival; and an exit rejoining the flight to Kuala Lumpur (DESIGN_SYSTEM.md §9.9). The open-air Kota Tampan interpretation was not built.

### 3.4 Chapter 03: Kuala Lumpur, _Between Two Worlds_

- **Setting:** Kampung Baru, a Malay urban village in central Kuala Lumpur, framed by the city's surrounding high-rises. The chapter's themes are living Malay urban heritage, traditional and modernised vernacular houses, contrasting architectural scales, the coexistence of low-rise community space with dense high-rise development, and continuity of identity in a changing city. It presents the neighbourhood as living, neither abandoned nor frozen in time. The earlier concept (river confluence, colonial-Moorish arcades and domes, and a night ascent) is superseded (see §8).
- **Scene (Step 5.1, implemented and committed locally):** a stylised Kampung Baru streetscape blockout, not a reconstruction of the neighbourhood or of any building. Eight Malay houses (long and hipped roofs, some raised on posts and some with enclosed ground floors, verandas) sit with trees and lanes just beyond the knot, and eleven generic towers rise behind them. It fades in after the Perak valley and out before the epilogue, and every quality tier shows the same forms. The KL camera pitch stays at 0.46: on desktop the towers deliberately run past the top of the frame (accepted), while mobile frames the complete skyline.
- **Implemented (Steps 5.2–5.4, committed locally):**
  - **Step 5.2, materials:** procedural materials for the vernacular houses (timber boards and posts, clay-tile and corrugated-metal roofs, plastered modernised ground floors) and the contemporary high-rises (glazing with concrete frames, slabs and fins), from the existing KL palette, in one material with no extra draw calls.
  - **Step 5.3, lighting and depth:** restrained cinematic lighting graded in the city shader, with no extra lights or passes: a low, warm late-afternoon key on the village, cooler towers, and distance haze over the far skyline, within the existing camera choreography.
  - **Step 5.4, heritage storytelling and accessible interaction:** the final, sourced beats below and three HTML discoveries, keyboard- and screen-reader-accessible like Perak's. They do not imply that any procedural house or tower represents a specific real building or location.
  - **Cross-browser viewport correction (review fix):** opening a discovery that closes an earlier chapter's panel keeps the activated button in place, including in browsers without native scroll anchoring. It is covered by a separate Playwright WebKit regression suite (`npm run test:e2e:webkit`).
  - The chapter is no longer `provisional`.
- **Remaining:** the local merge into `main`, pending approval (the completion cleanup is committed locally). Real Safari testing, real-device performance measurement and fallback posters are Phase 6 or pre-publication work.
- **Beats (final, aligned with Kampung Baru; sourced in `story.ts`):**
  1. _A village in the city._ Kampung Baru, the "new village", reserved for Malays at the turn of the twentieth century and now among the city's oldest surviving Malay urban villages.
  2. _Houses that change._ Malay houses from the 1900s, their roofs, walls and pillars modernised into forms between the traditional and the modern.
  3. _A rising skyline._ The surrounding towers, and streets where the village roofline still leads or new development dominates.
  4. _Between two worlds._ A living cultural landscape rather than a static heritage site, its future shared by residents, planners and the city.
- **Interactions:** the Step 5.4 discoveries: houses that evolve, a village among towers, and keeping a living heritage.
- **IP note:** the towers are **generic stylised forms**, not replicas of trademarked buildings (no Petronas Towers or Merdeka 118), and the scene shows no signage, sacred buildings or culturally specific ornament.
- _As implemented (Phase 6I.3):_ a lower, city-facing desktop arrival; twelve composed generic towers with restrained lit windows; refined kampung houses; a river between the kampung and the towers; and five coconut palms (DESIGN_SYSTEM.md §9.4). The 1024–1280px overlap with the text and rail is deferred to Phase 6I.5.
- _As implemented (Phase 7C):_ an immersive camera journey (the unchanged dusk arrival, a village-level view across the kampung roofs toward the skyline, a raised skyline view held through the discoveries, and an exit that rejoins the established flight to the epilogue) with a scroll-driven, reversible nightfall in place of the timed awakening (DESIGN_SYSTEM.md §9.8).
- _As implemented (Phase 8C.2.5):_ the 2023 village-and-skyline photograph (Plate 03·2) enlarged into its own framed cinematic window between Beat 03 "A rising skyline" and Beat 04 "Between two worlds" (about 66vw, 2:1 desktop and 4:3 phone crops, on the opaque chapter-colour band against the unchanged nightfall); the traditional-house exhibit (Plate 03·1), camera journey and discoveries unchanged (DESIGN_SYSTEM.md §7.4). The 3D skyline and houses are unchanged.
- _As implemented (Phase 8A; Plate 03·2's placement superseded by Phase 8C.2.5):_ the 2023 village-and-skyline photograph as Plate 03·2, a panorama beside Beats 03 and 04 (15:8 on desktop, 4:3 on phones); the 2010 house is the epilogue memory.
- _Phase 6I.5:_ the rail overlap is gone with the desktop rail; the text-column overlap at 1024–1280px remains, deferred to an aspect-banded KL camera keyframe (a KL-only lens shift would clip the knot).

### 3.5 Epilogue / colophon

- The three chapter threads (indigo, jade and tungsten) braid into a single gold cord.
- _Historical (the original plan):_ It shows credits, sources consulted, asset licences (linked to `ASSETS_LICENSES.md`), the tech stack, "Volume 02 — coming", contact and portfolio links, and a back-to-top link.
- **Current (Phase 8D.1D.2, `24fc3e2`):** the colophon is **the Living Archive** (Collector's Edition) and the footer is the branded back cover; see `DESIGN_SYSTEM.md` §10.14. No owner details are invented, and "Volume 02" is not announced.

### 3.6 Persistent UI

- **Header:** the wordmark (which links to the top) and a menu with the chapter list, about and colophon.
- **ChapterRail:** a vertical rail on desktop and a bottom progress bar on mobile. It shows the chapter numerals with an active fill, uses `<nav aria-label="Chapters">` with `aria-current="step"`, and is fully keyboard-operable.
  - _As implemented (Phase 6I.5):_ the desktop vertical rail is retired. From 64rem the Header's chapter list is the single chapter navigation; below 64rem the bottom bar is (DESIGN_SYSTEM.md §11).
- **Toggles:** Sound (off by default) and Motion (reduced or full, which starts from the OS preference).
- **SkipLink** to the main content.

---

## 4. Asset creation strategy

**Principles:** the assets are original, small on the wire, licences are recorded, and nothing is generated with paid AI.

1. **Procedural first.** Most geometry is generated in code:
   - Shophouses come from a parametric module (bays, shutters, pilasters, roof) and are instanced along the street.
   - Karst comes from noise-displaced, tapered cylinders, merged per tower.
   - Towers come from instanced extrusions with a shader for window grids (emissive mask, randomised by seed).
   - The thread is a `TubeGeometry` along a curve, or a `MeshLine`-style shader line, with an animated draw range.
   - Water uses a lightweight custom shader with normal-noise ripples and fake reflections.
2. **Blender hero props** (free tooling) are made only where procedural modelling falls short: the clan-jetty house and the arcade module (the Perak valley is fully procedural). They're modelled low-poly with baked AO, and the source files live in `assets-src/`.
3. **Optimisation pipeline:** `@gltf-transform/cli` is a dev dependency added only in the phase that first needs it. Each model goes through `dedup → weld → simplify → meshopt`, and textures become KTX2 or WebP. **Budget per chapter is 500 KB or less of compressed assets.**
4. **Textures:** procedural shader noise is preferred. Bitmaps come only from CC0 sources (Poly Haven, ambientCG) and are logged in `ASSETS_LICENSES.md` with source URL, author and licence.
5. **Posters:** fallback stills are rendered from our own scenes, exported as AVIF and WebP, and used for the no-WebGL and reduced-data paths and for OG images.
6. **Audio (optional, Phase 6):** CC0 ambience such as harbour, rain or city hum. It loads only after the user opts in, under 300 KB per loop.
7. **scroll-world skill:** this is a **concept reference only** (a continuous camera flight that moves from outside a scene into its interior). **No Higgsfield or Monid calls and no paid generation of any kind** without explicit approval.
8. **Cultural care:** depictions are stylised interpretations. Captions are factual and respectful, religious sites are not shown in ways that could misrepresent them, and the colophon lists the sources consulted.

---

## 5. Performance and accessibility

### 5.1 Performance budgets

| Metric                     | Budget                                                                                                                                                                                                                                                                                                                                        |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Initial JS (gzipped)       | ≤ 250 KB (app plus React; three/R3F/drei in a separate vendor chunk loaded in parallel)                                                                                                                                                                                                                                                       |
| Per-chapter scene chunk    | ≤ 60 KB JS + ≤ 500 KB assets                                                                                                                                                                                                                                                                                                                  |
| LCP (mid-range mobile, 4G) | < 2.5 s (the LCP element is DOM text, not the Canvas)                                                                                                                                                                                                                                                                                         |
| CLS                        | < 0.05                                                                                                                                                                                                                                                                                                                                        |
| Frame rate                 | 60 fps desktop, ≥ 30 fps mid-range mobile                                                                                                                                                                                                                                                                                                     |
| Draw calls per scene       | ≤ 150 on high, ≤ 60 on low                                                                                                                                                                                                                                                                                                                    |
| Kuala Lumpur city geometry | ≤ 6,000 / 10,000 / 14,000 triangles (low / standard / high); maximums, not targets; the whole merged city geometry, ground included (approved Phase 8C.3A). Preferred working ceilings 5,000 / 8,500 / 12,000 (introduced Phase 8C.3C; design recommendations that do not replace the maximums). Measured after 8C.3C: 4,357 / 8,297 / 11,893 |

### 5.2 Techniques

- Instancing and merged static geometry, with shared materials.
- `dpr` capped by tier (low 1, standard 1.25, high 1.25; high was 1.5 until Phase 6I.1, lowered because the cinematic lighting's fill cost left no frame headroom on an integrated GPU, at a marginal loss of sharpness on the finest lines). `high` keeps greater geometry and surface detail than `standard`. Lower tiers reduce procedural geometry detail, never parts of the scene. If later chapters add shadows or effects, they are gated by tier (for example, real-time shadows only on high).
- Post-processing is limited to a single grain and vignette pass, disabled on low.
- Disposal on unmount (`lib/dispose.ts`). Rendering pauses when the tab is hidden and when the Canvas is fully covered (the colophon).
- Preload the next chapter at about 70% progress. Fonts use `font-display: swap`, and the display font gets a preload hint.
- **Tooling:** `r3f-perf` in dev only (a lazy import behind `import.meta.env.DEV`), a bundle-size check in CI (`vite build`, then a size script), and a manual Lighthouse run at the end of each phase, with results logged in PROJECT_STATUS.md.

### 5.3 Accessibility (target WCAG 2.2 AA)

- **Semantic DOM first.** All story text, headings and navigation live in the DOM. The Canvas is `aria-hidden="true"` and `tabIndex={-1}`.
- **Hotspots** each have a focusable DOM twin (a `<button>` in a visually aligned list) with an accessible name and description.
- **Reduced motion** is `prefers-reduced-motion` plus a manual toggle saved in `localStorage` (wrapped in try/catch). It replaces scroll-scrubbed camera flight with static, art-directed keyframes per beat and opacity crossfades, and removes parallax, lantern sway, auto-motion and the preloader animation.
- **No-WebGL / failure fallback** uses static posters with the same text layer, triggered by a WebGL2 check, a context-loss handler or a user choice. _Current state:_ the functional fallback is a static woven-thread SVG behind the full HTML story (navigation and heritage content included). The dedicated per-chapter posters, for Penang and Perak (originally planned for Phases 3 and 4), are deferred to Phase 6 and must be revisited before production launch.
- **Keyboard:** logical tab order, visible `:focus-visible` rings (a gold 2px outline with offset), arrow-key support inside the ChapterRail, and Escape closes the menu.
- **Contrast:** every text and background token pair meets AA, enforced by a unit test.
- Touch targets are 44×44px or larger. No information is conveyed by colour alone. Audio is never autoplayed.
- Language is `lang="en"`, with `lang="ms"` on Malay terms (for example _kaki lima_).

---

## 6. Development phases

Each phase runs on its own branch. At the end of each phase I report: **(1)** the features implemented, **(2)** the files changed, **(3)** the verification results that actually ran, **(4)** risks, and **(5)** the proposed next step. Then I **wait for approval** before any commit, merge, push or deploy.

| #   | Branch                        | Scope                                                                                                                                                                                                                                                                                                                                          | Exit criteria                                                                             |
| --- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 0   | `feat/phase-0-planning`       | Git init, `.gitignore`, `.gitattributes`, README, CLAUDE.md, PROJECT_PLAN, DESIGN_SYSTEM, PROJECT_STATUS                                                                                                                                                                                                                                       | Docs reviewed and approved                                                                |
| 1   | `feat/phase-1-foundation`     | Docs updated for React 19 and Node 24, Vite + React 19 + TS scaffold, Tailwind with tokens, fonts, ESLint/Prettier, Vitest/RTL, Playwright, `ci.yml`, layout shell (Header, ChapterRail, SkipLink, sections with placeholder content), MotionPreference provider, an empty `<Stage>` placeholder (a plain `div`; no three.js, R3F or GSAP yet) | lint, typecheck, test, build and e2e all green; layout responsive at 360/768/1440         |
| 2   | `feat/phase-2-cinematic-hero` | Install three, R3F v9, drei, gsap and maath; scrollStore, ScrollTrigger wiring, cameraPath and CameraRig, quality tiers, Preloader, hero thread-to-peninsula scene, knot navigation                                                                                                                                                            | Smooth scrubbed camera; reduced-motion path; unit tests for the engine                    |
| 3   | `feat/phase-3-penang`         | Penang scene, beats, hotspots, palette swap (poster deferred to Phase 6)                                                                                                                                                                                                                                                                       | Scene within budget; hotspots reachable by keyboard                                       |
| 4   | `feat/phase-4-perak`          | Lenggong valley blockout (4.1), limestone and granite materials (4.2), atmosphere and depth (4.3), sourced archaeological beats and accessible discoveries (4.4) (poster deferred to Phase 6)                                                                                                                                                  | Within budget; haze adds no draw call; sourced content; discoveries reachable by keyboard |
| 5   | `feat/phase-5-kuala-lumpur`   | Kampung Baru village and skyline blockout (5.1), vernacular and high-rise materials (5.2), urban lighting and depth (5.3), sourced heritage beats and accessible discoveries (5.4), epilogue braid                                                                                                                                             | Within budget; continuous flight across all chapters                                      |
| 6   | `feat/phase-6-polish`         | Perf pass, axe and manual a11y audit, no-WebGL fallback including the Penang and Perak posters (deferred from Phases 3 and 4), audio, OG and meta, `deploy.yml`, README finalised                                                                                                                                                              | Lighthouse targets met; deploy workflow ready (run only with approval)                    |

### 6.1 Phase 7 direction (approved 2026-11-23)

Approved as a direction; each step needs its own approval. **7A is complete** (merged locally at `38d1563`) **7B is complete** with the 7B.1 premium environment refinement (merged locally at `a7e23eb`) **7C is complete** (merged locally at `e74396f`) and **7D is complete as a proof-of-concept milestone** (merged locally at `ba8c044`); later steps are not started. Details: `PROJECT_STATUS.md`, "Approved future direction: Phase 7".

- **Scope B: Extended Thread Route:** the camera travels along the gold thread through more than one position per chapter.
- **7A (first, complete):** the cold shader-compilation investigation and idle-time chapter preparation, accessibility-test stabilisation and a backward-compatible multi-position camera foundation (`PROJECT_STATUS.md`, Phase 7 log).
- **7B (complete):** a Penang-only travelling-camera prototype, with stable story anchors, portrait stations and unchanged handover timing, plus the 7B.1 architectural and material refinement (`PROJECT_STATUS.md`, Phase 7 log, including its accepted limitations).
- **7C (complete):** the Kuala Lumpur immersive journey (village-level and raised skyline stations, an exit rejoining the epilogue flight) with a scroll-driven, reversible dusk-to-night treatment; epilogue timing unchanged (`PROJECT_STATUS.md`, Phase 7 log, including its accepted limitations).
- **7D (complete, proof of concept):** the Perak geological landscape (taller, varied limestone with a darker matte material; a low valley-floor station reached in a short text-free reveal before Beat 03; the unchanged arrival; an exit rejoining the flight to Kuala Lumpur), with no speculative reconstruction (`PROJECT_STATUS.md`, Phase 7 log, including its accepted limitations).
- **Phase 8A (complete): Documentary Storytelling & Interactive Editorial Experience,** merged locally at `079d840`. Accepted scope: one exhibition layout with three chapter compositions replacing the repeated desktop 2×2 beat grid (Penang portrait with the surfaced five-foot-way photograph and one optional "Look closer"; Perak's enlarged Gua Kajang evidence plate with "Documentary photograph" and "Interpretive landscape" labels; Kuala Lumpur's 2023 panorama as Plate 03·2, with the 2010 house as the epilogue memory). No new photographs, dependencies, 3D or camera changes. Accepted page-length exceptions: about +0.55 viewport for Penang at 1440, up to about +0.76 at 1024, and about +0.76 viewport for the whole page at 390, justified by the documentary material (`PROJECT_STATUS.md`, Phase 8 log, with ten accepted limitations).
- **Phase 8B (complete): Cinematic Opening & Closing,** merged locally at `0729de1`. 8B.0 explored the hero motion, photographic glimpses, gold-thread convergence and the return read-only; 8B.1 implemented Direction A2 (Penang, Perak and Kuala Lumpur introduced 150ms apart, braid retimed to keep the SVG-to-3D join, the 2.7s sequence and the 3D opening unchanged, a gold lead line in "Explore the Stories"), the scroll-drawn, reversible closing convergence (E1) with its static fallback, a line from the tagline to the return, and an instant "Return to the Beginning". The hero stays typographic (photographic previews rejected). No new assets, dependencies, 3D or added length (`PROJECT_STATUS.md`, Phase 8 log, with eleven accepted limitations).
- **Phase 8C.0 (complete): Premium Visual Art Direction & Environmental Realism Exploration,** read-only (`LANDWOVEN-Review/Premium-Visual-Art-Direction/PROPOSAL.md`). It recommended Direction A2, Natural Light & Air, first, and a genuinely new Perak karst generator after it.
- **Phase 8C.1 (complete): Natural Light & Air,** merged locally at `1473352`: a separate environment palette, a camera-responsive sky and horizon, natural light and material colours, solid settled environments (the soft-silhouette principle retired), the Kuala Lumpur nightfall sky, and desktop and mobile text protection over the brighter skies (`DESIGN_SYSTEM.md` §9.10; measurements and the thirteen accepted limitations in `PROJECT_STATUS.md`). A completed development milestone, not a production-ready release.
- **Phase 8C.2.0 (complete): Premium Geological Environment exploration,** read-only (`LANDWOVEN-Review/Premium-Geological-Environment/PROPOSAL.md`). It recommended Direction A, a new procedural massif generator, with authored assets as a fallback only.
- **Phase 8C.2.1 (complete): Perak geological environment,** merged locally at `72a196c`: seven deterministic limestone massifs in near, middle and distant layers replacing the ten cylindrical towers; greyer matte limestone; grounded slopes and forested crowns; adjusted arrival and Camera B within the unchanged reveal; geometry-aware camera-clearance tests; limestone triangles 2,998 / 6,670 / 10,806 within 6k / 12k / 20k; two draw calls, no new passes or dependencies (`DESIGN_SYSTEM.md` §9.11; measurements and the nine accepted limitations in `PROJECT_STATUS.md`). A completed development milestone, not a production-ready release.
- **Phase 8C.2.2 (complete): Cinematic photography exploration,** read-only (`LANDWOVEN-Review/Premium-Cinematic-Photography/PROPOSAL.md`). Direction C, restrained thread-led documentary photography, approved for future implementation, with the approved photographs, chapter moments and asset budget in `DESIGN_SYSTEM.md` §7.1.
- **Phase 8C.2.3 + 8C.2.3B (complete): Cinematic Perak documentary photography,** merged locally at `7067e4f`: the reusable `CinematicDocumentaryPlate` (full and framed compositions, AVIF with WebP fallback, reserved art-directed frame, solid chapter-colour band, museum-style caption and credit); Kz Chai's Lenggong aerial (Pexels Licence) as Plate 02·1 after the landscape reveal, with Gua Kajang as 02·2 and still E·2; a reversible, scroll-driven handover (curved gold lead-in, photograph opening while the divider draws) with static fallbacks; a lighter, fading "Interpretive landscape" label; a 68svh desktop cap and the 4:3 mobile composition. Perak transfer 304,004 B (AVIF) / 336,122 B (WebP); Perak about +0.95 screens at 1440; no added 3D travel (`DESIGN_SYSTEM.md` §7.2; measurements and the ten accepted limitations in `PROJECT_STATUS.md`). Pexels page and licence PDFs still to be archived manually before publication. A completed development milestone, not a production-ready release.
- **Phase 8C.2.4B (complete): Cinematic Penang documentary photography (Direction B),** merged locally at `2267180`: the enlarged shophouses as the full-width cinematic Plate 01·1 before Beat 02, the five-foot way and its guided discovery unchanged as 01·2, Lim Jetty (CC BY-SA 4.0) as the secondary 21:9 Plate 01·3 beside Beat 03; the small opening plate removed; art-directed 4:3 and 3:2 phone crops through a shared `PhotoSources`, wider framing on short landscape screens. Penang transfer 483,230 B (AVIF) / 473,696 B (WebP), within 500,000 B; Penang +1,108 px (about 1.23 screens) at 1440; D3 unchanged, 22/22 camera stations; committed under an approved sequential-verification exception (`DESIGN_SYSTEM.md` §7.3; measurements, verification history and the thirteen accepted limitations in `PROJECT_STATUS.md`). A completed development milestone, not a production-ready release.
- **Phase 8C.2.5 (complete): Cinematic Kuala Lumpur documentary photography,** merged locally at `39efd4d`: Plate 03·2, Wiki Farazi's 2023 Kampung Baru skyline (CC0 1.0), enlarged and moved from the side-by-side panorama exhibit into a framed cinematic window between Beat 03 "A rising skyline" and Beat 04 "Between two worlds"; about 66vw on desktop (952 × 476 px at 1440; the 84vw starting point not adopted), a 2:1 desktop crop, a dedicated 4:3 phone crop and a narrowed 2:1 window on short landscape screens; the opaque chapter-colour backing separates the documentary daylight from the unchanged nightfall. Plate 03·1, the camera journey, discoveries, nightfall and epilogue unchanged. Kuala Lumpur transfer 359,084 B (AVIF) / 424,556 B (WebP), within 500,000 B; Kuala Lumpur +673 px (about 0.75 screens) at 1440; D3 unchanged, 22/22 camera stations; committed under an approved sequential-verification exception (`DESIGN_SYSTEM.md` §7.4–7.5; measurements, verification history and the sixteen accepted limitations in `PROJECT_STATUS.md`). A completed development milestone, not a production-ready release.
- **Phase 8C.3A (complete): Kuala Lumpur architectural realism exploration,** read-only (`LANDWOVEN-Review/Kuala-Lumpur-Architectural-Realism/exploration-8c3a/`). Directions: A, refined existing procedural architecture; B, the cinematic architectural miniature; C, a near-photorealistic architectural environment. **Direction B selected** for a meaningful gain in architectural character while keeping the lightweight procedural rendering architecture. Approved: the L1 generic tapering pair; no optional telecommunications tower; no direct landmark replicas; no external 3D models or textures; no new dependencies; no new documentary photographs; the existing camera journey preserved; six building families; five proposed traditional-house archetypes; tree and palm geometry moved into 8C.3C; the floor-spacing refinement moved into 8C.3B; the Kuala Lumpur city-geometry maximums (§5.1). The exploration's isolated-prototype measurements and its estimated costs (including Direction C's, which are estimates only) are separate from the 8C.3B live-page measurements.
- **Phase 8C.3B (complete): Kuala Lumpur skyline architectural realism,** merged locally at `b8386f1`: six building families (the generic tapering pair in two independently designed versions, stepped and tapered towers, slender glass towers, residential slabs, six mid-rise buildings, eight distant masses), varied crowns and setbacks, finer façade rhythm (floor spacing 0.36 to 0.20), more lit windows, added urban depth, and tower #6 moved for the gold thread. City triangles 2,796 / 5,596 / 8,124 (headroom 3,204 / 4,404 / 5,876); two city draw calls; maximum height 6.30 (6.38 before on high; low and standard up from 5.8); desktop high-tier GPU median about +6–7%, accepted. Committed under an approved sequential-verification exception (`DESIGN_SYSTEM.md` §9.13; measurements, verification history and accepted limitations in `PROJECT_STATUS.md`). A completed development milestone, not a production-ready release.
- **Phase 8C.3C (complete): Kampung Baru architecture and tropical vegetation,** merged locally at `2ab2c85`: five traditional-house families from one modular, deterministic construction (H1 long-gable timber #1 and #4; H2 small gable #2 and #7; H3 hipped roof #5 and #8; H4 part-masonry #3; H5 plastered bungalow #6) with roof overhangs, vented gables, posts on footings, raised floors, verandas, stepped staircases, window and wall details and kitchen wings; trees 7 → 10 with lobed canopies, palms 5 → 6 with curved trunks and arching fronds, four banana clumps; an original interpretation, not a surveyed reconstruction. City triangles 4,357 / 8,297 / 11,893 (below the preferred ceilings by 643 / 203 / 107 and the maximums by 1,643 / 1,703 / 2,107; §5.1); two city draw calls; the skyline identical; house #8 thread clearance 0.321 → 0.539 with every element at least 0.5; the camera and thread unchanged; the slightly higher portrait station C thread occlusion accepted; desktop GPU no regression established against `main` (about +3% / +7% against `1d2fdf1`, within variation); mobile emulation inconclusive. Committed under an approved sequential-verification exception for 8C.3C only (`DESIGN_SYSTEM.md` §9.14; measurements, verification history and the fourteen accepted limitations in `PROJECT_STATUS.md`). A completed development milestone, not a production-ready release.
- **Phase 8C.3D (complete): Kuala Lumpur materials, lighting and atmospheric refinement,** merged locally at `4442ecc`: L2, the cinematic blue hour (compared with L1 restrained natural twilight and L3 deeper cinematic night); a shared analytic sky with continuous horizon blending, more gradual distant-ground darkening and glow below the horizon (arrival-column step 2.5 → 1.0); city haze towards that sky capped at 68%, separate from the unchanged 26 → 40 distance fade (approximate, not an exact match); timber, plaster, tile (68% of its saturation), glass and metal sky reflection, vegetation and river refined in the city shader (no textures, no physical reflections); nightfall dim 0.70 → 0.64, still scroll-controlled and reversible. Geometry identical (city triangles 4,357 / 8,297 / 11,893; §5.1); two city draw calls; no new passes, assets or dependencies; KL chunk +788 B gzip. Desktop reverse GPU p95 +53.4% (accepted for this milestone, a production-readiness concern). Committed under a sequential-verification exception for 8C.3D only (`DESIGN_SYSTEM.md` §9.15; measurements, verification history and accepted limitations in `PROJECT_STATUS.md`). A completed development milestone, not a production-ready release.
- **Recommended implementation order (approved 2026-11-24; every future phase remains unauthorised until separately approved):**
  1. Phase 8C.2.1 — Perak geological environment: **complete**.
  2. Phase 8C.2.2 — Cinematic photography exploration: **complete**.
  3. Phase 8C.2.3 — Shared cinematic documentary component and Perak photographic reveal (with the 8C.2.3B refinement): **complete**.
  4. **Phase 8C.2.4A — Camera journey resilience (D3): complete,** merged locally at `c1f4411`: arrival anchored to the passage start, `PASSAGE_SHARE = 0.15` with a passage-end landmark, and D2's portrait exit anchor; 0/32 measured layouts broken (original 21/32, rejected D2 5/32), verified for the tested configurations only (`DESIGN_SYSTEM.md` §9.12; measurements, the verification exception and the accepted limitations in `PROJECT_STATUS.md`). A completed development milestone, not a production-ready release.
  5. **Phase 8C.2.4B — Cinematic Penang documentary photography (Direction B): complete,** merged locally at `2267180` (above; `DESIGN_SYSTEM.md` §7.3). The `ASSETS_LICENSES.md` Perak crop correction was made in the same commit.
  6. **Phase 8C.2.5 — Cinematic Kuala Lumpur documentary photography: complete,** merged locally at `39efd4d` (above; `DESIGN_SYSTEM.md` §7.4). The unused former `panorama` exhibit layout remains in place; its cleanup is carried forward.
     - _Historical (the proposed scope, superseded by its implementation):_ **Phase 8C.2.5 — Kuala Lumpur Cinematic Documentary Photography: next, not started; production implementation requires separate approval.** Proposed scope (future only; nothing is downloaded or processed yet): reuse the existing approved Kuala Lumpur photograph of traditional Kampung Baru houses against the modern skyline (Plate 03·2); reconfirm its source, photographer, licence and original dimensions; re-export from the verified high-resolution original; enlarge Plate 03·2 into a distinctive framed architectural window; preserve its daylight and documentary authenticity; integrate it with the scroll-driven nightfall narrative without implying that the daylight photograph depicts the night scene; preserve the existing traditional-house exhibit, the authored camera stations and D3 behaviour, and the Kuala Lumpur historical narrative; a distinct composition rather than a mechanical repeat of the Perak and Penang full-width treatments; AVIF and WebP transfer measured against the 500,000-byte chapter budget; a proportionate increase in page length; all accessibility and reduced-motion fallbacks preserved. The Kuala Lumpur epilogue photograph remains unchanged.
     - _Historical (the Direction B selection, superseded by its implementation):_ **Phase 8C.2.4B — Penang Cinematic Documentary Photography: next, not started; production implementation requires separate approval. Direction B selected.** Intended scope: reuse `CinematicDocumentaryPlate`; relocate and enlarge the existing approved George Town shophouse photograph, re-exported from its verified high-resolution original; introduce the approved Lim Jetty documentary photograph (N2, CC BY-SA 4.0) alongside Beat 03; preserve the existing five-foot-way exhibit and guided discovery; preserve all authored camera stations; no duplicate photograph within the chapter; distinct main and secondary photographic hierarchies; the 500,000-byte chapter image-transfer budget for AVIF and WebP; no more than about 1.5 additional desktop screens (prototype: Direction B about +1,215 px at 1440, A about +763 px, both about +690 px on phones). Known risk: the five-foot-way exhibit's existing grid span. Also due with the next approved asset update: the one-line correction to the Perak desktop crop description in `ASSETS_LICENSES.md`.
     - _Historical (superseded by Phase 8C.2.4A/B):_ **Phase 8C.2.4 — Penang Cinematic Documentary Photography: next, not started; implementation requires separate approval.** Proposed scope (future only; no Penang photographs are downloaded or processed yet): reuse `CinematicDocumentaryPlate`; enlarge the existing approved Penang shophouse photograph from its original source into a full-width architectural photographic moment; evaluate the approved Lim Jetty aerial (N2, CC BY-SA 4.0) as a secondary panoramic exhibit for the Clan Jetties beat; preserve the existing five-foot-way guided discovery; avoid duplicate photographic moments in the same chapter; measure the actual AVIF and WebP transfer against the chapter budget; preserve the gold-thread storytelling identity.
  7. **Phase 8C.2.6 — Epilogue photographic refinement: complete,** merged locally at `17b3a25` (`DESIGN_SYSTEM.md` §7.6): E·2 is now the Lenggong aerial (Kz Chai, Pexels Licence), reusing the Plate 02·1 record and files with a CSS-only 4:3 crop; E·1 (Sheba_Also's Penang Street at China Street, CC BY-SA 2.0) and E·3 (Elisa.rolle's 2010 Kampung Baru house, CC BY-SA 4.0) unchanged; Gua Kajang stays Plate 02·2; no new photographic exports. **This completes the cinematic documentary photography workstream** (`DESIGN_SYSTEM.md` §7.7); it does not mean the project is complete or production-ready.
     - _Historical (the proposed scope, superseded by its implementation; its "Penang shophouse photographic memory" premise was incorrect: E·1 has always been the Penang Street at China Street photograph, not the Armenian Street shophouses of Plate 01·1):_ **Phase 8C.2.6 — Epilogue Photographic Refinement: next, not started; implementation requires separate approval.** Proposed scope (future only; not implemented during the 8C.2.5 integration): preserve the existing epilogue narrative and gold-thread convergence; preserve the approved opening and closing cinematic sequences; retain the Penang shophouse photographic memory; replace the existing Perak epilogue memory with the approved Lenggong aerial photograph; retain the existing Kuala Lumpur 2010 traditional-house photographic memory; reuse existing verified photographic assets wherever practical and avoid unnecessary new photographs; consistent photographic framing, caption hierarchy and attribution; documentary authenticity preserved; responsive epilogue composition reviewed on desktop and phones; reduced-motion and no-WebGL fallbacks preserved; Return to Beginning and chapter navigation behaviour preserved; the relevant photographic placement and licensing records updated; the epilogue kept compact and meaningful rather than expanded into a separate gallery; actual epilogue image transfer measured and unnecessary duplicate requests identified.
  8. **Phase 8C.3A — Kuala Lumpur Architectural Realism: Visual and Technical Exploration: complete** (above); Direction B selected.
     - _Historical (the proposed scope, superseded by the exploration):_ **Phase 8C.3A — Kuala Lumpur Architectural Realism: Visual and Technical Exploration: next, not started; requires separate approval.** Proposed future scope only (nothing is downloaded, textured, generated or implemented now); the exploration precedes any major architectural implementation: more recognisable Kuala Lumpur skyline silhouettes; a convincing architectural relationship between Kampung Baru and the modern skyline; traditional Malay house proportions and construction details; more varied architectural forms; more convincing materials and façade details; restrained architectural night lighting; improved environmental depth and tropical vegetation; preservation of the existing camera journey, D3 station mapping and nightfall; performance-aware procedural geometry.
  9. Phase 8C.3 — Premium Kuala Lumpur architectural environment, implemented in steps after the 8C.3A exploration:
     - **Phase 8C.3B — Kuala Lumpur skyline architectural realism: complete,** merged locally at `b8386f1` (above; `DESIGN_SYSTEM.md` §9.13).
     - **Phase 8C.3C — Kampung Baru architecture and tropical vegetation: complete,** merged locally at `2ab2c85` (above; `DESIGN_SYSTEM.md` §9.14). The geometry and vegetation are approved without further refinement; no further vegetation expansion is proposed.
     - _Historical (the proposed scope, superseded by its implementation):_ **Phase 8C.3C — Kampung Baru Architectural Realism and Tropical Vegetation: next, not started; requires separate implementation approval.** Proposed scope (the exact implementation details remain subject to separate approval; no houses or vegetation are modelled yet): five researched traditional-house archetypes (a long-gable timber house, a small gable house, a hipped-roof house, a part-masonry house and a plastered bungalow); more convincing architectural proportions; roof overhangs and vented gables; raised foundations and footings; verandas and external staircases; timber-wall and window details; appropriate kitchen wings; deterministic architectural variation; layered tropical trees and improved palms; resolution of the identified house #8 and vegetation-to-thread clearance concerns; the completed skyline and the existing authored camera journey preserved; continued compliance with the 6k / 10k / 14k city-geometry maximums (§5.1).
     - **Phase 8C.3D — Kuala Lumpur materials, lighting and atmospheric refinement: complete,** merged locally at `4442ecc` (above; `DESIGN_SYSTEM.md` §9.15). The dark horizon band is corrected.
     - _Historical (the proposed scope, superseded by its implementation):_ **Phase 8C.3D — Kuala Lumpur Architectural Materials, Lighting and Atmospheric Realism: next, not started; requires separate approval.** Proposed future objectives only (no material, lighting, atmosphere or shader change was made during the 8C.3C integration):
       - _Atmospheric continuity:_ investigate and correct the dark horizontal band behind the skyline (it stays here unless separately approved otherwise); address the mismatch between the ground fade, sky horizon, haze and nightfall colours; a more continuous environmental transition; more atmospheric depth without obscuring the completed architectural geometry.
       - _Architectural materials:_ better visual differentiation between timber, plaster, roof surfaces, concrete, glass and metal; more restrained roof colours; more convincing façade and surface treatment; existing procedural material techniques where practical; no external textures or large assets.
       - _Cinematic lighting:_ better visibility of the traditional-house architectural details; the contrast between the village and the modern skyline preserved; refined existing architectural illumination; the scroll-controlled, reversible nightfall preserved; no excessive bloom, neon or artificial-looking illumination.
       - _Technical constraints:_ the completed skyline, houses and vegetation, the camera journey, the thread geometry, the documentary photographs and editorial content preserved; demand-based rendering maintained; the city-geometry limits preserved (§5.1), preferring no substantial additional geometry; incremental and cumulative GPU performance measured; accessibility and reduced-motion behaviour preserved.
       - Global text-scrim balance and mobile environmental framing remain primarily assigned to Phase 8C.3E and Phase 8C.5.
     - _Historical (the earlier one-line scope, superseded by the proposal above):_ Phase 8C.3D — Architectural materials, lighting and atmospheric realism (including the dark horizon correction, which stays here unless separately approved otherwise).
     - **Phase 8C.3E — Kuala Lumpur cinematic journey and editorial composition: complete,** merged locally at `72daae9` (`DESIGN_SYSTEM.md` §9.16; `PROJECT_STATUS.md`, Phase 8 log). The fixed column wash steps aside in Kuala Lumpur on desktop, the opening carries its own protection and the discovery falloff widens; camera, geometry, lighting and JavaScript unchanged. **Kuala Lumpur's major creative development is complete.** The atmospheric departure into the epilogue, the Beat 02 position, the modest arrival improvement, the faint city towards the exit, the full-nightfall foreground darkness, the strong attenuation of distant towers and the unchanged mobile composition are accepted. The exit options A (extend city visibility) and B (lower the departure camera) were rejected and are not outstanding work. The completed Kuala Lumpur geometry, materials and composition are the baseline for 8C.5 and 8D.
     - _Historical (the proposed scope, superseded by its implementation):_ **Phase 8C.3E — Kuala Lumpur Cinematic Journey and Editorial Composition: next, not started; requires separate approval.** Proposed objectives only (nothing is implemented):
       - improve the visibility of the completed architecture in the actual live-page presentation;
       - refine the Kuala Lumpur-specific text-scrim balance;
       - improve the arrival composition and architectural emphasis;
       - refine the relationship between the discoveries, story beats, photographs and the 3D environment;
       - assess foreground visibility at full nightfall, and excessive distant atmospheric fading;
       - improve cinematic transitions and the chapter-exit composition;
       - preserve text readability and accessibility.

       The completed skyline, houses and vegetation stay fixed. Editorial composition improvements are preferred over further shader or geometry complexity. The D3 camera system is preserved unless a specific composition defect establishes a genuine need for a separately approved change. Mobile-wide composition work remains principally assigned to Phase 8C.5.

     - _Historical (the earlier one-line scope, superseded by the proposal above):_ Phase 8C.3E — Complete Kuala Lumpur cinematic journey refinement.
     - Every later Kuala Lumpur milestone reports cumulative live-page performance against the pre-8C.3B `main` (`1d2fdf1`).
  10. **Phase 8C.4 — Penang architectural realism and heritage streetscape: complete,** merged locally at `e7534bf` (`DESIGN_SYSTEM.md` §9.17; `PROJECT_STATUS.md`, Phase 8 log).
      - Four modelling families (early, southern, straits, deco; artistic interpretations, not formal historical classifications) in the authored arrangement southern ×2, straits ×2, early ×2, southern ×3, deco ×2 (far row).
      - A continuous five-foot-way structure, arches, party walls, parapets, shutters and ventilation grilles.
      - Lighting, camera, thread, photographs, licences and editorial content are preserved.
      - **Penang streetscape triangle ceilings (approved maxima, not targets):** 4,500 low / 10,000 standard / 13,000 high. Measured 4,024 / 7,600 / 10,276.
      - Street draw calls 4 → 6 and the low-tier increase are accepted pending Phase 9 performance validation.
      - **Penang's major architectural development is complete.**
      - _Historical (the proposal before implementation):_ Phase 8C.4 — Penang Architectural Realism and Heritage Streetscape: next, not started; requires separate approval. Proposed objectives only (nothing is implemented or researched yet):
      - improve the repetitive appearance of the existing Penang shophouses;
      - establish recognisable architectural families informed by appropriate heritage references;
      - refine roof forms, façade proportions and five-foot-way construction;
      - improve windows, shutters, structural columns, cornices and ventilation details;
      - introduce coherent variation across the street;
      - improve the relationship between architecture, materials and the existing gold thread;
      - preserve the authentic documentary photography;
      - preserve the existing camera journey and chapter narrative wherever practical;
      - maintain the established geometry and performance constraints (§5.1);
      - avoid external models, unnecessary textures and additional rendering complexity.
      - _Historical (the earlier one-line scope, superseded by the proposal above):_ Phase 8C.4 — Premium Penang architectural and material refinement (Penang architectural realism).
  11. _Historical:_ Phase 8C.5 — Penang and Kuala Lumpur cinematic photography. _(Penang's photography was implemented earlier, as 8C.2.4B; Kuala Lumpur's was proposed as 8C.2.5 and implemented there. Superseded: the photography workstream completed with 8C.2.6, so the 8C.5 slot now holds the premium mobile composition, below.)_
  12. **Phase 8C.5 — Premium Mobile Composition: in progress in sub-phases.** 8C.5A (audit), 8C.5B (adaptive cinematic navigation) and 8C.5C (The World Between the Words, mobile cinematic composition) are complete and integrated. In 8C.5D (Whole-Journey Mobile Acceptance), 8C.5D.0 (creative audit) is complete and 8C.5D.1 (final mobile cinematic polish) is implemented and integrated; whole-journey physical-device acceptance is pending.
      - _Historical (the heading after 8C.5C):_ 8C.5A (audit), 8C.5B (adaptive cinematic navigation) and 8C.5C (The World Between the Words, mobile cinematic composition) are complete and integrated; 8C.5D (Whole-Journey Mobile Acceptance) is recommended next but not started or authorised.
      - _Historical (the heading after 8C.5B):_ 8C.5A (audit) and 8C.5B (adaptive cinematic navigation) are complete; 8C.5C is recommended next but not started or authorised; 8C.5D is planned.
      - _Historical (the heading before 8C.5A):_ Phase 8C.5 — Premium Mobile Composition: the recommended next milestone; not started or authorised during the 8D.1D.2 integration; requires separate approval.
      - **Mandatory acceptance requirement (carried from Phase 8D.1D.2; must be resolved before publication):** at **844 × 390 with 200% text**, the sticky header is **129 px** and the fixed chapter navigation **129 px**, leaving an unobstructed reading band of **132 px**; the footer chapter links are **136 px** tall, so **three footer links cannot be fully unobscured** (horizontal overflow zero; text legible; centres tappable). This was accepted as a milestone limitation, **not** a passed composition check.
        - Phase 8C.5 must resolve the underlying **site-wide navigation and available reading-space** problem (header and bottom-navigation space use on short and landscape viewports), not simply reduce footer padding.
        - It must preserve text scaling, readable chapter labels, accessible controls, focus visibility, touch targets and unobstructed navigation, and ensure every footer link can be fully visible and operated without obstruction.
        - **Resolved in Phase 8C.5B (`b79d9cd`) in the tested configurations.** At 844 × 390 with 200% text, the reading band is now **334.7 px** (from 132 px) and the footer band **341 px**. All three 136 px footer chapter links can be fully seen, focused and operated, and six of six footer configurations pass. The fix is site-wide navigation, not footer padding, and text size was not reduced. Physical-device and non-Chromium verification remain outstanding.
      - **Objectives (updated after Phase 8D.1D.2; not to be implemented until approved):**
        - premium portrait mobile composition;
        - landscape and short-viewport layouts;
        - responsive navigation;
        - touch-first interactions;
        - mobile cinematic framing;
        - documentary photography presentation;
        - motion pacing;
        - readability at enlarged text sizes;
        - reduced-motion and no-WebGL experiences;
        - appropriate mobile performance.
      - _Historical (the objectives recorded after Phase 8D.1B, carried into the list above):_
      - improve mobile visual storytelling across Penang, Perak and Kuala Lumpur;
      - reduce excessive obstruction of the 3D environments by text overlays;
      - improve chapter arrival compositions;
      - balance readable editorial content with meaningful architecture and landscape visibility;
      - improve portrait and short-landscape layouts;
      - preserve the documentary photographs, accessible navigation and the completed opening;
      - maintain the existing camera system unless a separately approved change becomes necessary.
      - _Historical (the objectives recorded after Phase 8D.1, superseded by the list above):_
      - improve mobile visibility of all three 3D environments;
      - reduce excessive editorial shading while preserving readable text;
      - improve portrait and landscape composition;
      - refine short-screen opening behaviour (the opening horizon is hidden below 36rem tall; the landscape CTA sits below the first viewport);
      - preserve camera stations, photography, documentary content and gold-thread continuity;
      - maintain accessibility, reduced-motion and fallback support.
      - _Historical (the objectives recorded after Phase 8C.4, superseded by the list above):_
      - improve architectural and environmental visibility on mobile across all three chapters;
      - reduce unnecessary text-scrim concealment;
      - improve portrait and landscape framing;
      - preserve readable typography and accessible controls;
      - preserve the completed architectural geometry;
      - prefer CSS and editorial composition changes over rendering complexity.
      - _Historical:_ Phase 8C.5 — Premium mobile composition (formerly listed as 8C.6, mobile visual composition and refinement).
      - _Historical:_ Remaining roadmap: 8C.5 → 8D → Phase 9 → Publication.
      - _Historical:_ Actual implementation order: 8C.3E → 8C.4 → 8D.1 (cinematic photographic opening, ahead of 8C.5) → 8C.5 (next).
      - _Historical:_ Actual implementation order: 8C.3E → 8C.4 → 8D.1 → 8D.1B, both ahead of 8C.5 → 8C.5 (next candidate).
      - _Historical:_ Remaining roadmap: 8C.5 → 8D.2 → Phase 9 → Publication.
      - _Historical:_ Actual implementation order: 8C.3E → 8C.4 → 8D.1 → 8D.1B → 8D.1C, all ahead of 8C.5 → 8C.5 (recommended next).
      - _Historical:_ Remaining roadmap (recorded after 8D.1C): 8C.5 → 8D.2 → Phase 9 → Publication.
      - _Historical:_ **Actual implementation order:** 8C.3E → 8C.4 → **8D.1** (cinematic photographic opening) → **8D.1B** (Woven Gateway and signature cinematic motion) → **8D.1C** (Eternal Thread cinematic finale) → **8D.1D + 8D.1D.2** (Living Archive Collector's Edition and cinematic footer), all ahead of 8C.5 → 8C.5 (recommended next).
      - _Historical (recorded after 8D.1D.2):_ **Remaining implementation order:** 1. Phase 8C.5 — Premium Mobile Composition; 2. Phase 8D.2 — Cinematic Experience Cohesion; 3. Phase 9 — Production Readiness; 4. Publication (GitHub Pages and portfolio presentation). None started; each requires separate approval. Phase 8C.5 is recommended next but was not authorised to start during the 8D.1D.2 integration.
      - _Historical (recorded after 8C.5B):_ **Actual implementation order:** 8C.3E → 8C.4 → **8D.1** → **8D.1B** → **8D.1C** → **8D.1D + 8D.1D.2**, all ahead of 8C.5 → **8C.5A** → **8C.5B** → 8C.5C (recommended next). **Remaining implementation order:** 8C.5C → 8C.5D (Mobile Integration and Device Validation) → 8D.2 → Phase 9 → Publication.
      - _Historical (recorded after 8C.5C):_ **Actual implementation order:** 8C.3E → 8C.4 → **8D.1** → **8D.1B** → **8D.1C** → **8D.1D + 8D.1D.2**, all ahead of 8C.5 → **8C.5A** (mobile experience audit) → **8C.5B** (adaptive cinematic navigation) → **8C.5C** (The World Between the Words) → 8C.5D (recommended next).
      - _Historical (recorded after 8C.5D.1):_ **Actual implementation order:** 8C.3E → 8C.4 → **8D.1** → **8D.1B** → **8D.1C** → **8D.1D + 8D.1D.2**, all ahead of 8C.5 → **8C.5A** (mobile experience audit) → **8C.5B** (adaptive cinematic navigation) → **8C.5C** (The World Between the Words) → **8C.5D.0** (late-chapter creative audit) → **8C.5D.1** (final mobile cinematic polish) → whole-journey physical-device acceptance (next; pending).
      - **Actual implementation order:** 8C.3E → 8C.4 → **8D.1** → **8D.1B** → **8D.1C** → **8D.1D + 8D.1D.2**, all ahead of 8C.5 → **8C.5A** (mobile experience audit) → **8C.5B** (adaptive cinematic navigation) → **8C.5C** (The World Between the Words) → **8C.5D.0** (late-chapter creative audit) → **8C.5D.1** (final mobile cinematic polish) → initial physical-device creative review (positive) → **8D.2** (Cinematic Experience Cohesion: read-only audit, Direction A, no source changes). **Planned creative development complete.**
      - **Phase 9 — Production Readiness progress:** **9A** (quality assurance baseline, read-only), **9B** (functional reliability: 9B.1 diagnosis, 9B.2 corrections, `795201d`) and **9E** (performance: 9E.0 software audit, 9E.1A desktop GPU verification, 9E.1B user-reported subjective phone review; closed with qualifications under Direction A, no production change) complete (`PROJECT_STATUS.md`, Phase 9 log).
      - **Remaining implementation order:**
        1. Phase 9C — Visual and Rendering Quality (recommended next; to begin with a read-only investigation);
        2. Phase 9D — Compatibility and Accessibility;
        3. Phase 9F — Final Release Acceptance;
        4. Publication (GitHub Pages and portfolio presentation).
        - None is started or authorised; each requires separate approval.
        - _Historical (recorded after 9B):_ 1. Phase 9E — Performance (then recommended next); 2. Phase 9C; 3. Phase 9D; 4. Phase 9F; 5. Publication.
        - _Historical (recorded after 8D.2):_ 1. Phase 9 — Production Readiness (final quality assurance, including the outstanding technical device acceptance; item 14); 2. Publication. Phase 9 was then recommended next.
        - _Historical (recorded after 8C.5D.1):_ 1. outstanding whole-journey acceptance evidence (8C.5D); 2. Phase 8D.2 — Cinematic Experience Cohesion; 3. Phase 9 — Production Readiness; 4. Publication. Physical-device acceptance was then the next action.
        - _Historical (recorded after 8C.5C):_ None is started, and each requires separate approval. Phase 8C.5D is recommended next but is not started or authorised.
      - **Phase 8C.5A — Premium mobile experience audit: complete** (read-only; `PROJECT_STATUS.md`, Phase 8 log).
        - Measured the navigation's reading-space cost.
        - Proposed content-sized chrome with a short-screen mode, a mobile cinematic direction ("the world between the words") and the 8C.5B–8C.5D roadmap.
      - **Phase 8C.5B — Adaptive cinematic navigation: complete,** merged locally at `b79d9cd` (`DESIGN_SYSTEM.md` §12; `PROJECT_STATUS.md`, Phase 8 log).
        - **Modes:** desktop, portrait and compact navigation; compact applies below 64rem wide and 34rem tall.
        - **Chrome:** content-sized, with measured header and bottom-control heights driving the scroll offsets.
        - **Compact mode:** a chapter-aware contents panel, with opening, chapter and neutral volume states.
        - **Interaction:** keyboard, touch, focus restoration and a persisted motion preference.
        - **Return to the Beginning:** pointer-safety correction.
        - **Preserved:** the Eternal Thread finale, camera poses, station ordering and `PASSAGE_SHARE`.
        - **Costs:** JS +5.21 kB raw / +0.88 kB gzip; CSS +7.25 kB raw / +0.90 kB gzip; StageCanvas unchanged; no new dependencies or image assets.
        - **Verification:** 63/63 focused unit tests, 114/114 targeted Chromium browser tests, static checks and the production build, under a focused-verification exception for `b79d9cd` only. A full unit-suite run and the ordinary `npm run check` were not completed.
      - **Phase 8C.5C — The World Between the Words: Premium Mobile Cinematic Composition: complete and integrated,** merged locally at `fddbedc` (`DESIGN_SYSTEM.md` §13; `PROJECT_STATUS.md`, Phase 8 log).
        - **Veils:** cinematic text veils below 64rem, with eased vertical feathers: Penang 80%, Perak 70%, Kuala Lumpur 65%; opening and epilogue unchanged.
        - **Windows:** environmental windows before later beats and cinematic photographs (not without WebGL), and a composed portrait arrival window of 40svh.
        - **Short landscape:** a left-column composition with a directional veil.
        - **Accessibility:** the 8C.5B focus-outline and chapter-landing findings resolved in the tested configurations.
        - **Measured at 390 × 844:** mean beat text coverage Penang 48% → 39%, Perak 61% → 46%, Kuala Lumpur 61% → 37%; chapter growth +1.20 / +0.84 / +1.21 screens.
        - **Costs:** CSS +570 B gzip; JS unchanged.
        - **Verification:** focused only. E2E 138 passed and 2 failed (both pre-existing on the 8C.5B baseline); the full regression is outstanding.
      - _Historical (the 8C.5C entry before implementation):_ **Phase 8C.5C — The World Between the Words: Premium Mobile Cinematic Composition: recommended next; not started or authorised; requires separate approval.** Planned objectives (roadmap only, not to be implemented until approved):
        - replace hard horizontal mobile scrims with soft cinematic text veils;
        - give the 3D environments and the golden thread meaningful unobstructed viewing space;
        - improve chapter openings, narrative beat spacing and mobile storytelling rhythm;
        - improve short-landscape composition;
        - preserve readable typography and contrast;
        - preserve the approved navigation, documentary photography and desktop experience;
        - preserve authored camera poses and station ordering unless separately approved evidence demonstrates a necessary correction.
        - Also to investigate (carried from 8C.5B; otherwise to be resolved in Phase 9):
          - the opening portal focus outline, partially obscured by the bottom bar at enlarged text;
          - the −8.2 px chapter landing offset at 1440 × 900 with 200% text.
      - _Historical (before 8C.5C):_ Phase 8C.5D — Mobile Integration and Device Validation: planned after 8C.5C; not started; requires separate approval.
      - **Phase 8C.5D — Whole-Journey Mobile Acceptance (formerly titled Mobile Integration and Device Validation): in progress; creative work complete, physical-device acceptance pending.**
        - **Phase 8C.5D.0 — Late-chapter mobile creative audit: complete** (read-only; `PROJECT_STATUS.md`, Phase 8 log). At 390 × 844, 9 of 14 environmental windows were assessed as meaningful or fitting; five (Penang w4–w5, Kuala Lumpur w3–w5) were weaker, all in camera exit segments. No brightening; Perak, the opening, the epilogue, the thread and the landscape composition needed no change.
        - **Phase 8C.5D.1 — Final mobile cinematic polish: implementation complete and integrated,** merged locally at `a697283` (`DESIGN_SYSTEM.md` §13.8; `PROJECT_STATUS.md`, Phase 8 log). Penang P3 and Kuala Lumpur K2 (K1 rejected): portrait scene windows removed before Penang Beats 03 and 04 and before Kuala Lumpur Plate 03·2, ordinary gaps kept. `src/styles/layout.css` +18; document height at 390 × 844 28,812 → 27,901 px. Focused verification only: 33/33 targeted unit tests, 121/121 focused browser tests.
        - **Whole-Journey Physical-Device Acceptance: pending.** The next action is physical-device and continuous-motion acceptance (`audit-8c5d0/DEVICE_CHECKLIST.md`), subject to available devices. Any correction it shows to be necessary requires separate approval.
        - No further discretionary mobile creative implementation is currently recommended. If device testing reveals a substantive weakness, a small evidence-based correction is to be proposed for separate authorisation. Any camera investigation remains subject to the physical-device evidence requirement and separate approval.
        - Phase 8C.5D is not accepted on physical devices.
        - **Initial physical-device creative review (2026-11-30): positive** in all eight assessed areas (`PROJECT_STATUS.md`, 8D.2 entry). The device, OS and browser were not specified, so no Android or iPhone coverage is claimed. The complete technical device checklist moves to Phase 9 (item 14).
      - _Historical (the 8C.5D entry before 8C.5D.0):_ **Phase 8C.5D — Whole-Journey Mobile Acceptance (formerly titled Mobile Integration and Device Validation): recommended next; not started or authorised; requires separate approval.** Proposed creative review objectives (roadmap items only, not to be implemented until approved; the portrait-window items were addressed by 8C.5D.0 and 8C.5D.1, and the continuous-journey and physical-device items remain outstanding):
        - **Continuous cinematic journey:**
          - review the entire experience from the opening through all three chapters and the epilogue;
          - evaluate transitions, narrative pacing, gold-thread continuity, camera continuity and scroll fatigue;
          - assess actual scrolling behaviour rather than relying only on isolated screenshots.
        - **Penang:** investigate the late environmental windows that reveal relatively empty road, sky or simplified geometry, and determine whether they provide meaningful architectural discovery.
        - **Perak:**
          - preserve the approved portrait atmosphere;
          - assess the readability and pacing of the short-landscape column;
          - investigate whether its increased text coverage (58% → 63%) compromises the cinematic experience.
        - **Kuala Lumpur:** assess the darker environmental windows, and determine whether the existing night atmosphere allows sufficient architectural discovery.
        - **Shared:**
          - evaluate whether the additional scrolling space delivers meaningful visual value;
          - assess narrow portrait, standard portrait, short landscape and enlarged-text experiences;
          - review the opening, the chapter passages and the epilogue as one coherent experience;
          - review reduced-motion behaviour and the no-WebGL fallback;
          - obtain physical-device evidence where devices are available;
          - preserve the approved desktop composition.
        - **Creative principle:** every environmental pause should reveal something worth looking at, rather than merely adding empty scrolling space.
        - **Camera:** these entries do not authorise camera changes. Physical-device evidence and a separately authorised camera investigation remain prerequisites for any proposed camera change.
        - **Carried:** the remaining verification limitations and the two pre-existing desktop defects go to Phase 9 (item 14). Relevant findings may be investigated during separately approved earlier milestones.
  13. Phase 8D — Final cohesive cinematic art direction, in two parts:
      - **Phase 8D.1 — Cinematic photographic opening: complete,** merged locally at `55b67b8`, implemented before 8C.5 (`DESIGN_SYSTEM.md` §10.11; `PROJECT_STATUS.md`, Phase 8 log). Three authentic documentary photographs (Plates 01·1, 02·1, 03·2) as separate views over the destination names; the vector horizon was explored and superseded; final-v4 approved. JS +697 B, CSS +924 B gzip; initial photograph transfer 116,301 B desktop / 152,333 B portrait; no new assets or dependencies. **The opening's creative development is complete.**
      - **Phase 8D.1B — Woven Gateway and signature cinematic motion, "The Thread Comes Alive": complete,** merged locally at `84e91f5` (`DESIGN_SYSTEM.md` §10.12; `PROJECT_STATUS.md`, Phase 8 log). Supersedes the 8D.1 photographic horizon through the Woven Gateway and Living Atlas stages: three cinematic photographic portals that link to their chapters, shutter and title reveals, synchronized strand convergence and three-ply braid tracing on a clock shared with the 3D thread, one travelling highlight, a reversible scroll-driven departure into Penang. Signature motion JS +74 B, CSS +685 B gzip (incremental); desktop DPR-2 photograph transfer 243,009 B and portrait 152,333 B (cumulative); no new dependencies or image assets. Ordinary check failed on the `perakJourney` timeout (482/483); sequential exception for `84e91f5` only. **The opening's creative development is complete.**
      - **Phase 8D.1C — Eternal Thread cinematic finale: complete,** merged locally at `408f41b` (`DESIGN_SYSTEM.md` §10.13; `PROJECT_STATUS.md`, Phase 8 log). One milestone consolidating Final Weave (8D.1C), Eternal Thread (8D.1C.2) and Signature Finale Polish (8D.1C.3): a visual Kuala Lumpur-to-epilogue handover, an asymmetric documentary band with Perak whole at 16:9, a vertical memory journey on phones, a three-strand over-and-under braid with metallic tones resolving into the diamond, and one shared scroll timeline for the highlight, diamond, whole-word tagline, LANDWOVEN signature and Return to the Beginning. Cumulative JS +1,150 B / CSS +2,232 B gzip; no new dependencies or image assets. Ordinary check not run on the final source; sequential exception for `408f41b` only. **The epilogue's creative development is complete.**
      - **Phase 8D.1D — Living Archive: complete;** **Phase 8D.1D.2 — Collector's Edition and cinematic footer: complete,** merged locally as one commit at `24fc3e2` (`DESIGN_SYSTEM.md` §10.14; `PROJECT_STATUS.md`, Phase 8 log). Supersedes the Phase 6 colophon and footer (`4cebbdd`): a publication-style introduction, a three-part archive index, all 15 references grouped by chapter, eight photographs as an editorial catalogue in geographic pairs with derived usage links and complete licence records, Art & Creation's converging strands, a title-page imprint, and a branded back-cover footer with five links; reversible scroll-driven motion with immediate focus visibility and complete static fallbacks. Final acceptance corrections F1 (E2E region count 6 → 10) and F2 (footer range `entry 30% entry 100%`). JS +1,451 B / CSS +3,035 B gzip; archive 5,475 px desktop / 7,941 px portrait; footer 543 / 609 px; image transfer +28,818 B desktop / +72,604 B portrait; no new dependencies or image assets. One accepted limitation is carried to 8C.5 as mandatory (item 12); _resolved in 8C.5B (`b79d9cd`) in the tested configurations._
      - **The opening, the Eternal Thread finale, the Living Archive and the cinematic footer are creatively complete** (8D.1B, 8D.1C, 8D.1D.2) and are not to be redesigned during later phases unless a specific defect requires correction.
      - _Historical (before 8D.1D.2):_ The opening and closing are creatively complete (8D.1B, 8D.1C) and are not to be redesigned during later phases unless a specific defect requires correction.
      - **Phase 8D.2 — Cinematic Experience Cohesion** (formerly titled Complete Cinematic Journey): **complete through documentation-only creative closure (Direction A)** after a read-only audit (`PROJECT_STATUS.md`, Phase 8 log; `audit-8d2/`). The four objectives (cross-chapter visual cohesion; more coherent cinematic transitions; consistent editorial presentation; final whole-journey creative closure) are sufficiently satisfied, substantially by earlier phases. No production source change. **The planned creative development is complete**; further discretionary redesign is not recommended. The distant-geometry observation carried from 8C.2.4B is unresolved and goes to Phase 9 (item 14).
      - _Historical (the 8D.2 entry before closure):_ **Phase 8D.2 — Cinematic Experience Cohesion** (formerly titled Complete Cinematic Journey): after 8C.5; not started and not authorised; requires separate approval. Objectives: cross-chapter visual cohesion; more coherent cinematic transitions; consistent editorial presentation; final whole-journey creative closure.
      - _Historical (the 8D.2 entry before 8D.1B):_ Phase 8D.2 — Final cohesive cinematic art direction: after 8C.5; not started.
      - _Historical (the single entry before 8D.1):_ Phase 8D — Final cohesive cinematic art direction. _(Carried forward from 8C.2.4B: distant 3D geometry transitions can be distracting; to be addressed here or in the relevant architectural milestone.)_
  14. Phase 9 — Production readiness and publication (including the reliability investigation of the intermittent `npm run check` unit-test timeout; carried forward from 8C.2.5: the intermittent Perak massif-clearance timeout, the font-loading Back navigation failure at 768px and the earlier Windows file-access error, causes unconfirmed; carried forward from 8C.2.6: the intermittent Penang exhibit idle-draw test failure, cause unconfirmed, and the colophon thumbnail optimisation for direct epilogue access; carried forward from 8C.3B: the newly observed `stationOrder.test.ts` timeout, cause unconfirmed; carried forward from 8C.3C: physical-device performance testing, including the inconclusive mobile-emulation GPU results, and the ordinary parallel check failing twice on the Perak and `stationOrder` timeouts; carried forward from 8C.3D: the `cameraJourney.test.ts` timeout recurrence (also on main in the four archived 8C.1 logs), the ordinary check failing twice, the desktop reverse-scroll GPU cost, the unexplained long forward-sweep intervals and the 17-long-frame stall, the inconclusive mobile-emulation GPU results, and the Kuala Lumpur axe coverage gap (_addressed within its tested scope by 8C.3E: desktop and 360px, discoveries closed and expanded_); carried forward from 8C.3E: the long forward-sweep interval, now located about 0.7 s into the sweep near the Perak → Kuala Lumpur handover, cause unknown, and the Penang idle-draw browser failure (accepted for 8C.3E only); carried forward from 8C.4: the historical Penang dark rendering artefacts near Plates 01·2 and 01·3 (suspected depth-layer cause unconfirmed), the low-tier and six-draw-call performance validation, GPU and frame-pacing measurements, detailed contrast and comprehensive responsive and cross-chapter verification, and the ordinary check failing on the `aria-query` file access and `perakJourney` timeout (sequential exception for 8C.4 only); carried forward from 8D.1: the visible rectangular shading during the desktop opening handover, the first-screen photograph transfer (116,301 B desktop / 152,333 B portrait), continuous-recording, physical-device, cross-browser and GPU verification of the opening, and the ordinary check failing on the `perakJourney` timeout (sequential exception for final-v4 only); carried forward from 8D.1B: the ordinary check failing on the `perakJourney` timeout (sequential exception for `84e91f5` only), one 16 MB available-memory sample during parallel verification (relationship to the timeout not established), the Chromium-only verification of the opening, the scroll-driven departure's dependence on browser support, strand-tracing speed after a resize during the entrance, the partly visible introduction veil in the Penang transition, the CTA lead line touching its first letter on hover, the 4.62:1 minimum portal-label contrast headroom, the first-screen photograph transfer (243,009 B desktop DPR-2 / 152,333 B portrait), and physical-device, broader-browser and GPU verification of the opening; carried forward from 8D.1C: the ordinary parallel check not run on the final source (sequential exception for `408f41b` only; opening, reveals and mobile-composition browser tests last run on the preceding Eternal Thread build), Chromium-only verification of the epilogue, motion reviewed through sampled scroll frames rather than continuous playback, the visual rather than physical 3D-to-SVG epilogue handover, the brief partial opacity during whole-word reveals, the photographic band's remaining gallery cadence, the epilogue image-transfer changes (390 DPR 3 −39,611 B; 1024 DPR 1 +51,486 B), and a focused check that Return to the Beginning cannot be accidentally pointer-activated while transparent, preserving its immediate keyboard-focus visibility (_verified in 8C.5B on Chromium_); carried forward from 8C.5B: the opening portal focus outline partially obscured by the bottom bar at enlarged text and the −8.2 px chapter landing offset at 1440 × 900 with 200% text (to be investigated in 8C.5C or resolved here; both must be addressed or explicitly resolved before publication; _both resolved in 8C.5C (`fddbedc`) in the tested configurations_), the compact panel occupying the entire available reading band on short landscape screens, physical Android and iOS device testing, Safari/WebKit and Firefox compatibility, browser-native enlarged-text preferences, complete unit-suite verification, the ordinary `npm run check` (focused-verification exception for `b79d9cd` only) and complete production browser regression testing; carried forward from 8C.5C: the early photographic image request at 1440 × 900 in `cinematic-plate.spec.ts:48` and `kl-documentary-plate.spec.ts:53` (both also fail on the 8C.5B baseline), the unmeasured after-change short-landscape performance, the absence of continuous screen recording or video-based motion review, software-rendered Chromium evidence only (no physical GPU, Android or iPhone verification), Safari/WebKit and Firefox, browser-native text size, the compact panel occupying the reading band on short landscape screens, the full unit suite, the ordinary `npm run check` and full production browser regression (relevant findings may be investigated during separately approved earlier milestones such as 8C.5D); carried forward from 8C.5D.1 (`a697283`; focused verification only): `cinematic-plate.spec.ts:48` and `kl-documentary-plate.spec.ts:53`, the early photographic image request (both reproduced on the 8C.5B baseline, neither in the 8C.5D.1 focused test set, neither resolved), the full unit suite, the ordinary `npm run check`, full production browser regression, Firefox, Safari/WebKit, browser-native text size, physical Android and iPhone verification, physical GPU performance, short-landscape performance measurement, continuous human motion review, the compact navigation panel occupying the reading band while open, the existing unstyled `<noscript>` notice and the absence of a complete static narrative experience without JavaScript (the no-WebGL experience stays fully readable; the JavaScript-required experience has no static equivalent), and the regenerated JavaScript assets' byte identity, not independently established (non-blocking); screen-reader, physical-device and wider cross-browser verification; all causes unconfirmed). LANDWOVEN is not production-ready.
      - **Phase 9 objectives:** resolve the known reliability failures; investigate the rendering artefacts; performance and memory optimisation; physical-device and cross-browser verification; accessibility verification; licensing and publication readiness. **In progress:** 9A, 9B and 9E complete (9E closed with qualifications, Direction A: no confirmed performance defect requiring production modification under the tested conditions; no performance optimisation); 9C recommended next, not started and not authorised. _(Historical: not started and not authorised when recorded after 8D.2; after 9B, 9E was recommended next.)_
      - **Consolidated Phase 9 inventory (reconciled in Phase 8D.2; `audit-8d2/PHASE9_INVENTORY.md`).**
        - This groups the items above for planning. It removes, merges, waives or resolves nothing, and every item above remains in force.
        - Sources are in brackets.
        - Accepted trade-offs are not mandatory defects. Optional improvements are not publication requirements.
        - **Known defects (reproduced):**
          - **1.** `cinematic-plate.spec.ts:48`, an early photographic image request at 1440 × 900 [8C.5C; also fails on the 8C.5B baseline]. Unresolved; not in the 8C.5D.1 focused test set. _Phase 9B: **verified correction** of the outdated test assumption (the opening portal legitimately requests the 1200w file; the plate stays lazy); `795201d`._
          - **2.** `kl-documentary-plate.spec.ts:53`, the same early image request [8C.5C; 8C.5B baseline]. Unresolved; not in the 8C.5D.1 focused test set. _Phase 9B: **verified correction** of the equivalent Kuala Lumpur test assumption; `795201d`._
          - **3.** Intermittent reliability failures, causes unconfirmed:
            - the Perak massif-clearance / `perakJourney` timeout [8C.2.5 onward];
            - the `stationOrder.test.ts` [8C.3B] and `cameraJourney.test.ts` [8C.3D] timeouts;
            - the Penang exhibit idle-draw failure [8C.2.6];
            - the font-loading Back navigation failure at 768px and the Windows / `aria-query` file-access errors [8C.2.5, 8C.4];
            - so the ordinary parallel `npm run check` fails repeatedly.
            - _Phase 9B: **qualified.** The verification configuration (Vitest `maxWorkers: 3`) and the diagnosed font-loading test synchronisation are corrected, and none of these failures recurred in the 9B.2 ordinary check, regression batches or micro-batches (the Penang idle-draw test passed once). They are not proven permanently eliminated, and the rapid-navigation limitations (intermediate Back landings, unverified visible-content stability, untested rapid repeated navigation, a 60 px limit that may not detect a ~45 px realignment) remain subject to future evidence._
          - **4.** The Penang dark rendering artefacts near Plates 01·2 and 01·3 [8C.4]. The suspected depth-layer cause is unconfirmed. _Phase 9C: **retained as a documented known visual limitation** (Direction A). Cause established (depth writes by the fading near row); also affects the low tier and portrait (around y 3,800–4,000); rated slightly noticeable; the A5 prototype was not adopted (visual change and about 2× Intel render cost)._
          - **5.** Visible rectangular shading during the desktop opening handover [8D.1, 8D.1B]. _Phase 9C: **closed.** The historical rectangle no longer reproduces; the residual PHOTOGRAPHS credit band was accepted by the user (9C.1)._
        - **Unverified requirements:**
          - **6.** The full unit suite. _Phase 9B: **verified**, 506/506 (52 files)._
          - **7.** The ordinary `npm run check`. _Phase 9B: **verified locally** with the approved default of three Vitest workers (exit 0; the command-line override is untested)._
          - **8.** A full production browser regression [8C.5B onward]. _Phase 9B: **verified** as 152/152 accumulated unique passing Chromium instances (sequential batches and micro-batches; not one uninterrupted run, and not cross-browser acceptance)._
          - **9.** Firefox [8B.1 onward]. _Phase 9D: **partially smoke-verified** in Playwright desktop Firefox (loads, WebGL ready, opening rendered); the full journey was not completed because the memory guard stopped both runs. No Firefox defect observed; otherwise unverified._
          - **10.** Safari/WebKit [8B.1 onward]. _Phase 9D: **smoke-verified in Playwright desktop WebKit** (11/11: load, WebGL, navigation, scrolling both ways, epilogue, focus, reduced motion; existing `viewport.webkit.ts` not re-run). Physical Safari and iPhone remain unverified._
          - **11.** Browser-native text sizing [8C.5B onward]. _Phase 9D: **unchanged (open).** The planned Firefox font-size run was not executed (memory); 200% CSS text scaling remains verified in Chromium._
          - **12.** Physical Android and iPhone coverage, and the complete technical device checklist [8C.5D.0; the 8D.2 initial creative review does not cover them]. _Phase 9E: **unchanged (open).** One phone was reviewed positively (9E.1B, user-reported and subjective), but its platform, model, OS and browser were not specified, so neither Android nor iPhone coverage is claimed._
          - **13.** Physical GPU performance and frame pacing [8C.3C onward], including:
            - the Penang low-tier and six-draw-call validation [8C.4];
            - the desktop reverse-scroll GPU cost and the long forward-sweep interval near the Perak → Kuala Lumpur handover [8C.3D, 8C.3E];
            - the inconclusive mobile-emulation GPU results.
            - _Phase 9E: **qualified (partially verified).** Desktop discrete (NVIDIA RTX 5060 Laptop) and integrated (Intel UHD) GPU measurements completed (9E.1A: medians 6.1 / 12.1 ms, no active-scroll frame over 100 ms, 42/42 idle stationary windows; the historical 500–917 ms handover interval did not reproduce). Positive subjective physical-phone performance feedback (9E.1B). Still outstanding: the phone's identity and platform (unspecified), the automatic mobile tier (unverified), measured mobile frame pacing (unavailable), real-device low-tier verification and a human motion review of the Intel Perak → Kuala Lumpur handover hitch._
          - **14.** Short-landscape performance [8C.5C]. _Phase 9E: **qualified (positive subjective observation).** Positive subjective physical-phone landscape scrolling and navigation feedback (9E.1B); emulated landscape measured on the software renderer only (9E.0 L1). The device and viewport dimensions were not specified, no landscape frame timing was measured, and broader Android and iPhone coverage is unverified._
          - **15.** A continuous human motion review [8D.1C onward; 8D.2]. _Phase 9E: unchanged (open); now also carries the human comfort check of the Intel Perak → Kuala Lumpur handover hitch (9E.1A)._ _Phase 9C: **qualified.** One continuous desktop review on NVIDIA rated all 13 areas Good; Intel-specific handover comfort is still not human-reviewed._
          - **16.** The distant-geometry transition observation [8C.2.4B]. Whether it persists is not established; it needs a targeted check within item 15. _Phase 9C: **not reproduced** at sampled positions, and not reported in the human review; the original evidence remains unavailable._
          - **17.** Screen-reader, forced-colours and broader accessibility coverage beyond the tested scope [8A onward]. _Phase 9D: keyboard focus checked in WebKit;; forced colours not run (memory). A screen-reader audit is not performed (qualified)._
          - **18.** Detailed contrast, and comprehensive responsive and cross-chapter verification [8C.4].
          - **19.** The byte identity of the regenerated JavaScript assets is not independently established [8C.5D.1; non-blocking]. _Phase 9E: **closed, resolved and explained.** A direct comparison of the preserved `aed5233` (8C.5B) build with the current build found all five JavaScript chunks of equal size, differing only in embedded hashed filenames; the normalised contents match across the CSS-only development span. A separate build-determinism experiment remains optional and is not required._
        - **Accepted design trade-offs:**
          - **20.** The compact navigation panel covers the reading band while open [8C.5B].
          - **21.** The unstyled `<noscript>` notice [8B.1 onward]. _Phase 9D: **unchanged (accepted for release).** The notice is shown but unstyled._
          - **22.** No complete static narrative without JavaScript; the no-WebGL experience stays fully readable [8C.5D.0]. _Phase 9D: **unchanged.** The no-WebGL fallback stays verified in five Chromium specs._
          - **23.** The existing production chunk-size warning. _Phase 9E: accepted trade-off retained (StageCanvas is lazy, not render-blocking and needed for the first 3D frame; the scenes are already split)._
          - **24.** The first-screen photograph transfer: 243,009 B on desktop at DPR 2, 152,333 B in portrait [8D.1, 8D.1B]. _Phase 9E: accepted trade-off retained, reconfirmed by 9E.0: 243,009 B at 1440 × 900 DPR 2 (desktop), 152,333 B at 390 × 844 DPR 3 (portrait emulation) and 243,009 B at 844 × 390 DPR 3 (short-landscape emulation); AVIF, low priority, not blocking._
          - **25.** The slightly reduced knot visibility beside Lim Jetty at 768 px [8C.5D.1].
          - **26.** Stylised, repetitive procedural architecture, Kuala Lumpur's night atmosphere and the faint city at the Kuala Lumpur exit [8C.2.4B, 8C.2.5, 8C.3E].
          - **27.** The structural selectors of the 8C.5D.1 rule need rechecking when Penang or Kuala Lumpur content changes [8C.5D.1].
        - **Optional improvements:**
          - **28.** Penang's "Look closer" discovery eyebrow, which repeats the exhibit button label [8A limitation 5]. Retained by decision; not a required correction.
          - **29.** The colophon thumbnail optimisation for direct epilogue access [8C.2.6].
          - **30.** The unused former `panorama` layout CSS [8C.2.6].
          - **31.** The manual Pexels source-page and licence-page PDFs [8C.2.6]. _Phase 9F: **closed, not required.** The existing `ASSETS_LICENSES.md` record (source page, licence page, reconfirmation date) establishes the permission; archived PDFs are optional._
      - **Creative restrictions during Phase 9:** technical corrections must preserve the approved creative experience and must not introduce unnecessary visual redesign. Any creative change needs meaningful evidence of a specific weakness and separate approval. Any camera change still needs appropriate physical-device evidence, a separately authorised camera investigation, and a specific implementation and verification plan.
  15. Publication — GitHub repository and GitHub Pages deployment (subject to separate approval), portfolio presentation and project case study. _Phase 9F (2026-12-01): **prepared.** README rewritten; `.github/workflows/deploy.yml` added (gate, then GitHub Pages from `dist/`); base `/landwoven/` requires a repository named `landwoven`. No remote configured; nothing pushed or deployed; awaiting the owner's approval of the repository and publication._
- _Historical (the roadmap recorded after Phase 8C.1, superseded by the order above):_ **Recommended future roadmap (all conditional and unauthorised; each phase needs its own exploration and approval):**
  - **Phase 8C.2: Perak Geological Realism.** Explore a genuinely new geological form generator first (not a retuning of the current cylindrical towers). Optimised authored 3D models may be considered as a fallback only if procedural geometry cannot achieve sufficient visual quality, within the asset budgets (§5.1) and licensing rules. No models or tools are authored, downloaded or installed until approved.
  - **Phase 8C.3: Kuala Lumpur Architectural Realism.**
  - **Phase 8C.4: Penang Environmental Detail and Material Finish.**
  - **Phase 8C.5: Authentic Documentary Photography and Image Resolution Improvements.**
  - **Phase 8C.6: Responsive Cinematic Composition and Gold-Thread Framing.**
  - **Later:** accessibility, browser compatibility, performance reliability (including the `npm run check` unit-test timeouts under load) and publication preparation.
- **Future creative direction: documentary photography earlier in the planning.** Premium documentary photography should be considered earlier in the creative planning of the remaining environments, as large cinematic documentary moments, not decorative backgrounds behind moving 3D geometry. Potential subjects: Penang heritage streets and five-foot ways; the Penang Clan Jetties; authentic Lenggong limestone landscapes; Lenggong panoramic valley scenery; Kampung Baru with Kuala Lumpur's skyline at blue hour. Future photography must prioritise authentic locations, strong photographic composition, high-resolution originals, suitable commercial-use licensing, accurate attribution (`ASSETS_LICENSES.md`), optimised responsive WebP or AVIF exports, and meaningful connections with the existing story and 3D environments. No photographs are authorised for download or implementation. _(Phase 8C.2.2: Direction C and specific photographs approved for future implementation, `DESIGN_SYSTEM.md` §7.1; production downloads await Phase 8C.2.3. Phase 8C.2.3: N1 downloaded and implemented for Perak; no other photograph downloaded. Phase 8C.2.5: no new photograph; the original of the existing 2023 Kampung Baru photograph was re-downloaded from Commons for the re-export. Phase 8C.2.6: no new photograph, download or export; the epilogue reuses existing files.)_
- _Historical (the pre-8C.0 note):_ Phase 8C.0 was to investigate: more natural environmental lighting; more convincing architectural materials; a stronger geological landscape; better contrast between natural materials and the chapter palette colours; more visible 3D environments behind the editorial content; improved mobile visual composition; higher-resolution exports from the approved documentary originals; selective authentic photography where historical evidence is missing; all within the established performance budgets (§5.1). (Natural lighting and the palette contrast were addressed in 8C.1; the rest remain future work.)
- **Perak:** an interpretive open-air Kota Tampan workshop, not a burial or cave-interior reconstruction.
- Material-colour exploration is permitted, subject to visual and readability review.
- **Low tier:** static viewpoints rather than travelling animation.
- The Kuala Lumpur dusk-to-night scroll treatment is deferred to the Kuala Lumpur phase.
- Two additional licensed photographs may be researched later (none downloaded now; any added must be logged in `ASSETS_LICENSES.md`).
- Further chapters require separate visual and performance approval.

---

## 7. Testing, Git workflow, CI and deployment

### 7.1 Testing

| Layer     | Tool                                           | Coverage                                                                                                                                                                                                                            |
| --------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit      | Vitest                                         | `cameraPath` sampling and continuity at chapter boundaries, progress mapping, beat-index resolution, quality-tier selection, content-config validation, token contrast ratios                                                       |
| Component | Vitest + RTL                                   | ChapterRail (`aria-current`, keyboard), MotionToggle, SkipLink, Preloader fallback, hotspot list. R3F is mocked at the `<Stage>` boundary                                                                                           |
| E2E       | Playwright (Chromium; mobile viewport project) | Page loads with no console errors; navigation by clicking chapters and with the keyboard; reduced-motion emulation; WebGL-disabled fallback; axe scan with zero serious or critical violations; screenshots at 390×844 and 1440×900 |

_Phase 7A:_ axe scans wait for a deterministic settled page (no finite document-timeline animation running, scroll unchanged between frames; `settleAnimations` in `e2e/fixtures.ts`), and `expectEntrancesSettled` asserts every text entrance is finite and ends fully shown. No axe rule or threshold is relaxed. Run the E2E suite locally with a controlled worker count (for example `--workers=3`); the default (half the logical cores) oversubscribes memory on some machines.

Scripts: `dev`, `build`, `preview`, `tokens`, `tokens:check`, `format`, `format:check`, `lint`, `typecheck`, `test`, `test:watch`, `test:e2e`, and `check` (tokens:check → format:check → lint → typecheck → test → build). `test:e2e` is separate from `check`.

### 7.2 Git workflow

- `main` is stable and verified. Work happens on feature branches named `feat/phase-N-*`, plus `fix/*` and `chore/*` as needed.
- Commits follow **Conventional Commits** (`feat:`, `fix:`, `docs:`, `perf:`, `test:`, `chore:`, `refactor:`, `ci:`), are small and meaningful, and are made only after you approve the proposed commit.
- **Before every proposed commit:** run tests, typecheck, lint and build, review `git status` and `git diff`, and report what actually ran and the result.
- **Safety:** no destructive commands without approval, never a force-push, never overwrite existing work, and no merge, push, remote creation or deploy without explicit approval.

### 7.3 CI: `.github/workflows/ci.yml`

- Triggers: `push` to `main`, `pull_request` targeting `main`, and manual `workflow_dispatch`.
- Job `quality` on `ubuntu-latest` (20-minute timeout) with Node 24 LTS (`actions/setup-node@v7` with `node-version-file: .nvmrc` and `cache: npm`):
  `npm ci` → `npm run check` → `npx playwright install --with-deps chromium` → `npm run test:e2e` (with `E2E_USE_EXISTING_BUILD=1`, so Playwright serves the `dist/` that `check` built instead of building again). Playwright uses one worker and two retries in CI.
- Artifacts: the Playwright report and test results, uploaded only on failure and kept 7 days.
- A bundle-size check is planned for Phase 2, when the 3D vendor chunk arrives.
- `concurrency` cancels superseded runs. Permissions are `contents: read`.

### 7.4 Deployment: `.github/workflows/deploy.yml`

- Uses the official Pages flow: `actions/configure-pages` → build → `actions/upload-pages-artifact` (`dist/`) → `actions/deploy-pages`.
- Permissions are `pages: write` and `id-token: write`, with environment `github-pages`.
- **Initially `workflow_dispatch` only (manual).** It switches to `push: main` only after you approve.
- Vite `base` comes from `VITE_BASE` (default `/landwoven/`). A `404.html` copy of `index.html` is unnecessary because there's no client-side routing.

### 7.5 Remote setup (later, approval required)

1. You create an empty GitHub repo `landwoven`, either in the web UI or with `gh` after installing it and running `gh auth login`. `gh` is not currently installed.
2. With your approval, I run `git remote add origin …` and you approve the first push of `main`.
3. You enable **Settings → Pages → Source: GitHub Actions**.

---

## 8. Decisions

- Repo name / Pages URL: `landwoven`, giving `https://<user>.github.io/landwoven/` (**approved**).
- Branding `LANDWOVEN.` · tagline `Every Land Has a Story.` · Volume 01 `Threads of the Peninsula`.
- Runtime: Node.js 24 LTS (`.nvmrc`, `engines`). Package manager: npm, with `package-lock.json` committed (**approved**).
- UI: React 19, with React Three Fiber v9 in Phase 2 (**approved**).
- Background audio: off by default, never autoplays; optional Phase 6 enhancement.
- Penang fallback poster: deferred from Phase 3 to Phase 6 as a visual-polish and launch-readiness deliverable (**approved** 2026-11-10). Until then the static woven-thread SVG fallback is the functional fallback; it must be revisited before production launch.
- Perak fallback poster: deferred from Phase 4 to Phase 6, alongside Penang's (**approved** 2026-11-11). The static woven-thread SVG stays the functional fallback, and no-WebGL visitors keep the complete HTML story and heritage discoveries; the poster must be revisited before production launch.
- Perak setting: the **Lenggong Valley** (**approved** 2026-11-10, after Step 4.1). It supersedes the original Kinta Valley concept (karst towers, a cave light shaft, a tin dredge on a mining pond and old-town arches). Kinta's tin-mining history is not part of this chapter and is not mixed into the Lenggong story; it may return only as a separate future concept.
- Kuala Lumpur setting: **Kampung Baru** and the surrounding modern skyline (**approved** 2026-11-11, after Step 5.1). It supersedes the original concept (the muddy confluence at water level, colonial-Moorish arcades and domes at blue hour, and a crane up into a night skyline with flickering windows). The city's wider history, including the confluence its name refers to, is not modelled in 3D and appears in the story only where it is clearly marked as beyond the scene.
- Author name and portfolio links: **placeholders** until provided.
- Phase 7 direction: **Scope B, Extended Thread Route**, Phase 7A first, then a Penang-only Phase 7B proof of concept (**approved** 2026-11-23 as a direction; 7A, 7B, 7C and the 7D Perak proof of concept complete, §6.1).
- Phase 8A documentary storytelling: **Direction C, Hybrid Editorial Journey** (**approved** and complete 2026-11-24, §6.1). Rejected: repeated photographic interactions across chapters, decorative carousels, before/after sliders with unmatched viewpoints, unnecessary zoom and parallax, and added scroll length. Phase 8B.0 was then explored and Phase 8B.1 implemented (below).
- Phase 8C.2 Perak geology: **Direction A, procedural limestone massifs** (**approved** and complete 2026-11-24, §6.1); authored Blender assets not needed now.
- Phase 8C.2.4A camera journey resilience: **D3** (**approved** and complete 2026-11-25; DESIGN_SYSTEM.md §9.12): arrival at the passage start, `PASSAGE_SHARE = 0.15`, a passage-end landmark and the portrait exit anchor. D2 rejected. Penang photography: **Direction B** selected for Phase 8C.2.4B (since implemented, below).
- Phase 8C.2.4B Penang photography: **Direction B** (**approved** and complete 2026-11-25; DESIGN_SYSTEM.md §7.3): the shophouses as the full-width cinematic Plate 01·1, the five-foot way unchanged as 01·2, Lim Jetty as the secondary 01·3 beside Beat 03; Beat 02's top alignment and asymmetric space deliberately retained. Next: Phase 8C.2.5 Kuala Lumpur photography (proposed, not started; since implemented, below).
- Phase 8C.2.5 Kuala Lumpur photography (**approved** and complete 2026-11-25; DESIGN_SYSTEM.md §7.4): Plate 03·2 as a framed cinematic window between Beats 03 and 04, about 66vw (the 84vw starting point not adopted), 2:1 desktop and 4:3 phone crops and a narrowed short-landscape window; the desktop growth of about 0.75 screens accepted. Next: Phase 8C.2.6 epilogue photographic refinement (proposed, not started; since implemented, below).
- Phase 9B Functional Reliability (**accepted** and integrated 2026-11-30; `795201d`): test-only corrections for F1–F4 and Vitest `maxWorkers: 3`, with no production change; accepted on 152/152 accumulated sequential Chromium coverage, the ordinary `npm run check` (506/506) and a byte-identical build. Phase 9E (Performance) is recommended next and is not authorised.
- Phase 9E Performance (**closed with qualifications** 2026-12-01; Direction A): retain the production implementation with no performance optimisation (no bundle restructuring, photography compression, scene simplification, camera, GSAP, quality-tier, prewarming or chunk-warning threshold change). Based on the 9E.0 software audit, the 9E.1A NVIDIA and Intel desktop GPU verification and the 9E.1B user-reported subjective phone review, no confirmed performance defect requiring production modification was established under the tested conditions. Universal device performance and complete physical-hardware acceptance are not claimed; the Intel handover hitch and the scroll-handler style recalculation remain open observations. Phase 9C (Visual and Rendering Quality) is recommended next and is not authorised.
- Phase 8D.2 Cinematic Experience Cohesion: **Direction A, creative closure without production source changes** (**approved** 2026-11-30; `PROJECT_STATUS.md`, Phase 8 log). The planned creative development is complete, and all existing creative decisions remain approved. Penang's "Look closer" label is retained. The initial device review is positive but is not technical acceptance. Phase 9 is next and is not authorised; publication readiness is unverified.
- Phase 8C.5D.1 final mobile cinematic polish (**approved** and integrated 2026-11-30; DESIGN_SYSTEM.md §13.8; `a697283`), after the read-only 8C.5D.0 audit.
  - Penang P3 and Kuala Lumpur K2 selected; K1 rejected (beat crowding, loses the tablet composition). Ordinary reading gaps kept; the approved visual foundation (Perak, camera, lighting, short landscape, desktop) preserved.
  - The structural selectors must be rechecked when Penang or Kuala Lumpur content changes; the slightly reduced knot visibility beside Lim Jetty at 768 px is accepted.
  - No further discretionary mobile redesign is planned unless significant new evidence emerges. Physical-device acceptance is pending.
- Phase 8C.5C composition: **The World Between the Words** (**approved** and complete 2026-11-30; DESIGN_SYSTEM.md §13; `fddbedc`).
  - Cinematic text veils below 64rem: eased vertical feathers; Penang 80%, Perak 70%, Kuala Lumpur 65%; opening and epilogue unchanged.
  - Environmental windows between later beats and cinematic photographs; composed portrait arrival window 40svh; short-landscape left column with a directional veil.
  - Captions, scene labels, photographs, exhibits, camera and motion unchanged; the 8C.5B findings A and B resolved in the tested configurations.
  - Do not lighten Penang further, shorten the landscape windows or convert captions and labels into veils without a new approval.
- Phase 8C.5B navigation: **Adaptive Cinematic Navigation** (**approved** and complete 2026-11-30; DESIGN_SYSTEM.md §12; `b79d9cd`).
  - Desktop, portrait and compact modes; compact is `(width < 64rem) and (height < 34rem)`, the 8C.5A height rule plus an approved width condition.
  - Content-sized chrome with measured scroll offsets; a compact chapter-aware contents panel.
  - Return to the Beginning pointer safety.
  - Resolves the 8D.1D.2 footer limitation in the tested configurations.
  - Focused-verification exception for this milestone only.
- Phase 8D.1D + 8D.1D.2 archive and footer: **the Living Archive Collector's Edition and cinematic footer** (**approved** and complete 2026-11-30; DESIGN_SYSTEM.md §10.14; `24fc3e2`), superseding the Phase 6 colophon and footer (§10.9, historical); F1 and F2 approved; the sequential verification exception applies to this commit only. The 844 × 390 200%-text navigation obstruction is accepted for this milestone only and is a mandatory Phase 8C.5 requirement, to be resolved before publication. The archive and footer are creatively complete.
- Phase 8D.1C epilogue: **the Eternal Thread cinematic finale** (**approved** and complete 2026-11-29; DESIGN_SYSTEM.md §10.13; `408f41b`), consolidating Final Weave, Eternal Thread and Signature Finale Polish and superseding the 8B.1 closing convergence and the 8C.2.6 4:3 memory frames. The epilogue is creatively complete; no further epilogue redesign is authorised. The opening and closing are not to be redesigned unless a specific defect requires correction. Next: Phase 8C.5 (recommended; not started or authorised).
- Phase 8D.1B opening: **the Woven Gateway with signature cinematic motion, "The Thread Comes Alive"** (**approved** and complete 2026-11-29; DESIGN_SYSTEM.md §10.12; `84e91f5`), superseding the 8D.1 photographic horizon (final-v4) and the intermediate Woven Gateway and Living Atlas stages. The opening is creatively complete; no further opening redesign or animation refinement is authorised. Next candidate: Phase 8C.5 (not started).
- Phase 8C.2.6 epilogue photography (**approved** and complete 2026-11-25; DESIGN_SYSTEM.md §7.6): E·2 the Lenggong aerial (Pexels Licence) in place of Gua Kajang, E·1 Penang Street and E·3 the 2010 house kept, consistent CSS-only 4:3 frames, no new exports; the colophon thumbnail optimisation deferred to Phase 9. The cinematic documentary photography workstream is complete. Next: Phase 8C.3A Kuala Lumpur architectural realism exploration (proposed, not started).
- Phase 8C.3E Kuala Lumpur composition (**approved** and complete 2026-11-27; DESIGN_SYSTEM.md §9.16): editorial refinement only (the column wash set aside in Kuala Lumpur on desktop, local opening protection, wider discovery falloff); the exit options A and B rejected; Kuala Lumpur's major creative development complete.
- Phase 8C.3 Kuala Lumpur architecture: **Direction B, the cinematic architectural miniature** (**approved** 2026-11-25, §6.1), with the L1 generic tapering pair (no star plan, skybridge or pinnacle rings; not a Petronas replica), no telecommunications tower, and city-geometry maximums of 6k / 10k / 14k triangles (§5.1). Phase 8C.3B skyline **approved** and complete (DESIGN_SYSTEM.md §9.13): six building families, floor spacing 0.20, the current cone and mast and lit-window density retained; no further landmark-specific detailing authorised. Next: Phase 8C.3C (not started; since implemented, below). Phase 8C.3C Kampung Baru architecture and vegetation **approved** and complete 2026-11-26 (DESIGN_SYSTEM.md §9.14): the five house families (H1–H5), trees 7 → 10, palms 5 → 6, four banana clumps; preferred working ceilings of 5,000 / 8,500 / 12,000 triangles introduced beside the unchanged maximums (§5.1); the H3/H5 similarity from the raised station and the slightly higher portrait station C thread occlusion accepted. Next: Phase 8C.3D materials, lighting and atmosphere (proposed, not started; since implemented, below). Phase 8C.3D materials, lighting and atmosphere **approved** and complete 2026-11-26 (DESIGN_SYSTEM.md §9.15): **L2, the cinematic blue hour** (L1 and L3 not adopted); the shared light rig unchanged to preserve the gold thread. Next: Phase 8C.3E Kuala Lumpur cinematic journey and editorial composition (proposed, not started).
- Phase 8C.2.2 photography: **Direction C, restrained thread-led documentary photography** (**approved** 2026-11-24 for future implementation; DESIGN_SYSTEM.md §7.1). Approved photographs: N1, Kz Chai's Lenggong aerial (Pexels Licence, to be reconfirmed); N2, HundenvonPenang's Lim Jetty (CC BY-SA 4.0); enlargements of the existing Penang shophouse and 2023 Kampung Baru photographs. Image budget: 500 KB per chapter of cold-cache photographic transfer at 1440px, DPR 2, AVIF and WebP measured separately, exceptions by approval.
- Phase 8C natural light and atmospheric depth: **Direction A2, Natural Light & Air** (**approved** and complete 2026-11-24, §6.1); new Perak geology (Direction B) deferred to a conditional 8C.2 that starts with a new form generator.
- Phase 8B cinematic opening and closing: **Direction A2** opening, **E1** scroll-drawn closing convergence and an instant return (**approved** and complete 2026-11-24, §6.1). The hero stays typographic; photographic hero previews (Directions B and C) and the return re-tie were rejected. Phase 8C.0 is not started.
