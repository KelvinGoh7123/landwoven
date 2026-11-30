# LANDWOVEN — Design System

> Editorial atlas meets woven textile.

## 0. Brand

| Element  | Text                                                                                                        | Treatment                                                                                       |
| -------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Wordmark | **LANDWOVEN.**                                                                                              | Fraunces, tracked caps; the closing full stop is part of the mark and is set in `--thread-gold` |
| Tagline  | _Every Land Has a Story._                                                                                   | Fraunces italic                                                                                 |
| Volume   | Volume 01: _Threads of the Peninsula_                                                                       | Mono eyebrow + Fraunces title                                                                   |
| Chapters | 01 Penang: _The Streets of Memory_ · 02 Perak: _The Echoes of Time_ · 03 Kuala Lumpur: _Between Two Worlds_ | See §8 ChapterTitle                                                                             |

The experience is one continuous, scroll-driven 3D camera journey, and the woven thread (Principle 2) connects the chapters.

## 1. Principles

1. **Monograph, not a microsite.** Treat each screen like a spread in a printed heritage book: very large serif display type, generous margins, hairline rules, numbered captions and quiet confidence.
2. **The thread is the protagonist.** One luminous line (`--thread-gold`) runs through the UI and every 3D scene. It draws progress, links chapters, underlines focus and braids the epilogue together, echoing _songket_ weaving.
3. **The land leads, the UI recedes.** The interface stays mostly monochrome (ink and paper), and the colour comes from each chapter's world.
4. **Slow is luxurious.** Motion is weighted and eased, and never bouncy. Nothing moves without a reason.
5. **Respectful specificity.** Use real place names, Malay terms where they belong (_kaki lima_, _kampung_) and factual captions, with stylised but never caricatured depictions.

---

## 2. Colour

**Single source of truth:** all tokens (colour, type, space, motion, radii, layers, focus) are defined once in `src/styles/tokens.ts`. Running `npm run tokens` generates `src/styles/tokens.css`, which holds the CSS custom properties named in this document plus the Tailwind `@theme` mapping. Never edit the generated file by hand. `npm run build` runs `tokens:check` and fails if the CSS is stale. Three.js materials import the same values from `tokens.ts`.

### 2.1 Core

| Token                  | Hex       | Use                                         |
| ---------------------- | --------- | ------------------------------------------- |
| `--ink`                | `#14110F` | Primary text on light; dark backgrounds     |
| `--ink-soft`           | `#2A2622` | Secondary dark surfaces                     |
| `--paper`              | `#F2EDE4` | Light background; text on dark              |
| `--bone`               | `#D9D0C1` | Rules, subtle fills, muted text on dark     |
| `--mist`               | `#8C8A85` | Tertiary text on dark only (check contrast) |
| `--thread-gold`        | `#C9A24A` | Signature thread, focus ring, accents       |
| `--thread-gold-bright` | `#E6C26B` | Thread glow / emissive                      |

### 2.2 Chapter palettes

The active palette is applied by setting `data-chapter="penang|perak|kuala-lumpur"` on `<html>`, which remaps the semantic tokens `--chapter-bg`, `--chapter-fg`, `--chapter-accent`, `--chapter-accent-2` and `--chapter-shadow`. `App.tsx` sets it from the active chapter. Outside the chapters it sets `data-palette="opening"` (the hero) or `data-palette="epilogue"` instead, which maps the same roles to ink (§10.1).

**Palette swaps (Phase 6).** Text colour never animates. Every palette the page shows is dark with paper text, so after the first (instant) swap `App.tsx` sets `data-palette-transition="blend"` and the background blends over `--dur-slow` with `--ease-weave`. The blend animates the `--chapter-bg` role itself, registered as a `<color>` with `@property` in `globals.css`, so every surface that uses it (the page, header, chapter bar, rail wash, text scrims and panels) changes in step. Browsers without `@property` fall back to an instant, still coherent, swap. A light palette must always swap instantly, because a crossfade between light and dark would pass through unreadable contrast.

_History:_ until Phase 6 the hero and epilogue used the light default (paper background, ink text), and swaps between it and a chapter were instant. The light `defaultTheme` remains in `tokens.ts`, but the page no longer shows it: `index.html` starts with `data-palette="opening"` before any script runs.

**Penang: The Streets of Memory** (dusk shophouse pastels)

| Token             | Hex       | Role                     |
| ----------------- | --------- | ------------------------ |
| `--pg-indigo`     | `#2E3A6B` | Dusk sky, deep accent    |
| `--pg-terracotta` | `#B5573B` | Roof tiles, warm accent  |
| `--pg-celadon`    | `#9DB8A6` | Pastel façade            |
| `--pg-ochre`      | `#D9A55B` | Pastel façade, lamplight |
| `--pg-lantern`    | `#D8452F` | Lanterns (emissive)      |
| `--pg-sea`        | `#3B5B6E` | Strait water             |

**Perak: The Echoes of Time** (Lenggong Valley: forested granite ranges, limestone, jade mist)

| Token            | Hex       | Role                                                    |
| ---------------- | --------- | ------------------------------------------------------- |
| `--pk-limestone` | `#BFB8A8` | Bare limestone walls of the towers                      |
| `--pk-jade`      | `#3F6B5C` | Forest on the ranges and tower tops, mist tint          |
| `--pk-tin`       | `#7D8288` | Weathered grey stone and mineral surfaces (legacy name) |
| `--pk-cave`      | `#1E2420` | Chapter background, deep shade in the valley            |
| `--pk-shaft`     | `#F0E3C0` | Pale light, chapter accent                              |
| `--pk-pond`      | `#5E6E63` | River water, hazy far ridges (legacy name)              |

`pk-tin` and `pk-pond` are legacy names from the superseded Kinta Valley concept (PROJECT_PLAN.md §8), kept for compatibility; their colour values are unchanged.

**Kuala Lumpur: Between Two Worlds** (Kampung Baru and the surrounding towers)

| Token           | Hex       | Role                    |
| --------------- | --------- | ----------------------- |
| `--kl-river`    | `#6B5A3E` | Timber, posts, ground   |
| `--kl-brick`    | `#A4553A` | Clay-toned house roofs  |
| `--kl-dome`     | `#D6C7A1` | Plaster, lit tower tops |
| `--kl-glass`    | `#5B8FB0` | Tower glass             |
| `--kl-tungsten` | `#E3A857` | Window light (emissive) |
| `--kl-night`    | `#0D1424` | Sky, deep shadow        |

`kl-river`, `kl-brick` and `kl-dome` are legacy names from the superseded confluence and colonial-Moorish concept (PROJECT_PLAN.md §8), kept for compatibility; their colour values are unchanged.

**Semantic chapter roles (approved)**

These are defined in `chapterThemes` / `defaultTheme` in `src/styles/tokens.ts`; the opening and epilogue roles are set in `src/styles/layout.css` (`:root[data-palette]`). They reference the palette tokens above and never introduce new values.

| Context (`data-chapter`)          | `--chapter-bg` | `--chapter-fg` | `--chapter-accent` | `--chapter-accent-2` | `--chapter-shadow` |
| --------------------------------- | -------------- | -------------- | ------------------ | -------------------- | ------------------ |
| _(none: light default)_           | `paper`        | `ink`          | `thread-gold`      | `bone`               | `ink-soft`         |
| `data-palette` opening / epilogue | `ink`          | `paper`        | `thread-gold`      | `bone`               | `ink-soft`         |
| `penang`                          | `pg-indigo`    | `paper`        | `pg-lantern`       | `pg-ochre`           | `pg-sea`           |
| `perak`                           | `pk-cave`      | `paper`        | `pk-shaft`         | `pk-jade`            | `ink`              |
| `kuala-lumpur`                    | `kl-night`     | `paper`        | `kl-tungsten`      | `kl-glass`           | `ink`              |

Every `bg`/`fg` pair is an approved AA text pair (§2.3). **Accents are not automatically accessible.** When an accent colour is used for text, borders, buttons or any other meaningful UI element, check its contrast against the actual background it sits on: 4.5:1 for body text, 3:1 for large text and non-text UI (WCAG 1.4.3 and 1.4.11). Add the pair to `approvedTextPairs` in `tokens.ts` once it's verified.

### 2.3 Contrast rules (WCAG 2.2 AA)

- Body text needs 4.5:1 or better, and large text (24px+, or 18.66px+ bold) needs 3:1 or better.
- Approved text pairs: `ink/paper`, `paper/ink`, `bone/ink`, `paper/kl-night`, `paper/pg-indigo`, `paper/pk-cave`, `ink/pk-limestone`, `ink/kl-dome`.
- `--thread-gold` and `--mist` are **not** for body text on `--paper`. They're for accents and large type on dark only.
- Text over the 3D Canvas always sits on a scrim (`--scrim` gradient) or a solid panel, never directly on moving imagery. _Since Phase 6I.5, on desktop:_ a feathered column wash or veil (§11) in place of rectangular panels.
- These pairs are enforced by `src/styles/contrast.test.ts`.

---

## 3. Typography

| Role           | Family                                  | Fallback                | Notes                                                                         |
| -------------- | --------------------------------------- | ----------------------- | ----------------------------------------------------------------------------- |
| Display        | **Fraunces** (variable: `opsz`, `wght`) | Georgia, serif          | Optical size high and weight 300–500 for titles; italic for chapter subtitles |
| Body / UI      | **Inter** (variable)                    | system-ui, sans-serif   | Weights 400 and 500                                                           |
| Caption / meta | **JetBrains Mono**                      | ui-monospace, monospace | Uppercase, `letter-spacing: 0.08em`                                           |

All three are under the SIL Open Font License, self-hosted through `@fontsource-variable/*`, with `font-display: swap` and a preload for Fraunces.

**Font files (approved).** These are declared in `src/styles/fonts.css`, Latin subset only:

| Face                   | Fontsource file                          | Axes           | Size  |
| ---------------------- | ---------------------------------------- | -------------- | ----- |
| Fraunces, normal       | `fraunces-latin-standard-normal.woff2`   | `opsz`, `wght` | 67 KB |
| Fraunces, italic       | `fraunces-latin-standard-italic.woff2`   | `opsz`, `wght` | 82 KB |
| Inter, normal          | `inter-latin-wght-normal.woff2`          | `wght`         | 48 KB |
| JetBrains Mono, normal | `jetbrains-mono-latin-wght-normal.woff2` | `wght`         | 40 KB |

The Fraunces `SOFT` axis is intentionally **not** used. It ships only in Fontsource's "full" files, which cost about +54 KB (normal) and +68 KB (italic) and add an unused `WONK` axis. Optical sizing (`font-optical-sizing: auto`, the browser default) supplies the display contrast at large sizes. Don't add other subsets, styles or "full" files without a design decision.

### 3.1 Fluid type scale (min 360px → max 1440px)

| Step | Token       | Min → Max  | Use                                     |
| ---- | ----------- | ---------- | --------------------------------------- |
| -1   | `--step--1` | 12 → 13px  | Mono captions, legal                    |
| 0    | `--step-0`  | 16 → 18px  | Body                                    |
| 1    | `--step-1`  | 19 → 22px  | Lead paragraph                          |
| 2    | `--step-2`  | 23 → 28px  | Beat headings                           |
| 3    | `--step-3`  | 28 → 38px  | Section subtitles                       |
| 4    | `--step-4`  | 34 → 54px  | Chapter place name                      |
| 5    | `--step-5`  | 41 → 80px  | Chapter title                           |
| 6    | `--step-6`  | 49 → 120px | Hero line                               |
| 7    | `--step-7`  | 56 → 200px | Wordmark / chapter numerals (~14vw cap) |

- Line height is 1.55 for body, 1.1 for headings and 0.9 for display.
- Body line length is capped at `--measure: 62ch`.
- Display tracking is `-0.02em` and mono tracking is `+0.08em`.

---

## 4. Space, grid and layout

- **Spacing scale (4px base):** `--space-1` 4 · `2` 8 · `3` 12 · `4` 16 · `5` 24 · `6` 32 · `7` 48 · `8` 64 · `9` 96 · `10` 128 · `11` 192.
- **Section rhythm:** fluid `--space-section: clamp(96px, 16vh, 192px)`.
- **Grid:** 12 columns on desktop (1440px max content width, 24px gutter), 8 on tablet and 4 on mobile. The page gutter is `clamp(16px, 4vw, 64px)`, with **16px at minimum on phones** and no horizontal scroll.
- **Breakpoints:** `sm 480` · `md 768` · `lg 1024` · `xl 1280` · `2xl 1536`.
- **Story layout:** beats sit in alternating columns (cols 1–5 or 8–12) on desktop and stack full-width over a bottom scrim on mobile.

### Z-layers

| Token         | Value | Layer                        |
| ------------- | ----- | ---------------------------- |
| `--z-stage`   | 0     | 3D Canvas                    |
| `--z-scrim`   | 5     | Gradients behind text        |
| `--z-content` | 10    | Story DOM                    |
| `--z-chrome`  | 20    | Header, ChapterRail, toggles |
| `--z-overlay` | 30    | Menu, preloader              |
| `--z-skip`    | 40    | Skip link                    |

---

## 5. Shape, lines and texture

- **Radii:** `--radius-0: 0` is the default, because the style is editorial and square-edged. `--radius-pill: 999px` is for toggles only.
- **Rules:** a 1px hairline at `color-mix(in oklab, currentColor 30%, transparent)`, and a thread rule of 1.5px `--thread-gold`.
- **Grain:** a full-screen SVG noise overlay at 4–6% opacity (CSS, not WebGL), disabled when the user prefers reduced transparency or reduced data.
- **Vignette / scrim:** `--scrim: linear-gradient(to top, rgb(0 0 0 / .55), transparent 60%)`.
- **Numerals:** chapter numbers are always two digits ("01"), set in Fraunces italic with the optical size at its highest.

---

## 6. Motion

| Token              | Value                          | Use                         |
| ------------------ | ------------------------------ | --------------------------- |
| `--ease-weave`     | `cubic-bezier(.65, 0, .35, 1)` | Default in-out              |
| `--ease-out-silk`  | `cubic-bezier(.16, 1, .3, 1)`  | Reveals                     |
| `--ease-in-thread` | `cubic-bezier(.7, 0, .84, 0)`  | Exits                       |
| `--dur-fast`       | 200ms                          | Hover, focus                |
| `--dur-base`       | 400ms                          | UI transitions              |
| `--dur-slow`       | 800ms                          | Palette swaps, text reveals |
| `--dur-cinematic`  | 1600ms                         | Thread draws, title cards   |

**Rules**

- Text reveals use opacity combined with an 8–16px translate or a line mask (clip-path), and are staggered 60ms per line.
- Camera motion is always scroll-scrubbed and damped, **never autoplayed**.
- Scene motion (Phase 6I.4, §9.5) is either tied to the reading position or a single finite moment that plays once and settles. There is no continuous ambient or looping scene motion, and nothing renders once the scene is still.
- No bounce or overshoot, and no motion faster than 200ms on large elements.
- **Reduced motion:** all transforms become opacity crossfades at 200ms or less; the camera snaps to the per-beat keyframes; environmental scene motion is off and every scene shows its settled frame (§9.5); and the thread draws appear already complete.

### 6.1 Editorial reveals (approved, Phase 6E)

Chapter openings and story-beat headings make a once-only entrance the first time they come into view. Every value is set in `layout.css` (the "editorial reveals" block); `src/app/reveals.ts` decides when.

| Starts                | Element         | Motion                                                 | Duration, easing             |
| --------------------- | --------------- | ------------------------------------------------------ | ---------------------------- |
| 0ms                   | Chapter numeral | Rises from behind a mask, fading in over its first 40% | `--dur-slow`, silk           |
| 160ms                 | Place label     | Fade, rise 8px (`--space-2`)                           | 600ms, silk                  |
| 240ms + 60ms per word | Chapter title   | Each word rises from behind its own mask               | `--dur-slow`, silk           |
| 480ms                 | Gold rule       | Draws from the left (`scale`), fading in over 20%      | `--dur-slow`, `--ease-weave` |
| 0ms                   | Beat eyebrow    | Fade, rise 8px                                         | 600ms, silk                  |
| 60ms                  | Beat heading    | Fade, rise 12px (`--space-3`)                          | `--dur-slow`, silk           |

- **Photographs (Phase 6G):** an exhibition plate (§8) opts in with `data-reveal`. From 120ms its photograph is unveiled top-down (`plate-unveil`, a `clip-path` inset, 900ms, silk) while the plate's gold thread draws (`--dur-slow`, `--ease-weave`). Before it plays, the image is hidden with opacity, never a full clip: a fully clipped image never intersects the viewport, so native lazy loading would not fetch it and the unveil would uncover an empty frame. Plates inside a discovery panel and the colophon thumbnails make no entrance.
- **What never animates:** body copy, captions, plate numbers and credits, discoveries, the hero (§10.2.1), the epilogue's text and the 3D Stage.
- **Masks:** word-level, not line measurement. Each title word is an `inline-block` span separated by ordinary spaces, so wrapping, spacing and the heading's accessible name are unchanged at every width and at 200% text. The `clip-path` insets are negative so ascenders, descenders and italics are never cut, and they apply only while an entrance plays.
- **When:** one shared IntersectionObserver watches the visible band between the bottom of the fixed header and the top of the mobile chapter bar (re-measured when either resizes). A block plays when its top is 12% inside the band, or after resting 600ms just inside its bottom edge. A sweep when scrolling ends reveals anything visible or passed.
- **Once only:** the states are `play`, `instant` and `done`, and a block never returns to hidden. Blocks reached by scrolling up, by Back/Forward or by a restored reload appear at once; chapter-link and deep-link destinations play on arrival.
- **Safe by default:** content is hidden only after `<html data-reveals="armed">` is set, and only on screen media. Without JavaScript or IntersectionObserver, if setup fails, in print, without WebGL and under reduced motion, everything is shown. Reducing motion part-way completes every entrance at once.
- **Cost:** opacity, transform and `clip-path` only. There is no layout change, per-frame work or scroll hijacking, and the 3D Stage is untouched.

---

## 7. Iconography and imagery

- Icons are 1.5px-stroke line icons drawn in-house as inline SVG, using only a minimal set: menu, close, sound, motion, arrow and external link.
- Imagery is our own renders (posters and OG images) plus a small set of documentary photographs of the real places (Phase 6). The photographs are openly licensed, checked for provenance, recorded in `ASSETS_LICENSES.md` and credited visibly where they appear (§10.5). There is no generic stock photography, and photographs are never placed on the WebGL canvas. _(Phase 8C.2.3: one located documentary photograph is used under the Pexels Licence, not an open licence: the Lenggong aerial, §7.2; it is recorded and credited in the same way.)_
- Maps are stylised outlines traced by hand from public-domain or open data (Natural Earth, which is public domain), and credited.

### 7.1 Cinematic documentary photography (approved direction, Phase 8C.2.2; Perak implemented in Phase 8C.2.3, Penang in Phase 8C.2.4B, Kuala Lumpur in Phase 8C.2.5, the epilogue in Phase 8C.2.6)

Direction C: **restrained, thread-led documentary photography.** The objective is to connect the interpretive 3D environments with authentic photographs of the real places through cinematic editorial transitions, so the photographs become moments to stop and look, not decoration. Approved 2026-11-24 for future implementation (Phase 8C.2.3 onwards); nothing below is implemented yet. Review: `LANDWOVEN-Review/Premium-Cinematic-Photography/PROPOSAL.md`, `PHOTO_SHORTLIST.md`. _(Phase 8C.2.3: the Perak moment and the shared component are implemented, §7.2; Penang, Kuala Lumpur and the epilogue are not. Phase 8C.2.4B: Penang implemented, §7.3; Kuala Lumpur and the epilogue are not. Phase 8C.2.5: Kuala Lumpur implemented, §7.4; the epilogue is not, §7.5. Phase 8C.2.6: the epilogue implemented, §7.6; the direction is complete, §7.7.)_

- **Transition principles:**
  - The gold thread leads into each photographic moment (it draws a line, and the photograph opens beneath it).
  - Photographs appear on an **opaque backing**. Documentary photographs are never composited behind moving 3D geometry.
  - Restrained, reversible, scroll-driven reveals; no carousels, generic galleries or excessive parallax.
  - Each photograph is labelled "Documentary photograph"; the 3D keeps its "Interpretive landscape" label, so the two are never confused.
  - Reduced-motion, low-tier and no-WebGL access are preserved (the photograph is plain DOM, shown without animation where motion is reduced).
  - No additional 3D camera travel. About three additional viewport heights in total across the site are acceptable, if justified by the photographic experience.
- **Perak:** a full-width documentary landscape reveal after Camera B, using **N1**, _Aerial View of Lenggong, Perak, Malaysia Landscape_ by **Kz Chai** ([Pexels 34087031](https://www.pexels.com/photo/aerial-view-of-lenggong-perak-malaysia-landscape-34087031/), 4000 × 2250), a located documentary photograph rather than generic stock (§7). The Pexels Licence must be reconfirmed before production use, with the source and licence evidence preserved, and the photographer credited. The caption must not identify the lake without verification and must not describe the visible hills as limestone massifs. The existing Gua Kajang archaeology exhibit is preserved.
- **Penang:** a full-width architectural moment, enlarging the existing shophouse photograph from its original source (vehicles cropped where the composition permits, never digitally removed). **N2**, _Lim Jetty in George Town, Penang_ by **HundenvonPenang** (CC BY-SA 4.0, 6792 × 5094), as a secondary panoramic documentary exhibit in Beat 03; a 1600 px export is preferred, subject to quality and performance. CC BY-SA attribution, source links, adaptation records and the applicable ShareAlike requirements are preserved. The five-foot-way exhibit and its guided discovery are kept; unnecessary duplicate photographs are avoided. _(Phase 8C.2.4A: **Direction B selected** for Phase 8C.2.4B, not started: the enlarged shophouse photograph as the main full-width plate and Lim Jetty beside Beat 03 as the secondary plate; scope in `PROJECT_PLAN.md` §6.1. Phase 8C.2.4B: implemented, §7.3; Lim Jetty exported at up to 1200 px, which its frame needs.)_
- **Kuala Lumpur:** the existing 2023 Kampung Baru skyline photograph, enlarged into a large cinematic framed window, keeping its authentic daylight appearance (never converted into a night scene). _(Historical: proposed as Phase 8C.2.5, not started; `PROJECT_PLAN.md` §6.1. Phase 8C.2.5: implemented, §7.4, as a framed window of about 66vw rather than the 84vw starting point.)_
- **Opening and epilogue:** the typographic opening is preserved. The Perak epilogue memory will be replaced with N1 when the photography implementation reaches the epilogue. _(Phase 8C.2.3: not replaced; Gua Kajang remains the Perak memory, E·2. Any replacement needs separate approval. Phase 8C.2.6: replaced; the Lenggong aerial (N1) is now E·2 and Gua Kajang stays Plate 02·2, §7.6.)_
- **Rejected:** swimming-pool skyline photographs, Lenggong town street photographs, additional decorative detail photographs (for now), photography behind 3D geometry, AI-generated images presented as documentary evidence, generic galleries and carousels.
- **Asset budget:** the 500 KB per-chapter image budget means the **actual cold-cache photographic transfer bytes at 1440 CSS pixels and DPR 2**, including existing and new photographs in that chapter (not the sum of every stored responsive variant). AVIF and the WebP fallback are measured separately. Any necessary exception needs explicit approval; photographic quality is not sacrificed merely to meet the number. Responsive AVIF with WebP fallback, art-directed mobile crops, lazy loading and reserved dimensions are preferred. _(Perak, Phase 8C.2.3: 304,004 B with AVIF, 336,122 B with WebP. Penang, Phase 8C.2.4B: 483,230 B with AVIF, 473,696 B with WebP. Kuala Lumpur, Phase 8C.2.5: 359,084 B with AVIF, 424,556 B with WebP.)_

### 7.2 Cinematic documentary plate (approved, Phase 8C.2.3 + 8C.2.3B)

The implementation of §7.1, first used for Perak (`src/components/story/CinematicDocumentaryPlate.tsx`, configured by `ChapterContent.reveal` in `story.ts`; the "Cinematic documentary plates" block in `layout.css`). Reusable for the remaining chapters without code changes.

- **Compositions:** `full`: on desktop (from 64rem) the photograph spans the window less its gutters, taking in the scene reserve; below 64rem it runs edge to edge, with the label and caption in the gutters. `framed`: a window of at most 84% of the chapter width with a hairline gold frame (for later chapters, e.g. Kuala Lumpur; used by Kuala Lumpur since Phase 8C.2.5, §7.4).
- **Ground:** a solid band of the chapter colour across the window (a border-image outset, so it never widens the page), feathered above and below; the documentary photograph is never seen through or over the 3D scene. The band's feather replaces most of the section gap above it.
- **Frame and art direction:** per composition, wide and narrow aspect and focal point (`object-fit: cover` from the one export). Desktop height is the lesser of width ÷ ratio and a cap: **68svh** (approved; about 1324 × 612 px at 1440 × 900; 60svh and 72svh rejected, see `PROJECT_STATUS.md`). Perak: wide 2:1 at 50% 24%, narrow 4:3 at 56% 60%.
- **Images:** AVIF `<source>` with WebP `<img>`, 480–2400 px, `sizes` from `CINEMATIC_SIZES` (at 1440 and DPR 2 the full plate takes the 2400w file). The frame reserves its space; the image is created within 0.75 viewport and decodes asynchronously.
- **Label and caption:** "Plate NN·N · Documentary photograph" above (the number links to its colophon credit), then a museum label: the caption large and italic with a gold rule at its side, and the full credit beside it on desktop (beneath on phones).
- **Handover (motion):** a curved gold lead-in (an SVG path with a constant stroke, `aria-hidden`) comes down from the right and resolves into a straight divider above the photograph; the photograph opens downwards beneath it from a slight fade, starting while the divider is still drawing. CSS scroll-driven animations on the frame's view timeline, reversible with the scroll; no pinning, waiting, autoplay, zoom or parallax. The connection to the 3D braid is suggested by position and colour, not geometrically continuous.
- **Fallbacks:** the handover runs only while the camera travels (`data-camera-travel`). Reduced motion, the low tier, no WebGL, no scroll-timeline support and print show the complete photograph with the strand drawn. Caption and credit never animate.
- **"Interpretive landscape" (refined):** a lighter, tighter backing than the shared scrim (72% chapter colour, 16px blur, 4px spread), still AA over the brightest limestone; it fades as its landscape recedes, so it never floats over an empty ground.

### 7.3 Penang documentary photography (approved, Phase 8C.2.4B, Direction B)

Penang's photographs in the story, in reading order: Beat 01 "Arrival by sea"; **Plate 01·1**, the Armenian Street shophouses, as the chapter's cinematic plate (§7.2, `ChapterContent.reveal`); Beat 02 "Shop below, home above" beside **Plate 01·2**, the five-foot way and its guided discovery (Documentary exhibits, §8); Beat 03 "The clan jetties" beside **Plate 01·3**, Lim Jetty (`ChapterContent.secondaryExhibit`); Beat 04 "A living heritage". The earlier small opening plate is removed; no photograph appears twice in the chapter, and the epilogue memories are unchanged.

- **Three hierarchies:** the shophouses are the chapter's photographic reward, a full-width architectural spread on the chapter-colour band with the curved gold-thread handover and the reversible, scroll-driven reveal; the five-foot way stays the intimate portrait exhibit, the one photograph the reader is invited to inspect; Lim Jetty is a smaller, quieter framed panorama, a plate like the other exhibits without band or strand, so it illustrates Beat 03 without competing with Plate 01·1. The differences in size and treatment keep the three from reading as a gallery.
- **Desktop layout (from 64rem, `chapter-section__beats--portrait`):** rows in reading order, placed by auto-flow, so the reading and focus order are the markup's. Beat 02 (columns 1–5) sits at the top of its row beside the five-foot way (columns 7–12, right-aligned); the asymmetric space beneath the beat is deliberate: opening "Look closer" lengthens only that row, below the beat, so the reader's position stays stable. Beat 03 (columns 1–4, centred) sits level with Lim Jetty (columns 5–12).
- **Compositions:** honest crops and resizes of the originals only (no retouching, object removal, AI or grading; documentary photographs, not reconstructions of the procedural 3D street).
  - _Plate 01·1:_ desktop crop about 2.11:1 (the three façades from the roof tiles to the ground-floor openings; the parked vehicle excluded by the crop, never removed), framed by the plate's 68svh cap; a dedicated 4:3 crop for phones (the two left-hand houses). Natural daylight and architectural detail preserved.
  - _Plate 01·3:_ 21:9 on desktop and 3:2 on phones; the waterfront houses, stilts and surrounding city preserved.
  - _Short landscape:_ the narrow crops apply only on narrow portrait screens; a short landscape screen keeps the wide crop and framing of both photographs (`.cine-plate--narrow-crop`, `.plate__frame--narrow-crop` in `layout.css`).
- **Sources (`PhotoSources.tsx`, shared):** a `<picture>` with the narrow crop first on `(width < 64rem) and (orientation: portrait)` (AVIF, then WebP), then the wide AVIF, then the WebP `<img>`; a browser downloads only the crop it shows, in the best format it supports. Shophouses: AVIF 480–2400 px, WebP 480–2000 px (the WebP-only browser stays within budget), narrow 480/800/1200 px. Lim Jetty: 480/800/1200 px, wide and narrow. Photographs without AVIF or a narrow crop keep their single WebP image. Frames reserve their ratio (the narrow ratio below 64rem on portrait screens), so nothing shifts as images load.
- **Captions and credits:** museum-style, as every plate (§7.2, §8): Plate 01·1 "Shophouses on Armenian Street, George Town, Penang, January 2020."; Plate 01·3 "Lim Jetty, George Town, Penang, from the air, December 2023." Each says only what its source states. Lim Jetty's CC BY-SA 4.0 ShareAlike notice, for the adapted photograph only, is shown beside it and in the colophon.
- **Fallbacks:** with reduced motion, on the low tier, without WebGL, without scroll-driven animations and in print the complete photographs are shown; the caption and credit never animate.
- **Measurements and accepted limitations:** in `PROJECT_STATUS.md` (Phase 8 log, Phase 8C.2.4B).

### 7.4 Kuala Lumpur documentary photography (approved, Phase 8C.2.5)

Kuala Lumpur's photographs in the story, in reading order: the traditional-house exhibit, **Plate 03·1** (unchanged), after the chapter introduction; the village-to-skyline camera journey, the neighbourhood discoveries and the scroll-driven nightfall (unchanged); Beats 01–02; Beat 03 "A rising skyline"; **Plate 03·2**, the 2023 Kampung Baru skyline, as the chapter's framed cinematic plate (§7.2, `ChapterContent.reveal`, `composition: 'framed'`); Beat 04 "Between two worlds"; the chapter-to-epilogue handover (unchanged). Plate 03·2 was the side-by-side `panorama` exhibit beside Beats 03 and 04 (§8, Documentary exhibits); it is now its own photographic moment. No photograph appears twice, and the epilogue memories are unchanged.

- **A quieter, architectural window:** a centred frame of 84% of the chapter column, **about 66vw** on desktop (**952 × 476 px at 1440 × 900**), with a fine gold border (a hairline outline offset by `--space-2`), the curved gold-thread handover, the reversible scroll-driven reveal and the museum-style caption with complete attribution. It deliberately differs from Perak's and Penang's full-width spreads. The proposed 84vw starting composition was not adopted: the narrower window gives the chapter a distinctive editorial identity and avoids enlarging the source photograph unnecessarily.
- **Daylight and nightfall:** the photograph sits on the opaque band of the chapter colour, so the documentary daylight is separated from the interpretive night-time environment; the nightfall stays visible around the band and never through it, and its progression is unchanged. The photograph records the real place by day; it does not depict the procedural 3D scene at night.
- **Compositions:** honest crops and resizes of the original only (no grading, sky replacement, night conversion, object removal or AI). _Desktop 2:1_ (x 0–3264, y 110–1742 of the 3264 × 2448 original): every tower top, both traditional houses and a strip of the field. _Phones 4:3_ (x 636–2530, y 110–1530): both houses, the left cluster and the Petronas Towers. _Short landscape_ (below 64rem, landscape): the window keeps 2:1 but narrows so the whole photograph fits between the fixed header and the chapter bar (about 428 × 214 px at 844 × 390; the `(width < 64rem) and (orientation: landscape)` rule in `layout.css`).
- **Sources (`PhotoSources.tsx`):** AVIF (quality 60) 480–2400 px and WebP (quality 75) 480–2000 px for the wide crop; 480/800/1200 px narrow crop in both; at 1440 and DPR 2 the framed `sizes` select the 2000w file. The frame reserves its ratio, so nothing shifts as the image loads.
- **Caption and credit:** "Kampung Baru and Kuala Lumpur’s changing skyline, August 2023."; the credit names Wiki Farazi, Wikimedia Commons, CC0 1.0 (attribution voluntary), "Cropped and resized."
- **Measurements and accepted limitations:** in `PROJECT_STATUS.md` (Phase 8 log, Phase 8C.2.5).

### 7.5 Chapter photography system (complete for the three chapters, Phase 8C.2.5)

All three main chapters now have approved cinematic documentary photography. The shared design language (§7.1, §7.2) is established: the gold thread leads into each photograph, an opaque chapter-colour ground, museum-style captions and complete attribution, reversible scroll-driven reveals and complete static fallbacks. Each chapter keeps a different editorial hierarchy:

- **Penang** (architectural craftsmanship and street-level cultural heritage): a large architectural editorial spread (Plate 01·1), the interactive five-foot-way exhibit (01·2) and the secondary Lim Jetty panorama (01·3) (§7.3).
- **Perak** (natural scale, landscape and ancient history): the cinematic Lenggong aerial landscape (02·1) and the existing Gua Kajang archaeological exhibit (02·2) (§7.2).
- **Kuala Lumpur** (traditional neighbourhood architecture against modern urban development): the existing traditional-house exhibit (03·1) and the large framed skyline documentary window (03·2) (§7.4).

Chapter photography transfer (cold cache, each chapter's photographs only, 1440 CSS px, DPR 2; not the epilogue or the complete website): Penang 483,230 B AVIF / 473,696 B WebP; Perak 304,004 B / 336,122 B; Kuala Lumpur 359,084 B / 424,556 B; each within the 500,000-byte chapter budget. The epilogue photography is the next proposed refinement (Phase 8C.2.6, not started). _(Historical: implemented in Phase 8C.2.6, §7.6.)_

### 7.6 Epilogue documentary photography (approved, Phase 8C.2.6)

The epilogue's three photographic memories (§10.5), in story order:

- **E·1 Penang (unchanged):** _Penang Street at China Street, George Town, December 2015_, by Sheba_Also, Wikimedia Commons, CC BY-SA 2.0, with its ShareAlike notice. It is a different photograph from the Armenian Street shophouses of Plate 01·1, and appears only in the epilogue.
- **E·2 Perak:** _Aerial View of Lenggong, Perak, Malaysia Landscape_, by Kz Chai, Pexels, under the Pexels Licence (not Creative Commons). It reuses the Plate 02·1 record, caption and production files, and replaces Gua Kajang in the epilogue only; Gua Kajang remains Plate 02·2 in the Perak chapter. Its winding causeway answers the gold thread. The lake is not named, and the photograph is not presented as the procedural limestone massifs.
- **E·3 Kuala Lumpur (unchanged):** the Kampung Baru traditional house, September 2010, by Elisa.rolle, Wikimedia Commons, CC BY-SA 4.0, with its ShareAlike notice.

- _Historical (superseded by Phase 8D.1C, §10.13: each memory is now shown whole in its own proportion, Perak at 16:9):_ **Framing:** every memory frame is **4:3** (`.plate--memory .plate__frame`). A wider photograph is cropped to its centre by CSS (`object-fit: cover`, `object-position: 50% 50%`) from its existing files, with no new export. For the aerial the centre keeps the causeway, the water and the surrounding hills; its outer edges are omitted.
- _Historical (superseded by §10.13: sizes now follow each column's share of the band):_ **Responsive sizing:** `memorySizes()` (`photoSizes.ts`) returns `MEMORY_SIZES` for a 4:3 photograph, and for a wider one scales each width by how much wider than the frame it is shown, so the browser picks a file as wide as the displayed composition (the aerial: `34vw / 54vw / 134vw`, its 1200w file at 1440 CSS px and DPR 2).
- **Credits:** the existing credits stay visible under each memory. In the colophon the aerial's entry reads "Plates 02·1 and E·2", and its thumbnail uses the memory's sources, so the same file is reused.
- **Preserved:** the epilogue headings and narrative, the gold-thread convergence, the diamond knot, the tagline, Return to the Beginning, the chapter navigation and the Kuala Lumpur-to-epilogue handover; all seven main-chapter photographic placements; eight unique photographic sources.
- **Measurements and accepted limitations:** in `PROJECT_STATUS.md` (Phase 8 log, Phase 8C.2.6). The photographic-memory target of 250,000 B (direct cold access, 1440 CSS px, DPR 2) applies to the three memory photographs only, not to the complete epilogue or the colophon.

### 7.7 Cinematic documentary photography: workstream complete (Phases 8C.2.2–8C.2.6)

- **Penang:** the full-width Armenian Street shophouse cinematic plate (01·1), the existing interactive five-foot-way documentary exhibit (01·2) and Lim Jetty beside Beat 03 (01·3).
- **Perak:** the monumental interpretive limestone landscape, the full-width Lenggong aerial cinematic plate (02·1) and the existing Gua Kajang archaeological exhibit (02·2).
- **Kuala Lumpur:** the existing 2010 traditional-house documentary photograph (03·1), the framed 2023 skyline cinematic plate (03·2) and the existing reversible nightfall.
- **Epilogue:** three coherent photographic memories in consistent 4:3 frames, with the existing cinematic convergence and closing preserved (§7.6).

Chapter photography transfer, recorded historically per chapter (cold cache, each chapter's photographs only, 1440 CSS px, DPR 2): Penang 483,230 B AVIF / 473,696 B WebP; Perak 304,004 B / 336,122 B; Kuala Lumpur 359,084 B / 424,556 B, each below the 500,000-byte chapter budget in the measured configurations. These are separate from the epilogue measurements and from whole-site transfer, which has not been verified. The workstream's completion does not mean the project is complete or production-ready.

---

## 8. Components

| Component                  | Anatomy                                                                                               | States / a11y                                                                                                                  |
| -------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **SkipLink**               | "Skip to story", top-left                                                                             | Visible only on focus; `--z-skip`                                                                                              |
| **Header**                 | Wordmark (Fraunces, `--step-1`, tracked caps) · menu button                                           | Becomes transparent over the Canvas and solid on scroll-up; the menu is a dialog with a focus trap and closes on Escape        |
| **ChapterRail**            | Vertical list of numerals + a thread progress line (desktop); a horizontal bar at the bottom (mobile) | `<nav aria-label="Chapters">`, `aria-current="step"`, arrow keys move focus, Enter scrolls, labels appear on hover or focus    |
| **ChapterTitle**           | Numeral (`--step-7` italic) · place (mono caps) · title (`--step-5`) · thread rule                    | Is the `<h2>` of its section; reveals once with masks (§6.1)                                                                   |
| **Beat**                   | Eyebrow (mono) · heading (`--step-2`) · body (`--step-0`, `--measure`)                                | Its heading is an `<h3>`; its eyebrow and heading reveal once (§6.1); it sits on a scrim; its progress range comes from config |
| **Caption**                | Index ("Fig. 03") · text, in mono `--step--1`                                                         | Associated with its hotspot via `aria-describedby`                                                                             |
| **HotspotList**            | DOM buttons that mirror the 3D hotspots                                                               | Focusing one highlights its 3D anchor; Enter opens the caption                                                                 |
| **Toggle** (Sound, Motion) | Pill, icon + label                                                                                    | `role="switch"`, `aria-checked`, 44px target. Sound defaults to **off** and audio never autoplays                              |
| **Preloader**              | Thread line + percentage (mono) + Begin button                                                        | `aria-live="polite"` progress; a "Continue without 3D" escape appears after 8s                                                 |
| **Button**                 | Text + thread underline that draws on hover                                                           | Variants `primary` (ink fill) and `ghost`; focus ring `2px --thread-gold`, offset 3px                                          |

**Phase 1 implementation notes (approved deviations).** The Header is a solid sticky bar: wordmark, an inline chapter list from `lg` (1024px) and the Motion switch; the menu dialog and transparent-over-Canvas behaviour arrive with the Canvas. Below `lg`, the ChapterRail becomes a bottom bar and is the only chapter navigation. Rail labels are always visible rather than on hover. The rail is one Tab stop (roving tabindex). Its active state is a filled knot plus an underline in `--chapter-fg`, with `aria-current="step"`; gold is decorative only.

**Phase 6I.5 (approved):** the desktop vertical rail is retired. From 64rem the Header's chapter list is the only chapter navigation, and below 64rem the ChapterRail's bottom bar is, so exactly one chapter navigation is present at every width and text size (§11).

**Phase 8C.5B (approved):** adaptive cinematic navigation (§12). Below 64rem wide **and** 34rem tall (compact), the header scrolls with the page and a single chapter control with a contents panel (`ChapterIndex`) replaces the bottom bar. _The Phase 6I.5 statement above that the bottom bar is the only navigation at every size below 64rem is historical for compact mode;_ exactly one chapter navigation is still shown in every mode.

### Focus indicator (approved)

All focusable elements share one global `:focus-visible` style (`src/styles/globals.css`, tokens in `focus` in `tokens.ts`):

```css
outline: var(--focus-width) solid var(--focus-color); /* 2px thread-gold ring */
outline-offset: var(--focus-offset); /* 3px */
box-shadow: 0 0 0 var(--focus-offset) var(--focus-halo); /* ink band filling the gap */
```

- **Why it's layered:** `thread-gold` on `paper` is only about **2.06:1**, below the **3:1** that WCAG 1.4.11 requires for focus indicators. The solid ink band sits between the element and the gold ring. Gold against ink is about **7.84:1** and ink against paper about **16.13:1**, so the indicator stays clearly visible on light surfaces (where the ink band carries it) and dark surfaces (where the gold ring carries it).
- The ring appears for keyboard focus only (`:focus-visible`). Mouse focus shows no outline.
- Components must not override or remove this style. If an element needs `box-shadow` for something else, keep the focus layers on top.
- Focus behaviour is covered by the unit tests and the Playwright keyboard journey (Phase 1). Programmatic focus targets (`<main>` and story sections, `tabIndex={-1}`) intentionally show no ring; every interactive control keeps it.

### Heritage discoveries: expandable exhibits (Phase 6, approved)

Each chapter's discoveries (`HeritageFeatures`, styles in `layout.css`) are treated as expandable museum exhibits.

- **Anatomy:** eyebrow, heading, note, then the instruction above the list. Each item is a button (italic numeral, title, gold plus/minus indicator) followed directly by its panel. The panel holds the "In the scene" / "Beyond the scene" label and note, the body (`--measure`), an optional exhibition plate (the `plate--panel` variant, §8), the sources (set apart by a hairline, `--step--1`) and a Close button. The panel title is visually hidden; the button above shows it.
- **States:** rest is a hairline frame with the plus at 80% opacity. Hover firms the frame and adds a faint wash mixed from `currentColor`. Keyboard focus uses the global focus ring. When open, the button and panel become one card with a `--line-thread` gold leading edge, and the plus turns into a minus. Gold is reserved for the indicator and the leading edge.
- **Motion:** the indicator turns over `--dur-base` with `--ease-out-silk`. The panel fades and rises 8px (`--space-2`) over `--dur-base`. If the panel's first lines are out of sight, the page scrolls only as far as needed (`block: 'nearest'`, with a `--space-9` scroll margin below), following the page's scroll-behaviour. All of it is instant under reduced motion.
- **Accessibility:** buttons with `aria-expanded` and `aria-controls`; panels are `role="group"`, labelled by their title, and use `hidden` when closed. Escape and Close return focus to the button. Opening a discovery closes any other on the page while keeping the activated button in place. There are no URL or history changes. Targets are at least 44px. Below 20rem the gaps and the indicator shrink so 200% text never overflows.

### Exhibition plates (Phase 6G, approved)

Every documentary photograph is shown as a museum exhibit (`DocumentaryPlate.tsx`, the "documentary plates" block in `layout.css`), with the same treatment in the chapters, the discovery panels and the epilogue.

- **Framing:** the photograph sits on the chapter's own ground, with no card or wash behind it. A thin mount (a `--hairline-color` hairline drawn on `.plate__frame::after`) is set a mat's width outside the image (`--plate-mat`: `--space-2`, `--space-3` from 40rem), inside the plate's own box. The reserved aspect ratio and the image are untouched.
- **Gold numbering:**
  - Above the photograph a short gold thread (`--space-7` long, `--line-thread`) ends at a diamond knot and the plate number, "Plate 01·1", in the mono face, uppercase, in `--thread-gold-bright`. Plain `--thread-gold` would be only about 4.5:1 on the Penang indigo; the bright gold is about 6.4:1.
  - Numbers follow the story: 01·1 (Penang shophouses), 01·2 (the five-foot way), 02·1 (Gua Kajang), 03·1 (Kampung Baru), and E·1 to E·3 for the epilogue's memories in story order (`memoryPlate()` in `story.ts`).
  - In the epilogue, where the woven thread already reaches each photograph, the number has no thread of its own and opens the label instead.
- **Label hierarchy (caption and attribution):** set beside a gold hairline on the inline start, in this order:
  1. The title: Fraunces italic at `--step-1` (`--step-0` in the panel and the epilogue), which also names the figure.
  2. Any historical context: `--step--1`, bone. Gua Kajang's caption is split into its title and the sentence on the 1917 excavation and Perak Man, with the wording unchanged.
  3. The full credit, set apart above a hairline at `--step--1` and unchanged: "Photo:", the title linked to its source, the photographer, the source, the licence linked to its deed, the changes made and, for ShareAlike photographs, the adapted image's licence. External links say they open in a new tab.
- **Plate-to-credit navigation:** the plate number links to the photograph's entry in Sources and Image Credits (`#credit-<photo id>`), and is named "Plate 01·1, image credit". Like the footer's links, it sets the hash and moves focus to the entry, which is a focus target (`tabIndex=-1`). Both appearances of Gua Kajang (02·1 and E·2) lead to its one credit, which lists "Plates 02·1 and E·2". Figure ids stay unique (`memory-<photo id>` in the epilogue).
- **Responsive sizes** (rem breakpoints; `photoSizes.ts` keeps each `sizes` attribute in step with the CSS):

  | Plate                            | Width                                                                 | `sizes`               |
  | -------------------------------- | --------------------------------------------------------------------- | --------------------- |
  | Chapter plate                    | The page less its gutters, up to 34rem                                | `PLATE_SIZES`         |
  | Chapter-opening plate            | As above, then 42rem from 80rem                                       | `OPENING_PLATE_SIZES` |
  | Discovery panel (`plate--panel`) | 20rem, then 24rem from 64rem; mat `--space-1`, `--space-2` from 40rem | `PANEL_PLATE_SIZES`   |
  | Epilogue memory                  | Its column (§10.5)                                                    | `MEMORY_SIZES`        |
  - Below 80rem a 42rem opening plate would reach the chapter rail and cover most of the scene, so it stays at 34rem there. _(The desktop rail was retired in Phase 6I.5; the plate sizes are unchanged.)_
  - No new image files were made. The 480, 800 and 1200px WebP files serve every width, and at 1× every plate requests the same file as before Phase 6G.
  - _Accepted trade-off:_ on 2× screens 80rem and wider, a 42rem opening plate is about 1,296 device pixels wide, so its 1200px file is upscaled by about 7%. Before, the plate was about 1,036 device pixels wide. A 1600px file was not added.

- **Entrance:** once only (§6.1). The caption, context, credit and plate number are never hidden or animated, so they are readable from the start. Under reduced motion, without JavaScript or IntersectionObserver, in print or if the reveals fail to start, the photograph simply shows.
- **Text protection:** in the chapters and the epilogue the plate head and label take the text scrim (§10.6). The panel plate sits on its card.
- **Preserved:** the six image files, their crops and aspect ratios, the alt text, the historical information and every credit, licence link, modification and ShareAlike notice. Loading is unchanged (§10.5).
- **Phase 8A:** the chapter exhibits below add the `plate--exhibit` variant, a "Documentary photograph" label and Penang's "Look closer". The five-foot way left its discovery panel (no discovery now carries a photograph), and the 2023 Kuala Lumpur photograph is numbered 03·2 in the chapter, the epilogue's E·3 now being the 2010 house (Plates 03·1 and E·3).

### Documentary exhibits (approved, Phase 8A)

Each chapter's documentary photograph is shown as an exhibit among its beats (`ChapterContent.exhibit` in `story.ts`; `ChapterSection.tsx`; the "Chapter exhibits" block in `layout.css`). It follows Direction C, Hybrid Editorial Journey: the 3D interpretation, then the historical narrative, then the authentic photograph, then an optional discovery.

- **Shared grid:** one exhibition system, not three layouts. On desktop (from 64rem) the photograph shares rows with the beats on the same 12-column grid, with the same mount, gold-thread plate number and museum label as every plate (above). The exhibit follows its beat in the markup, so phones (below 64rem) read it there, stacked at the text column's width (up to 34rem). Nothing is animated or pinned, and no text-free scroll is added.
- **Chapter compositions** (the beats container takes `chapter-section__beats--<layout>`):

  | Chapter      | Layout     | Desktop arrangement                                                                                                                                                                                                                                                                                                                                                                                                                                  | Below 64rem                               |
  | ------------ | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
  | Penang       | `portrait` | The four beats stack in columns 1–5 (spaced by `--space-9` margins); the 4:5 photograph sits in columns 7–12 beside all of them, right-aligned, at most `min(32rem, 68svh × 0.8)` wide so it fits the viewport. A trailing `1fr` row absorbs any extra exhibit height, so the beats never move when "Look closer" opens. _(Phase 8C.2.4B: rows in reading order instead, with the five-foot way beside Beat 02 and Lim Jetty beside Beat 03, §7.3.)_ | The frame narrows to `min(24rem, 36svh)`. |
  | Perak        | `evidence` | After the landscape reveal, the photograph takes columns 1–7 and Beat 03 sits in columns 9–12, centred beside it (dense placement lets the photograph share the beat's row).                                                                                                                                                                                                                                                                         | Full text-column width, 4:3.              |
  | Kuala Lumpur | `panorama` | Beats 03 and 04 stack in columns 1–4; the photograph spans columns 5–12 across both rows in a 15:8 frame (`object-fit: cover`, `object-position: 50% 26%`), keeping the towers' spires and the houses whole and losing only sky and grass. _(Phase 8C.2.5: superseded; Plate 03·2 is now the framed cinematic plate between Beats 03 and 04, §7.4; the `panorama` layout is unused, its cleanup carried forward.)_                                   | Its full 4:3, uncropped.                  |

- **Responsive images:** the existing 480/800/1200px WebP sets, with `sizes` per composition (`EXHIBIT_SIZES` in `photoSizes.ts`). The frame's aspect ratio reserves the space before the image is created (near the viewport only), which then loads lazily with async decoding. Below 64rem the beats grid is a single `minmax(0, 1fr)` column, so no label or link can widen it, and its row gap closes to `clamp(64px, 10svh, 96px)`.
- **Captions and attribution:** unchanged from every plate: the title, any context, then the full credit with its licence and changes. Plate numbers follow the story (01·1 the shophouses and 01·3 Lim Jetty since Phase 8C.2.4B, 01·2 the five-foot way, 02·1 Gua Kajang (02·2 since Phase 8C.2.3, after the Lenggong aerial, 02·1), 03·2 Kampung Baru and the skyline, 2023); the colophon lists credits in story order and each photograph's placements.
- **"Documentary photograph":** set after the plate number on the three exhibits only (`Plate 03·2 · Documentary photograph`; the dot is decorative), in the mono face. In a narrow exhibit or with enlarged text it wraps beneath the number, which never splits. Opening plates and epilogue memories carry no label, to avoid repetition.
- **"Interpretive landscape":** a single readable label at the foot of Perak's landscape reveal, with a short gold thread, on the text scrim. The reveal, and so the label, exists only while the camera travels; it is never inside an `aria-hidden` element. _(Phase 8C.2.3B: a lighter backing, and a fade as its landscape recedes, §7.2.)_
- **Interpretation and evidence:** the 3D scenes remain stylised interpretations (as each chapter's discovery note says); the photographs are documentary evidence of real places. Nothing implies that a scene reconstructs a photographed place, or that a photograph matches a camera view.
- **"Look closer" (Penang only):** one optional disclosure under the five-foot-way photograph, in the discoveries' pattern (the button's mono uppercase label, a hairline frame with a gold leading edge, the gold plus that turns to a minus).
  - _Markers:_ five numbered gold discs (`--thread-gold-bright` on `--ink`, with an ink ring, 1.75rem) placed on visible features, decorative (`aria-hidden`), absent when closed.
  - _Observations:_ a numbered list beneath the button, labelled "Look closer", repeating the numbers; it names only what the photograph shows (arches, carved timber doors, square pillars, decorated wall tiles, the patterned floor), with no dates, owners or uses.
  - _Interaction:_ `aria-expanded` and `aria-controls`; mouse, touch, Enter and Space toggle; Escape (focus inside) closes and returns focus to the button; focus never moves on opening; nothing above the button moves and the page does not scroll. A 44px target and the global focus ring. No animation, so reduced motion needs no exception; forced colours use system colours.
  - _Not required:_ the photograph, caption and credit are always shown, and no historical information is behind the interaction.
- **Rejected (Phase 8A):** the same photographic interaction in every chapter; decorative carousels; before/after sliders between unmatched viewpoints (such as the 2010 and 2023 Kuala Lumpur photographs, or a scene and a photograph); unnecessary zoom and parallax on documentary images; additional artificial scroll length.

---

## 9. 3D art direction

|                  | Penang                                                 | Perak                                                                                                | Kuala Lumpur                                                 |
| ---------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Time of day      | Dusk                                                   | Misty morning → afternoon                                                                            | Warm late afternoon, cooler city behind                      |
| Key light        | Warm low sun + lantern points                          | Low key raking across the valley from the right (warm lit walls, cool shaded walls)                  | Restrained urban light (Step 5.3)                            |
| Fog              | Light, `--pg-indigo`                                   | Shader distance haze, misty grey-jade from `--pk-pond` (all tiers); ranges step back in paler layers | Light haze, `--kl-night`                                     |
| Materials        | Matte painted plaster, clay, timber                    | Limestone and granite under forest, river water                                                      | Timber, clay roofs, plaster; tower glass                     |
| Signature motion | Light passage along the façades, tied to scroll (§9.5) | Mist opening, once (§9.5)                                                                            | Nightfall and a river highlight, tied to scroll (§9.5, §9.8) |

> _Superseded in part (Phase 8C.1, §9.10):_ the time-of-day and fog rows below are historical. Settled worlds are now solid and naturally coloured, under a sky with natural horizon air; the editorial chapter colours remain in the upper sky and the interface.

Between chapters, the worlds hand over through the gold thread (§9.2). Since Phase 6I.1 each chapter also has its own light rig, fog, mist and backdrop (§9.3), on top of the per-chapter grades above. Phase 6I.3 refined all three environments and the Kuala Lumpur arrival (§9.4), and Phase 6I.4 added restrained environmental motion (§9.5).

- **Style:** stylised low-poly with soft gradients. _Since Phase 8C.1:_ natural material colours from the environment palette, in solid settled scenes (§9.10). Use flat or MeshStandard materials with baked AO, avoid photoreal textures, and keep silhouettes readable from far away.
- **Perak limestone (Phase 6):** the limestone towers are the defining feature of the valley.
  - Nine irregular karst forms: a broad, sloping forested foot, steep walls that taper and bulge into ledges, and an uneven, domed, forested crown with an off-centre summit. Forest and bare rock meet along ragged treelines.
  - They vary in height (1.15 to 2.7 units) and width. Most stand in a middle-distance group between the thread and the foothills, with one forward tower framing the desktop opening of the chapter.
  - They stay clear of the knot and the headings, and the gold thread stays brighter than any limestone.
  - The river centre is a pale sheen between darker banks.
  - Geometry budget: one merged mesh, two draw calls, 1,656 / 3,375 / 6,709 vertices (low / standard / high).
  - _Since Phase 6I.3:_ ten towers, erosion and a valley floor, still one merged mesh and two draw calls (§9.4).
  - _Since Phase 8C.2.1:_ seven limestone massifs replace the towers (§9.11).
- **Thread in 3D:** an emissive gold tube with a soft additive glow (a sprite halo, not bloom on low), which is always the brightest element on screen.
- **Colour management:** sRGB output with ACES Filmic tone mapping, exposure tuned per chapter, and palette tokens converted from sRGB to linear in `tokens.ts`.

### 9.1 Mobile cinematic composition (approved, Phase 6F)

On portrait screens, each chapter opens as a composed establishing shot instead of a mid-flight view under the text. Implemented in `src/content/cameraPath.ts`, `src/engine/cameraPath.ts`, `src/engine/cameraTimeline.ts`, `src/engine/useScrollTracking.ts`, `src/scenes/StageCanvas.tsx` and `src/styles/layout.css`, using only existing tokens, geometry, materials and draw calls.

- **When it applies:** on viewports narrower than 64rem in portrait. A portrait factor blends it in smoothly: full at an aspect ratio of 0.75 or narrower, none at 1.
  - Landscape phones, tablets in landscape and desktop keep the desktop camera exactly, because at factor 0 the desktop poses and section progress are returned unchanged.
  - A resize or orientation change re-measures the timeline.
- **Portrait camera poses:** each chapter has its own establishing orbit (distance, pitch, yaw and target offset) and its own depth-fade window, so its scene sits in the clear window of the opening with the woven thread in frame.

  | Chapter      | Distance | Pitch | Yaw  | Depth fade (world units: near-in start, near-in end, far-out start, far-out end) |
  | ------------ | -------- | ----- | ---- | -------------------------------------------------------------------------------- |
  | Penang       | 7.5      | 0.36  | 0.35 | 3.2, 5, 9, 14.3                                                                  |
  | Perak        | 8        | 0.35  | 0.9  | 4, 6, 9.6, 15.2                                                                  |
  | Kuala Lumpur | 8        | 0.42  | 0.8  | 4, 6, 9.6, 15.2                                                                  |

  Penang's tighter fade window keeps the knot from dissolving at the closer distance. The hero and epilogue poses are the desktop ones.

- **Earlier arrival:** ScrollTrigger is still the only source of scroll progress. On portrait screens, a separate camera progress maps the reading line (the middle of the viewport) to the camera through a piecewise-linear timeline.
  - The camera reaches each chapter's pose as its opening fills the screen, which is also where a chapter link lands. With section progress alone, that point came one and a half to two and a half screens later.
  - On phones the hero's pose is held only until the page starts, so the flight to Penang spans the hero.
- **Hold during discoveries:** the camera holds each chapter's pose through the introduction, the heritage discoveries and the early beats. The hold lasts until half way through the chapter, or until the discoveries have been read if that is later (`holdUntil: 0.5`). The camera then flies on in the rest of the chapter.
  - The camera is still a continuous function of the scroll position. Nothing is pinned, timed or added to the page, and native scrolling is unchanged.
  - Phone flights are therefore shorter. At 390×844, Hero → Penang / Penang → Perak / Perak → Kuala Lumpur go from 2,082 / 3,277 / 3,324px to 1,046 / 1,744 / 2,075px.
- **Responsive opening and scene window:** from 20rem to under 64rem in portrait (`(20rem <= width < 64rem) and (max-aspect-ratio: 1 / 1)`), the chapter opening becomes a full-screen grid.
  - The grid is the chapter title, a clear scene window (`clamp(10rem, 34svh, 22rem)`, then the remaining space), the introduction and the provisional note. _Since Phase 8C.5C the window is `clamp(10rem, 40svh, 26rem)` (§13.3); the window measurements below are the historical 34svh ones._
  - Its height is the small viewport, less the header, the bottom chapter bar and the safe area.
  - Directional text washes in `--scrim-color` protect the title above the window and the introduction below it.
  - The window between the title and the introduction is 193px at 320×568, 218px at 360×640, 287px at 390×844, 331–409px at 430×932 and 470–502px at 768×1024.
  - There is no sideways scroll at any width.
- **Fallbacks:**
  - _No WebGL (or a failed Stage):_ the layout applies only when the Stage is not in its fallback state (`:root:not(:has(.stage[data-state='fallback']))`), so no empty window is left. The opening keeps its ordinary 32px gap, and the desktop camera code is not involved.
  - _No `:has()` support:_ the ordinary opening is used.
  - _Reduced motion:_ the composed opening and the portrait poses apply. The camera follows section progress discretely, jumping to each chapter's composed pose instead of flying.
  - _200% text:_ the breakpoints are in rem, so a phone at 200% text falls below 20rem and keeps the ordinary opening. Its gap scales to 64px, with nothing clipped or hidden.
  - _Landscape and desktop:_ the ordinary 32px gap.

### 9.2 Chapter transitions: the thread handover (approved, Phase 6H)

Between chapters, the worlds hand over through the gold thread: _the outgoing world, then the thread alone, then the palette change, then the incoming world_. Implemented in `src/content/cameraPath.ts` (`HANDOVER`, the scene windows in `penang.ts`, `perak.ts` and `kualaLumpur.ts`), `src/engine/cameraPath.ts` (`sceneVisibility`), `src/engine/scrollStore.ts`, `src/engine/useScrollTracking.ts` and `src/scenes/StageCanvas.tsx`.

- **Timing in screens from the palette change:** the palette changes where the middle of the screen crosses into the next chapter. Each fade is measured from that line in viewport heights, from the measured layout, so it holds at every screen and text size.

  | Phase                    | Desktop                             | Portrait screens                                                                                 |
  | ------------------------ | ----------------------------------- | ------------------------------------------------------------------------------------------------ |
  | Outgoing world dissolves | 0.9 → 0.2 screens before the change | 1.05 → 0.4 screens before                                                                        |
  | Thread alone             | About 0.38 of a screen              | About 0.55 of a screen                                                                           |
  | Incoming world rises     | Over 0.65 screens after the change  | From the change to the chapter's arrival, so its establishing view is whole when its hold begins |

  The portrait factor (§9.1) blends the two columns. Before the layout is measured, the same rule applies in fractions of a section (`HANDOVER.fallback`).

- **The thread is never faded by the handover** (only by distance), so it stays visible through every chapter-to-chapter flight. Two worlds are never visible at once, and no world appears on the previous chapter's colour.
- **What stays as before:**
  - The Penang street still rises as the camera crosses the threshold.
  - The Kuala Lumpur city still dissolves over camera progress 3.75–4.2 as the camera rises to the epilogue.
  - The palette blend (`--dur-slow`) is unchanged.
  - The camera poses and the portrait holds are identical.
- **Threshold arcade on portrait screens:** it is gone by camera progress 1.1 (0.95 → 1.1). The Stage only appears there with the Penang palette, so this clears the arch from the Penang numeral and title. The desktop arcade entrance is unchanged.
- **Kuala Lumpur → epilogue:** a `via` waypoint (position [10, 24, -20], looking at the thread at z −32) draws the camera back and up over the city before it turns to the overview. The view stays composed through the discoveries. The steepest turn eases from about 7.3 to 2.7°/100px at 1440px and from 3.4 to 1.6°/100px at 390px.
- **Continuity:** visibility is a pure function of the scroll position and layout. Forward, reverse and rapid scrolling, chapter links, Back/Forward, resizing and orientation changes all land on the same frame.
- **Fallbacks:** reduced motion still shows one world per section with discrete poses. No WebGL is unaffected.
- **Cost:** while both neighbouring worlds are below the draw threshold, their draw calls are skipped. From Penang to Kuala Lumpur that is about 9–11% fewer draw calls.

### 9.3 Cinematic lighting and atmosphere (approved, Phase 6I.1)

Each chapter has its own atmospheric identity within one restrained art direction: approach B ("cinematic lighting with controlled fog") of the three compared in Phase 6I.1, chosen over refined lights only (too subtle to read) and theatrical museum lighting (heavy, darkened the frame edges on phones, off-brand). Implemented in `src/content/atmosphere.ts` (all values, design tokens only), `src/scenes/stageMaterials.ts` (`cinematicGrade`, `blendLights`), `src/scenes/ChapterAtmosphere.tsx` and the three chapter materials.

|                     | Penang: _The Streets of Memory_                                     | Perak: _The Echoes of Time_                                                                          | Kuala Lumpur: _Between Two Worlds_                                          |
| ------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Key                 | Ochre (`--pg-ochre`) from the open end of the street; amber façades | Warm `--pk-shaft` from the right; the bare limestone takes a stronger key (×1.36) over a darker fill | Warm `--kl-tungsten` on the kampung houses; cool `--kl-glass` on the towers |
| Fill / shade        | Muted `--pg-indigo`                                                 | Deep `--pk-jade`                                                                                     | Glass blue; deeper on the towers                                            |
| Fog                 | Into indigo (toward `--pg-sea`), dissolving the far street          | Gentle jade fog (toward `--pk-cave`) that keeps the far ridges green                                 | Night lifted toward glass; pushes the skyline back from the village         |
| Low mist / haze     | Ground haze, indigo with a trace of ochre                           | Light green mist in the valley (jade toward limestone, lifted)                                       | Low cool haze between the towers                                            |
| Backdrop glow       | Ochre–terracotta behind the street; softer on portrait screens      | Faint pond–shaft glow                                                                                | Cool city glow behind the skyline                                           |
| Environment opacity | 0.76 (was 0.62)                                                     | 0.80 (was 0.68)                                                                                      | 0.72 (was 0.55); 0.88 since Phase 6I.3 (§9.4)                               |

> _Historical (superseded by §9.10, Phase 8C.1):_ the key, fill, fog, mist, backdrop and opacity values in this table. Fills and fog are no longer in the chapter colours; the backdrop glow is now a sky; every settled environment is opaque (1).

- **Light rig:** still one ambient and one directional light. Their colour, intensity and direction blend each chapter's rig by that world's visibility; whenever no world is visible (the hero, the threshold arcade, the §9.2 thread-only moments, the epilogue) they are exactly the original lights (ambient 0.7, directional 1.4 from [3, 6, 4]), so the thread and the arcade are lit as before.
- **Grade:** appended to each chapter's own shader grade, before the output: a key-to-fill ratio in the chapter's colours, a faint rim on silhouettes facing the key, distance fog and low mist. It depends only on geometry and the camera (no time, no textures), so scrolling either way lands on the same frame.
- **Backdrop** (_historical; since Phase 8C.1 the same quad is a camera-responsive sky, §9.10_): one shared full-screen quad behind everything: a soft chapter-coloured glow and a gentle edge falloff in the chapter's own darker colour (never ink, so no dark boxes appear around the scene on phones). It follows the chapters' visibility and is not drawn while no world is visible.
- **Approved refinements** (over the prototype):
  1. **Penang:** the backdrop glow is softer on portrait screens (strength 0.12, desktop 0.20), so the street no longer reads greyish on phones; the warm architectural lighting is unchanged.
  2. **Perak:** a greener, lighter valley mist and a gentler fog, keeping the far ranges green; limestone definition unchanged.
  3. **Kuala Lumpur:** stronger warm light on the traditional houses (more tungsten in their key, less blue in their fill); the cool skyline unchanged.
- **Tuning note** (_written for the translucent environments; since Phase 8C.1 they are solid, so gain changes read again_): ACES tone mapping and the translucent environments compress brightness (gain) changes almost completely; adjust the tint amount (hue) instead, and confirm every change with a before/after pixel comparison.
- **Quality tiers:** every tier renders the same rig, grade, fog, mist and backdrop. The rim is standard and high only (`QualitySettings.cinematicRim`, a compile-time define, so tiers differ in shader work, never passes). The high tier's DPR cap is 1.25, like standard (it was 1.5); high keeps its greater geometry and surface detail.
- **Readability:** no text falls below WCAG AA; the existing text washes carry the contrast (tightest 6.27:1, 6.17:1 before).
- **Preserved:** §9.2 transitions (thread-only moments pixel-identical), camera, geometry, photography, layout, typography, reduced motion (discrete poses, only the light differs) and the no-WebGL fallback (identical).
- **Cost:** no extra lights, shadow maps, textures or post-processing. One extra draw call per frame while a world is visible (about 15% more over the journey); the grade adds a few smoothsteps and a `pow` per fragment. Nothing renders while the page is still.

### 9.4 Premium chapter environments (approved, Phase 6I.3)

Direction A, "Refined Miniatures", with selected elements of B, "Cinematic Dioramas": the Kuala Lumpur river and coconut palms, Perak's valley floor and Penang's road surface. Rejected from B: a distant Kuala Lumpur skyline layer, Perak's far ranges and blob groves, and Penang's rear roof row. All values live in the chapter content files (`src/content/penang.ts`, `perak.ts`, `kualaLumpur.ts`, design tokens only); everything stays merged or instanced, so draw calls are unchanged.

- **Penang** (`PENANG_STREET.character`, `shophouseCharacter`, `PENANG_STREET.road`):
  - Every fourth shophouse is a restrained lime-wash pastel (sea blue, jade or ochre); the others keep the period tones.
  - Three aged shutter colours (green, blue-grey, ochre-brown) and three upper fronts (a parapet with a raised centre panel, plain, pilasters with capitals) vary in turn, so neighbouring shophouses never share a front or shutters. Generic Straits eclectic forms only: no ornament, motifs or signage.
  - A louvred fanlight vent over every upper window (all tiers).
  - A dusk-toned road just below the kerbs with a shallow drain along each, running past both ends of the rows into the depth fades: no slab edge, no exposed end. Street-level shading keeps it dark by design.
  - Unchanged: the five-foot way, arcade, lighting and street shading.
- **Perak** (`PERAK_LANDSCAPE.karst`, `.floor`):
  - Ten limestone towers (was nine): irregular, lopsided plans; vertical erosion channels strongest mid-wall and horizontal ledge bands; wider forested skirts (×1.5) with an uneven foot line, so the bases blend into vegetation; fuller crowns.
  - Bare rock only on some faces; vegetation hangs down the walls in streaks, with shadowed channels along their edges (one shared noise), so no cliff reads as one uniform pale face.
  - A smaller secondary formation stands beside the largest tower of the chapter opening.
  - The valley floor: a gently undulating plain (meadow by the river, woods toward the ranges) under every tower and the river, beyond the far fade, with its own cheap surface kind (one noise lookup). Its grid is halved on standard and high and sampled at a third on low. It hides the old terrain edge under the opening.
  - Unchanged: the green mist, fog and atmosphere (§9.3); the river haze applies only to the river.
- **Kuala Lumpur** (`KL_CITY`, `cameraPath.ts`):
  - Desktop arrival: a lower, city-facing camera (distance 7, pitch 0.24, yaw 0.3) looking slightly upwards (target 0.7 above its orbit point), so the kampung is in the foreground and the tower crowns stay in frame. The departure waypoint keeps the turn towards the epilogue under the §9.2 limit. Portrait compositions are unchanged.
  - The village sits further left, away from the chapter rail.
  - _Superseded by Phase 8C.3B (§9.13):_ Twelve generic towers composed by height (3.4–5.8 units), setbacks (the tallest steps in three times), crowns (flat, stepped, slanted, fin) and façades (curtain, banded, ribbed), grounded by podiums on every tier and a fading paved ground. A restrained scatter of warm lit windows (about 11% of tower panes, 45% of house windows), fixed by position and thinned by haze; never whole lit floors.
  - _Superseded by Phase 8C.3C (§9.14):_ Kampung houses: wider eaves, taller roofs, ridge caps and steps on every tier; fascia boards and veranda posts on standard and high.
  - A river between the kampung and the towers, its banks fading into the ground (never a floating strip), with concrete embankments on standard and high.
  - _Superseded by Phase 8C.3C (§9.14):_ Five restrained coconut palms among the houses, taller than the roofs.
  - Warm timber village against the cool glass skyline; environment opacity 0.88 (was 0.72).
  - _Known limitation:_ at 1024–1280px the kampung still sits partly behind the text column and the chapter rail; deferred to the Phase 6I.5 overlay redesign. _Phase 6I.5:_ the rail is gone, but the text column still overlaps part of the kampung; a KL-only lens shift would clip the knot, so an aspect-banded KL keyframe is deferred as a separate camera task.
- **Performance:** DPR caps (1.0 / 1.25 / 1.25), draw calls and dependencies unchanged; no textures, shadow maps, post-processing or ambient animation. Perak at high is at the top of its 14–15 ms GPU p95 budget (accepted with limited headroom).

### 9.5 Environmental motion (approved, Phase 6I.4)

One restrained treatment per chapter, chosen from two prototyped directions (A, tied to scroll; B, a finite moment): Penang A, Perak B, and Kuala Lumpur B with A's river. Each lives in the chapter's existing shaders behind a uniform guard, driven by one `vec4` uniform per chapter (`src/scenes/environmentalMotion.ts`). When a treatment is off or finished, its shader work is skipped and the scene draws exactly the approved §9.4 frame.

| Chapter      | Treatment                                                                                | Driver                                                         | Duration |
| ------------ | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------- | -------- |
| Penang       | **Light Passage:** a soft warm lift glides along the upper façades                       | Reading phase (scroll); deterministic forwards and backwards   | —        |
| Perak        | **Mist Opening:** the valley mist starts thicker and opens onto the approved composition | Once, when the world first reaches half visibility             | 4.8 s    |
| Kuala Lumpur | ~~City Awakening~~: retired in Phase 7C, replaced by the reversible **Nightfall** (§9.8) | Camera progress (scroll); deterministic forwards and backwards | —        |
| Kuala Lumpur | **River highlight:** one warm highlight glides down the river (the only river animation) | Reading phase (scroll)                                         | —        |

**Rules**

- **Restraint:** no continuous mist movement, repeated window flicker, palm sway tied to scroll, second river animation, haze added to Penang or Penang arrival moment. Intensities are the validated ones and must not be raised without review.
- **Trigger:** a moment starts when its world reaches **0.5** visibility, low enough for a chapter-link arrival (the world lands at about 0.73 during the §9.2 handover), so it plays on arrival rather than later, on a return.
- **Once per visit:** reverse scrolling, returning, chapter links, Back/Forward and resizing never restart a moment.
- **Interruption:** leaving the world mid-moment (below 0.05 visibility) settles it at once on the approved frame.
- **Gating:** off on the low tier (`QualitySettings.environmentalMotion`) and with reduced motion. Every scene then shows its settled frame, and the scroll-tied treatments are off. Once off, it stays off for the visit (as the §10.2.2 opening does), so a later preference change never makes a settled scene go misty.
- **Rendering:** demand rendering is kept. A moment requests frames only while it plays. A chapter's reading phase joins the Stage's redraw key only while that chapter's world is visible, so scrolling where nothing moves renders no more frames than before. After a moment settles, idle rendering is zero.
- **Budget:** no new assets, dependencies, programs, passes or geometry. The palm fronds and the river reuse existing vertices, marked in `aSurface`. The mist opening costs about 0.2–0.3 ms GPU time while it plays (desktop high, integrated GPU), and the settled scenes cost nothing extra.

### 9.6 Camera journey foundation (approved, Phase 7A)

The foundation for the Extended Thread Route. It changes nothing on screen yet: every chapter keeps its single approved camera pose.

- **Stations:** a chapter may later hold more than one camera position. Each station is tied to an explicit story element (a beat, discovery or plate, by id) and is held when the reading line reaches that element, so the camera arrives with the text that names what it shows. Each has a fallback position within its chapter until the layout is measured.
- **Motion between stations:** the same eased flight as between chapters (§9.2), continuous and reversible with the scroll. No pinning, scroll hijacking, added scroll length or timed camera moves.
- **Static viewpoints:** with reduced motion and on the low tier the camera holds each chapter's primary viewpoint only.
- **Unchanged:** the chapter handover timing (§9.2), the Living Thread opening (§10.2.2), the epilogue handover (§10.7) and the portrait compositions (§9.1).
- **Shader preparation:** chapters' shader programs are compiled in idle time before they first appear (never during the opening or a handover, not on the low tier), so a chapter usually arrives without a hitch. This has no visual effect.
- **Decided in Phase 7B (§9.7):** Penang's stations, anchors and portrait stations. The handover windows are unchanged.
- **Decided in Phase 7C (§9.8):** Kuala Lumpur's stations, anchors and portrait stations; a rejoining last station keeps its own exit waypoint. The handover windows and the epilogue are unchanged.
- **Decided in Phase 7D (§9.9):** Perak's low station, its text-free reveal among the beats and its portrait viewpoint. The arrival, the handover windows and Kuala Lumpur's arrival are unchanged.
- **Revised in Phase 8C.2.4A (§9.12):** stations are anchored to the camera passage (arrival at its start, a fixed share of progress through it), so editorial content can no longer re-order or drop them in the tested configurations.

### 9.7 Penang immersive journey (approved, Phase 7B + 7B.1)

Penang is the first chapter in which the camera travels inside the chapter. Values live in `src/content/cameraPath.ts` (`PENANG_STATIONS`) and `src/content/penang.ts`.

- **A, architectural arrival:** the established three-quarter view of the street, unchanged.
- **B, kerb-level passage:** a text-free passage after the opening plate (`round(80svh, 1px)` on desktop, `round(60svh, 1px)` below 64rem) carries the camera down to the kerb of the far row, at about eye height, looking down the colonnade; the thread and the Penang knot lead on to the right.
- **C, heritage detail:** the camera travels on along the street and, as "Three features of the shophouse street" reaches the reading line, frames the five-foot way obliquely: pillars and capitals, framed shopfronts and lamplit transoms, shutters in their reveals. It does not drift.
- **Exit:** from C the camera lifts out of the street and rejoins the established flight to Perak, exactly on it from Perak's top: Perak's arrival, chapter links and the handover (§9.2) are unchanged.
- **Phones:** slightly higher portrait viewpoints, since a phone's tall field of view exaggerates eye level and the text covers more of the frame.
- **Reduced motion, low tier, no WebGL:** static viewpoints (on desktop with reduced motion, C appears as a still from its anchor) and no passage scroll. Switching travel on or off keeps the reader's place.
- **Architecture and materials (7B.1):** a five-foot way about 1.5 m deep with a beam, cross beams and timber joists; stepped pillar capitals and plinths; shutters set back in framed reveals with deep sills and hoods; framed shop doors with louvred transoms and granite steps; deeper eaves and a jointed granite kerb; procedural plaster streaks, timber grain, tile courses, varied floor tiles and granite; shade under every projection; a deeper walkway shade with warm spill; and warm lamplight between the transom slats as the street's dusk accent. Generic Straits shophouse forms only: no ornament, signage or specific building.
- **Cost:** the street stays four draw calls, with no new passes, textures, dependencies or assets.
- **Accepted limitations:** a repetitive stylised rhythm, the knot partly clipped in B, little thread in C, an exit faster than the other transitions, a short hold at C and limited desktop-high GPU headroom (PROJECT_STATUS.md, Phase 7 log).

### 9.8 Kuala Lumpur immersive journey and nightfall (approved, Phase 7C)

Kampung at Dusk → Between Two Worlds → The City Awakens: the contrast between Kampung Baru's village houses and the modern skyline, with the city's windows coming on as the reader goes deeper. Values live in `src/content/cameraPath.ts` (`KL_STATIONS`) and `src/content/kualaLumpur.ts` (`nightfall`).

- **A, Kampung at Dusk:** the established arrival, unchanged.
- **B, Between Two Worlds:** a text-free passage after the opening plate (`round(80svh, 1px)` on desktop, `round(60svh, 1px)` below 64rem) carries the camera down to just above the kampung roofs at the river's edge, looking across the houses to the towers. The camera approaches the boundary but never crosses the river; the houses stay at least about 4.5 units away, since their simplified forms read as crude closer than about 2.
- **C, The City Awakens:** as "Three discoveries from Kampung Baru" reaches the reading line, the camera rises and turns so the towers clearly loom over the houses, and holds through the discoveries. It stays far enough from the towers that their simplified geometry does not distract.
- **Gold thread:** B and C sit on the thread's side of the village and look back across it, so the thread sweeps through the foreground at the lower right, clear of the text. Composition only: no extra or decorative thread.
- **Exit:** from C the camera climbs and rejoins the established flight to the epilogue, exactly on it from the epilogue's start; the epilogue handover (§10.7) is unchanged.
- **Phones:** separate portrait viewpoints for B and C keep the houses, the thread and the tower crowns readable above the discoveries panel.
- **Nightfall:** dusk through the arrival; from halfway to B the night rises smoothly, about half at B and complete at C. About 12% more tower panes come on, each at its own threshold so they appear scattered, never as a flash; the city's ambient light dims to 70% (_superseded by Phase 8C.3D, §9.15: the surfaces dim to 64% and cool 25% towards `kl-glass`_); the kampung windows warm 1.6×. It follows the scroll in both directions with no timer, and a direct link lands on the right state at once. At dusk the frame is exactly the approved §9.4 one.
- **Restraint:** no flicker, no random flashing, no horizon glow, no palm sway (the 6I.4 palm stir is retired). The scroll-tied river highlight (§9.5) is kept.
- **Reduced motion, low tier, no WebGL:** dusk only, no passage scroll; static viewpoints (on desktop with reduced motion, C appears as a still from its anchor). Without WebGL the full HTML story remains.
- **Cost:** two guarded branches in the existing city material; no new passes, programs, textures, dependencies or assets.
- **Accepted limitations:** the skyline partly behind content at C at 1024px and on phones, the village near the right edge at compact desktop widths, an exit faster than the original handover, less thread in phone C, B skipped at 320px with 200% text, and a darker departure (PROJECT_STATUS.md, Phase 7 log).

### 9.9 Perak geological landscape (approved, Phase 7D.1 + 7D.1B)

> _Superseded in part (Phase 8C.2.1, §9.11):_ the tower landforms and the unchanged arrival below are historical; the reveal, the valley-floor station, the exit and the restraint still apply.

The valley at geological scale: from the established arrival, the camera comes down to the valley floor so the limestone towers rise above the eye. An interpretive landscape, not a reconstruction of any site. Values live in `src/content/perak.ts` (`karst`, `surface`) and `src/content/cameraPath.ts` (`PERAK_STATIONS`).

- **Landforms:** taller towers (about 1.25×, varying 1.15–1.35× per tower), slimmer, with straighter walls, deeper ledges and erosion, and more exposed cliff faces. The geometry counts are the same as before.
- **Limestone:** darker and matte, never glossy. Bedding seams vary bed by bed, so there is no plaid. Each flat face is slightly lighter or darker by its orientation, so cliffs read as broken stone. A weathered band runs beside the hanging forest, and the edge between rock and forest is crisp. The green, misty palette and the `--pk-*` tokens are unchanged.
- **A, the arrival:** unchanged.
- **B, the valley floor:** about 0.9 units above the floor, nearly level, looking along the valley at the lit tower faces in several depth layers. The thread and the Perak knot cross the foreground at the right. Phones look a little higher and up the valley.
- **Landscape reveal:** a short, text-free pause between Beat 02 and Beat 03 (`round(50svh, 1px)` on desktop, `round(40svh, 1px)` below 64rem), present only while the camera travels, in which the camera descends to B. B is held at 0.75 of it, before Beat 03 and the Gua Kajang plate. It is not an empty hold: the camera moves throughout.
- **Exit:** from B the camera rejoins the established flight to Kuala Lumpur, exactly on it from Kuala Lumpur's start (§9.2).
- **Restraint:** no cave interiors, burials, human remains, prehistoric structures or new archaeological objects. The documentary photograph remains the primary discovery.
- **Reduced motion, low tier, no WebGL:** the static arrival, with no reveal and no added scroll. Without WebGL the full HTML story remains.
- **Cost:** two draw calls, and no new passes, programs, textures, dependencies or assets. The forest canopy noise runs only on forested surfaces.
- **Accepted limitations:** stylised rock with angular faces and pale patches, a modest gain at the arrival, more limited immersion on phones and a late exit near the GPU target (PROJECT_STATUS.md, Phase 7 log).

### 9.10 Natural light and atmospheric depth (approved, Phase 8C.1)

Direction A2, "Natural Light & Air", from the Phase 8C.0 exploration, applied to all three chapters. It supersedes parts of §9 (the time-of-day and fog table), §9.3 (fog, backdrop, environment opacity, tuning note) and §11 (the desktop column-wash stops); those passages are kept as the historical record and marked where superseded. Values: `src/styles/tokens.ts` (`environmentColors`), `src/content/atmosphere.ts` (`sky`, rigs, grades), the chapter content files and `src/scenes/ChapterAtmosphere.tsx`. (The comment above `environmentColors` in `tokens.ts` refers to this section as "§9.6"; this section, §9.10, is the one meant.)

- **Two palettes, two responsibilities:**
  - _Editorial colours_ (`--pg-*`, `--pk-*`, `--kl-*`, core tokens): typography, interface, identity, navigation, text protection and the upper sky.
  - _Environment colours_ (`--env-*`): 3D surfaces, light, fog and air only. Never used for text, so they carry no contrast obligation of their own.
- **Natural materials:** plaster, limestone, forest, road and timber take their own natural colour. They must not inherit the editorial chapter tint (no indigo plaster, no jade rock); Penang's dusk toning is light (0.12) and towards the air, not the chapter colour.
- **Solid settled scenes:** settled environments are opaque (opacity 1 in every chapter). The Phase 6I.1 soft-silhouette principle (worlds dissolving into the page colour) is **retired**. Transparency remains available, and in use, for intentional effects only: the chapter handovers (§9.2), the near dissolve and the far distance fade.
- **Sky and horizon:** each chapter has a sky on the shared backdrop quad, computed from the camera's own view ray, so its horizon follows the camera in every direction of travel and at any size. Upper sky: the chapter's editorial colour, so the reading column meets it without a seam. Horizon: the chapter's natural air. Below it: distant land through the same air. A low sun (Penang, Perak) or urban glow (Kuala Lumpur), restrained (gain ≤ 0.35), and a gentle vignette (≤ 0.2).
- **Sky and fog meet at the horizon:** the distance fog is exactly the horizon tone (tested), so far geometry dissolves into air with no band between the world and the sky. _For Kuala Lumpur, superseded by Phase 8C.3D (§9.15): the city hazes towards the shared analytic sky along its own view ray. Penang and Perak are unchanged._
- **Atmospheric identity per chapter:**

|           | Penang                                                               | Perak                                                                      | Kuala Lumpur                                                              |
| --------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Air       | Warm grey late-afternoon dust (`--env-pg-air`), never an orange band | Humid grey-green haze (`--env-pk-air`), darker than the limestone (tested) | Blue-hour air (`--env-kl-air`)                                            |
| Light     | Warm sun (`--env-pg-sun`) from the street end over a cool sky fill   | Restrained warm key over a grey-green fill                                 | Tungsten village and glass towers (unchanged)                             |
| Materials | Cream, white and pale sea-blue lime wash; terracotta; timber; road   | Grey limestone, forest canopy, meadow, green ranges                        | Unchanged forms; towers separate from the glow as silhouettes             |
| Sky       | Indigo above, sun glow low towards the street end                    | Chapter green above, faint sun glow                                        | Night above, narrow urban glow behind the skyline; deepens with nightfall |

- **Readability over changing light:** brighter horizons must never reduce text below WCAG AA. Verify by measuring rendered contrast against the actual pixels (not only axe), at desktop, compact desktop and phone widths. Desktop: the column wash stays strong under the longest chapter title (to 44rem). Below 64rem: the chapter openings and beats sit on full-width bands of the 85% wash, feathered above and below only, instead of rectangles. _Since Phase 8C.5C these bands are cinematic veils with long eased feathers and a per-chapter strength (§13.2)._ Do not remove protection for aesthetic reasons.
- **Reduced motion and low quality:** unchanged behaviour; every tier and the reduced-motion poses render the same sky, light and fog (the rim stays standard and high only). Kuala Lumpur's sky follows the existing scroll-driven, reversible nightfall, with no loop.
- **Cost:** no new rendering passes, meshes, textures, lights, shadow maps, post-processing or dependencies, and no continuous idle animation: nothing draws while the page is still.
- **Accepted limitations:** the thirteen items in `PROJECT_STATUS.md` (Phase 8 log, Phase 8C.1), including the cylindrical Perak towers (since replaced by massifs, §9.11), the simple Kuala Lumpur architecture, the desktop wash division and the mobile bands.

### 9.11 Perak limestone massifs (approved, Phase 8C.2.1)

The Perak valley's geology since Phase 8C.2.1. It supersedes the tower forms in §9 (Perak limestone), §9.4 and §9.9 (landforms), which are kept as the historical record; §9.9's reveal, stations and restraint still apply. An interpretive valley, not a reconstruction of any particular hill. Values: `src/content/perak.ts` (`massifs`, `karst`, `surface`), `src/scenes/perak/massif.ts`, `src/content/cameraPath.ts`.

- **Seven deterministic massifs** replace the ten cylindrical towers, in three layers: near (a forward massif framing the opening and a low knoll), middle (the great massif and two companions) and distant (two massifs dissolving into the haze). Fewer, larger, broader forms; no two share a silhouette.
- **Form:** lobed, gullied, ragged plans; sheer cliffs on the sides facing the open valley and the key light, steep forested slopes elsewhere; a forested talus apron that starts below the valley floor (never floating); a knolled forested crown set back from the cliff's lip. Relief is value noise, never regular stripes.
- **Limestone:** grey, neutral and matte, with dark water staining and a crisp, irregular rock-to-forest boundary; restrained hanging-forest streaks. The gold thread stays brighter than any limestone.
- **Composition:** the arrival shows the massifs whole beside the opening text (orbit distance 6.4, pitch 0.34). Camera B is close and low enough for the great massif to rise well above the eye, with the thread and the Perak knot in the right of the frame, clear of the corner. On phones, Camera B looks across the valley so the massifs hold the frame between the text blocks and the thread does not dominate. The reveal length is unchanged.
- **Budgets:** limestone triangles at most about 6,000 / 12,000 / 20,000 (low / standard / high; measured 2,998 / 6,670 / 10,806, enforced by a test); one merged mesh, two draw calls, no new passes, no idle rendering. Camera clearance is tested against the built geometry.
- **Accepted limitations:** the nine items in `PROJECT_STATUS.md` (Phase 8 log, Phase 8C.2.1), including the cap-like crowns, the faint cliff banding and the less monumental arrival.

### 9.12 Camera journey resilience (approved, Phase 8C.2.4A, D3)

How a chapter's camera stations stay attached to its story when the editorial content around them changes (photographs enlarged or moved, larger text, opened discoveries). Values live in `src/engine/cameraTimeline.ts`. It supersedes the timing that held the desktop arrival at the chapter's middle (§9.6–§9.9 remain the historical record).

- **Arrival:** each chapter's arrival pose is reached where its camera passage begins, on every screen (portrait screens hold it from the chapter's arrival until then).
- **Passage:** the passage spans a fixed share of the chapter's camera progress, `PASSAGE_SHARE = 0.15`, from k + 0.5 at its start to a passage-end landmark at k + 0.65, so the stations inside it keep their order and spacing whatever surrounds the passage. 0.15 (rather than 0.20) keeps the stations closest to the previously approved positions.
- **Exit:** on blended and portrait screens the flight to the next chapter is centred no earlier than the end of the chapter's discoveries.
- **Unchanged:** the authored poses, `MIN_GAP` (0.02), `EDGE_MARGIN`, the sampler and the journey keyframes; no added 3D travel, page height, passes or geometry. Reduced motion and the low tier keep static primary viewpoints and no passage.
- **Rule for future content:** editorial changes in a chapter with a camera passage must keep the passage after the chapter's arrival. `src/engine/stationOrder.test.ts` and `e2e/camera-stations.spec.ts` guard the presence, order, spacing and authored poses of the stations. A layout whose landmarks are invalid or unordered still falls back to section progress.
- **Rejected:** D2 (arrival and exit anchors without the passage share; it still dropped stations in 5 of 32 measured layouts).
- **Accepted limitations:** the items in `PROJECT_STATUS.md` (Phase 8 log, Phase 8C.2.4A), including faster Perak desktop and Kuala Lumpur portrait movements and verification limited to the tested configurations.

### 9.13 Kuala Lumpur skyline architecture (approved, Phase 8C.3B)

Direction B, the cinematic architectural miniature, from the 8C.3A exploration. It supersedes the twelve-tower description in §9.4, kept as the historical record. Values live in `src/content/kualaLumpur.ts` (`KL_CITY.towers`, `midrise`, `distant`, `skyline`, `surface.floor`) and `src/scenes/kuala-lumpur/city.ts`.

- **Six building families**, hand-placed and deterministic, in one merged procedural geometry with two draw calls (depth pre-pass and colour), the existing city material and no textures:
  1. **The generic tapering pair** (`pair`): two independently designed versions on a faceted round plan with tiered setbacks and slab bands; one with a tapered top tier, a crown cone and a mast, the other with a glazed lantern, a cap and a mast. They are the tallest buildings and the focal point.
  2. **Stepped towers** (`stepped`: chamfered plans, setbacks, a lantern, corner fins on high) and **tapered towers** (`tapered`: narrowing shafts with an open crown frame or a sloping cap).
  3. **Slender glass towers** (`glass`): recessed long faces, a sheared top and a blade fin.
  4. **Residential slabs** (`residential`): a podium, balcony bands at the floor rhythm, roof plant and a water tank.
  5. **Six mid-rise buildings** (`midrise`) on the far riverbank, the transition between the kampung and the towers.
  6. **Eight distant building masses** (`distant`) deep in the haze.
- **Scale and façade:** tower floor spacing 0.20 (0.36 before), so the towers read at their intended scale against the kampung; the lit-pane share is unchanged, so more, smaller windows are lit; fine lines fade with distance before they alias.
- **Interpretive, not a replica:** the pair is a generic tapering pair, not the Petronas Twin Towers. It does not reproduce their star-shaped plan, skybridge or pinnacle rings, and carries no names or branding. The current cone and mast are approved; no further landmark-specific detailing is authorised.
- **Height:** no building above 6.38 (the former tallest crown); the tallest point is 6.30 on every tier.
- **Gold thread:** every building stays clear of the thread's path; tower #6 was moved to keep its gap at 0.83.
- **Quality tiers:** every family keeps its silhouette on low; standard adds chamfers, recesses, twelve-sided plans, bands, frames, fins, balconies on every fourth floor and roof plant; high adds corner fins, ring beams and balconies on every second floor. City geometry stays within the 6k / 10k / 14k triangle maximums (`PROJECT_PLAN.md` §5.1).
- **Unchanged:** the camera journey and stations, the houses and vegetation (at Phase 8C.3B; refined by Phase 8C.3C, §9.14), the atmosphere and nightfall, the lighting, and the dark horizon band (assigned to 8C.3D; _since corrected by Phase 8C.3D, §9.15_).
- **Accepted limitations:** the items in `PROJECT_STATUS.md` (Phase 8 log, Phase 8C.3B), including simple tower shafts, stepped and tapered towers hard to tell apart on narrow phones, a barely visible distant layer and the raised low and standard maximum height.

### 9.14 Kampung Baru architecture and tropical vegetation (approved, Phase 8C.3C)

Direction B continued for the village. It supersedes the kampung-house and palm descriptions in §9.4 (kept as the historical record). Values live in `src/content/kualaLumpur.ts` (`KL_CITY.houses`, `trees`, `palms`, `bananas`, `tones`); the construction in `src/scenes/kuala-lumpur/houses.ts` and `vegetation.ts`, on the builder extracted to `cityBuilder.ts` (with its approved `capped` option) and integrated by `city.ts`. An original architectural interpretation, not a surveyed reconstruction of actual buildings.

- **Five traditional-house families**, one modular construction strategy, so they read as related houses of one place:
  - **H1, long-gable timber (#1, #4):** long plan, deep gable overhang, raised structure, a veranda (serambi) under its own lower roof, a kitchen wing, timber walls.
  - **H2, small gable (#2, #7):** compact plan, lower roof profile, a side landing and stairs, no veranda. A smaller related house, not a scaled H1.
  - **H3, hipped roof (#5, #8):** hipped main roof and hipped veranda roof, on raised construction.
  - **H4, part-masonry (#3):** plastered ground floor, timber upper floor, a vented gablet; a transitional character, without implying a specific construction history.
  - **H5, plastered bungalow (#6):** low plinth, plastered walls, a porch on columns; grounded residential proportions.
- **Construction vocabulary:** roof planes pass through the top of the walls, so the eaves overhang below and no roof floats; overhangs (eaves 0.14, gable ends 0.19), ridge caps, and fascia and barge boards from standard; vented gables (tebar layar); posts on footings under a floor beam; raised floor platforms; verandas; stepped staircases on stringers with handrails from standard; window sills, shutters and heads, and door heads, built only on walls facing the camera's side; secondary kitchen wings and lean-tos tucked under the main eaves. Tile courses, boards, openings and louvres stay in the existing procedural material (no per-tile modelling, no textures).
- **Deterministic variation:** every variation comes from a house's authored fields (plan, roof rise, wall and roof tints, entrance, veranda depth, kitchen wing, stair offset). The added tones are mixes of existing tokens; house parts use the existing timber, plaster, tile, sheet and rail surface kinds.
- **Vegetation:** ten trees (seven before) with lobed canopies in two forms, rounded and spreading, layered light and deep; six coconut palms (five before) with curved trunks and crowns of arching, folded fronds varied by age (the existing environmental sway is unchanged); four banana clumps as a low middle layer. Deterministic, and the current density is approved: no further vegetation expansion is proposed.
- **Quality tiers:** every tier keeps each house's footprint, roof form, foundations, verandas, stairs and wings, and each plant's silhouette; standard and high add details (trim, vents, rails, sills; shutters, heads, corner posts and a fuller post grid on high; more canopy lobes, fronds and facets). City geometry: 4,357 / 8,297 / 11,893 triangles, within the preferred working ceilings of 5,000 / 8,500 / 12,000 and the absolute maximums of 6,000 / 10,000 / 14,000 (`PROJECT_PLAN.md` §5.1). The remaining capacity is not an instruction to add detail.
- **Gold thread and camera:** houses and plants keep at least 0.5 from the thread's surface (house #8 moved 0.20 in x, its stair turned away; two palms moved locally); the thread and camera journey are unchanged. Physical clearance does not guarantee visibility: the slightly higher thread occlusion at portrait station C is accepted.
- **Unchanged:** the completed skyline (§9.13), the ground, river and lanes, the materials, lighting, atmosphere and nightfall, the camera, and the dark horizon band (assigned to 8C.3D; _the materials, lighting, atmosphere, nightfall and horizon since refined by Phase 8C.3D, §9.15_).
- **Accepted limitations:** the fourteen items in `PROJECT_STATUS.md` (Phase 8 log, Phase 8C.3C), including H3 and H5 appearing similar from the raised station, barely visible fine high-tier details, saturated roof colours and stairs simplifying into diagonals on narrow phones.

### 9.15 Kuala Lumpur materials, lighting and atmosphere (approved, Phase 8C.3D)

**L2, the cinematic blue hour:** cool air over warm architecture. It was compared, as production builds, with L1 (restrained natural twilight: grey-blue, flat, a nightfall that barely registers) and L3 (deeper cinematic night: the foreground houses sink and lit windows dominate). L2 is the only direction in which the houses' structure stays readable at B and C and the nightfall remains meaningful. It supersedes the Kuala Lumpur sky, haze, material and nightfall values of §9.4, §9.8 and §9.10 (kept as the historical record). Values live in `src/content/atmosphere.ts` (`KL_ATMOSPHERE`) and `src/content/kualaLumpur.ts` (`tones`, `surface`, `lighting`, `nightfall`); the shader in `src/scenes/stageMaterials.ts` (`SKY_GLSL`) and `src/scenes/kuala-lumpur/cityMaterial.ts`.

- **The horizon problem it corrects:** the sky glow ended abruptly at the horizon, sky and ground met in a near-hard transition, and the city's haze colours did not sufficiently match the backdrop. Together they read as a dark band behind the skyline.
- **Continuous atmosphere:** one shared analytic sky (`landwovenSky`) for the backdrop and the city. Kuala Lumpur blends its horizon continuously (softness 0.05; default 0.006), darkens the distant ground more gradually (falloff 0.35; default 0.16) and carries its glow 60% below the horizon. The city hazes towards that same sky along its own view ray, building up over 10–26 units to at most **68%**; the **26 → 40 distance fade is separate** and unchanged. The coordination of sky and haze is approximate: it is not an exact colour match for every distant surface. Penang and Perak keep their previous sky exactly.
- **Materials** (procedural, in the city shader, from existing per-vertex data; no textures, no new attributes; not physical reflections or photorealistic materials):
  - _Timber:_ shaded walls more visible (shade gain 1.40), painted trim on window and door frames.
  - _Plaster:_ its shade lifted 15% towards its key's neutral, so it separates from timber.
  - _Roofs:_ more restrained; clay tile keeps 68% of its previous saturation, under a softer warm key (terracotta, not orange).
  - _Glass and metal:_ a subtle analytic sky reflection, Fresnel-weighted (about 5% face on, 33% at grazing angles); glass darkened ×0.86, metal sheet at 60% of the glass sheen. The structure stays matte.
  - _Vegetation:_ its own key with little tungsten warmth and a jade-tinted shade, so leaves read green, not olive.
  - _River:_ a softer highlight (0.34; 0.48 before).
- **Light:** the shared `ChapterLights` rig, which also lights the gold thread, is unchanged; the blue-hour balance lives only in the city's own grade. (An intermediate change to the shared rig was reverted to preserve the thread.)
- **Nightfall:** scroll-controlled and reversible, as in §9.8. The surfaces dim to 64% (70% before) and cool 25% towards `kl-glass`; the sky darkens through configurable `night` shares; the haze follows the darkened sky. The low tier and reduced motion keep the static dusk. The canvas exposes `data-kl-nightfall` for verification.
- **Preserved:** the skyline, houses and vegetation (geometry identical; 4,357 / 8,297 / 11,893 triangles), the camera and D3 journey, the gold thread, the documentary photographs and editorial content; two city draw calls, no new passes, assets or dependencies, demand-based rendering.
- **Accepted limitations:** the items in `PROJECT_STATUS.md` (Phase 8 log, Phase 8C.3D), including darker, browner foreground houses and strongly faded distant towers at full nightfall (to be assessed in 8C.3E), the minor banana-stalk shading, the approximate haze, and the reverse-scroll GPU cost.

### 9.16 Kuala Lumpur editorial composition (approved, Phase 8C.3E)

**The completed architecture should read on the live page, not only in the scene.** On desktop the fixed column wash (§11) dimmed the left of every Kuala Lumpur frame throughout the chapter, although every Kuala Lumpur text block already carries its own protection. Kuala Lumpur therefore sets it aside. CSS only, in `src/styles/layout.css` (the Kuala Lumpur block at the end), at 64rem and above:

- **Column wash:** `.stage::after` fades out (`--dur-slow`; instant under reduced motion) while `:root[data-chapter='kuala-lumpur']`, and returns for the other chapters and the epilogue.
- **Opening:** the title and introduction carry the wash themselves (`#kuala-lumpur .chapter-section__opening::before`): the same fall-off (84% → 80% at 30rem → 76% at 43rem → 30% at 47rem), transparent at 52rem from the column (5rem sooner), feathered above and below, scrolling away with the text. Kuala Lumpur's title ends inside the full-strength part.
- **Discoveries:** the panel's veil fades out over `--space-9` (6rem; 3rem before). Its strength under the text is unchanged.
- **Unchanged:** the beat and discovery veils under the actual text, the plate texts, Plate 03·2's band, the discovery interaction and expanded states, the documentary plates, the chapter exit and epilogue handover, and phones (below 64rem, the full-bleed bands of §9.10 and §11 apply unchanged, including with 200% text).
- **Rule kept:** removing a shared scrim is acceptable only where every text block keeps its own protection, verified by measuring rendered contrast against the actual pixels (§9.10). The Kuala Lumpur measurements and limits are in `PROJECT_STATUS.md` (Phase 8 log, Phase 8C.3E).
- **Accepted, not outstanding:** the atmospheric departure into the epilogue (the city fades with distance after C), the Beat 02 position over the central houses at C, the modest arrival change, the full-nightfall foreground darkness and distant-tower attenuation (§9.15), and the unchanged mobile composition (8C.5). Extending the city's visibility or lowering the departure camera was considered and rejected.

### 9.17 Penang heritage streetscape (approved, Phase 8C.4)

**The street should read as George Town shophouse rows built over time, not as one repeated front.** The families are modelling categories, informed by George Town World Heritage Incorporated's shophouse styles and the approved Armenian Street and five-foot-way photographs. They are **artistic interpretations, not formal historical classifications**. There is no signage, ornament motif or invented inscription.

- **Families** (`src/content/penang.ts`; builder `src/scenes/penang/streetBuilder.ts`):

  | Family   | Form                                                                                                                                            |
  | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
  | early    | Low upper storey; deep eave on a timber fascia; plain pillars                                                                                   |
  | southern | Continuous louvred shutter band under a fanlight strip; glazed jade ventilation grilles in the apron; frieze; deep ledge; stepped bracket heads |
  | straits  | Framed windows with fanlights and hoods; pilasters; cornice; arched five-foot-way openings                                                      |
  | deco     | Stepped parapet hiding the roof; horizontal window band under a sunshade ledge; broad flat piers; beam as a flush band                          |

- **Arrangement:** authored, in runs of at least two. Far row: southern ×2, straits ×2, early ×2, southern ×3, deco ×2. Near row: southern ×2, straits ×2. Widths, storeys, bays and tones are unchanged.
- **Structure:**
  - the five-foot way's beam, floor and kerb on every tier;
  - semi-elliptical arches spanning exactly between pillars, meeting the beam (one instanced mesh, plus its depth pass);
  - a party wall closing every change of roof height;
  - roofs stopping behind parapets;
  - inward-only bracket heads at the row ends.
- **Materials** (Penang shader only; no textures, lights or passes added):
  - grilles in `pk-jade` towards `bone`;
  - a patterned encaustic-style runner on the walkway floor, visible at close range only;
  - a warm bounce on the soffits at the pillar line.

  Penang's lighting values are unchanged.

- **Budgets:** triangle ceilings of 4,500 / 10,000 / 13,000 (low / standard / high), enforced by `streetBuilder.test.ts`; measured 4,024 / 7,600 / 10,276. Street draw calls are 6. Building-to-thread clearance is ≥ 0.578; camera-to-building clearance is ≥ 0.3 (0.8515 desktop, 0.9632 portrait).
- **Preserved:** the D3 camera, the gold thread, Plates 01·1–01·3 with their captions and licences, and the editorial content.
- **Accepted limitations:** the historical dark rendering artefacts near Plates 01·2 and 01·3 (cause unconfirmed), and the performance validation deferred to Phase 9 (`PROJECT_STATUS.md`, Phase 8 log).

## 10. Signature opening and epilogue (Phase 6)

The journey opens and closes on the same dark ink ground, so the gold thread reads as light from the first screen to the last. This section records what is implemented (`src/components/story/Hero.tsx`, `FirstThread.tsx`, `firstThread.ts`, `Epilogue.tsx`, `WovenMemory.tsx`, `wovenMemory.ts`, `src/styles/layout.css`, and for the 3D side of the opening `src/content/opening.ts` and `src/scenes/threadOpening.ts`). It uses only the existing tokens.

### 10.1 Palette

- The opening and the epilogue set `data-palette="opening"` / `"epilogue"` on `<html>`: `--chapter-bg` ink, `--chapter-fg` paper, `--chapter-accent` thread-gold, `--chapter-accent-2` bone and `--chapter-shadow` ink-soft. These are approved AA pairs (§2.3).
- Hero text uses `--chapter-fg`, never an accent colour: an accent-coloured line failed axe contrast once the Perak palette blended in behind it.
- Swaps into and out of both sections blend like the chapter swaps (§2.2).

### 10.2 The opening: "The First Thread"

- **Composition, top to bottom:** the wordmark, the tagline, the volume (mono eyebrow and Fraunces title), the three destination names (Penang · Perak · Kuala Lumpur) with the `FirstThread` artwork beneath them, and the "Explore the Stories" call to action. These fill the first screen below the sticky header (and above the bottom chapter bar under 64rem); vertical spacing gives way on short screens, so the call to action stays on the first screen. The introduction follows beneath.
- **Typography:** the wordmark is uppercase at `min(--step-7, 12.5vw, 17svh)` with display leading and tracking; the tagline is Fraunces italic at `--step-3`; the volume title is Fraunces at `--step-1`; the lede is `--step-1`, at most 46ch.
- **Call to action:** a plain link to Penang, in mono `--step--1` caps, filled with `--chapter-fg` and lettered in `--chapter-bg`, at least 44px tall. On hover a gold thread underline appears beneath the label (decorative).
- **`FirstThread` SVG** (640 × 220 user units, static, deterministic): three 1px strands, one under the centre of each destination name, fade in from the labels (gold gradient) and gather at a knot (an ink-filled diamond outlined in `--thread-gold-bright`). From the knot they twist into one three-ply thread (four and a half twists) that leaves towards the lower right, where the 3D thread enters the Stage, and fades out. Depth comes from line weight and opacity: a 7px underlay at 14%, then plies of 1.6px, 1.2px (80%) and 1px (60%). Strokes are non-scaling.
- The destination names and the artwork share one width (`min(100%, 40rem, 80svh)`), so each name sits above its strand. Below 22.5rem (and at enlarged text) the names spread evenly and wrap instead of sharing equal thirds.

### 10.2.1 The opening sequence (approved)

On arrival, the opening plays a one-time entrance: the text and artwork settle within about 1.5 seconds, and the sequence ends with the glint at about 2.7 seconds (on desktop the 3D thread carries the glint on to about 4.3 seconds, §10.2.2). Its movements overlap rather than queue, and every value is set in `layout.css` (the "opening sequence" block).

| Starts     | Element                   | Motion                                                                              | Duration, easing                        |
| ---------- | ------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------- |
| 0ms        | Wordmark                  | Left-to-right mask unveil (a 40–60% soft edge), fade, rise 0.12em                   | 900ms, `--ease-out-silk`                |
| 160ms      | Tagline                   | Fade, rise 10px                                                                     | `--dur-slow`, silk                      |
| 280ms      | Volume                    | Fade, rise 10px                                                                     | `--dur-slow`, silk                      |
| 300ms      | Destination names         | Fade                                                                                | 600ms, silk                             |
| 300–420ms  | The three strands         | Draw down from their names (stroke dash), 60ms apart                                | 700ms, `--ease-weave`                   |
| 560ms      | Call to explore           | Fade, rise 6px                                                                      | 700ms, silk                             |
| 880ms      | Knot                      | Fade, scale from 0.4                                                                | `--dur-base`, silk                      |
| 880ms      | Wordmark's gold full stop | Fade, scale from 0.4, in step with the knot (Phase 6I.2)                            | `--dur-base`, silk                      |
| 920–1000ms | Core and the three plies  | Draw out of the knot towards the 3D thread, 40ms apart; the last ply ends at ~1.56s | 560ms, silk                             |
| 1900ms     | Glint                     | One short bright dash travels once along the braid's centre line (Phase 6I.2)       | 800ms, `cubic-bezier(0.45, 0, 0.25, 1)` |

_Phase 8B.1 (§10.10) retimed the destination names, strands, knot, full stop and plies, and added the call-to-action lead line; the rows above record the Phase 6 schedule, and the glint and the total length are unchanged._

- **Playback:** only on arrival at the opening (no hash, `#` or `#hero`), with motion allowed; the saved Motion choice wins over the system preference. `Hero.tsx` sets `data-opening="play"` on first render and removes it when the glint's animation ends (`OPENING_FINAL_ANIMATION`; before Phase 6I.2, the last ply's), or as soon as any animation is cancelled. It never replays: returning to the opening, "Return to the Beginning", Back/Forward and Motion toggles leave the opening complete.
- **Reduced motion, deep links and no JavaScript:** the opening is complete from the first frame. Reducing motion part-way stops the sequence at once, fully shown.
- **Natural end state:** every keyframe animates from a hidden or offset state to the element's own style, so once the attribute is removed nothing changes. Without animation support everything is simply shown.
- **Fonts:** text is never held for the web fonts. The sequence runs on the metric-matched fallbacks (`fonts.css`) when they have not arrived.
- **Call to explore:** in place and clickable from the first frame. Focus or hover shows it in full at once (an `!important` override, which does not restart the animation).
- **Cost:** opacity, transform, a mask and stroke dash offsets only. There is no layout change, timer or idle animation. On desktop the 3D Stage plays its own finite part of the opening (§10.2.2).
- **No layout change, including the full stop (Phase 6I.2 correction):** the full stop is an `inline-block` while it animates (so it can scale), and an atomic inline adds a line-break opportunity before it. At 1024px, where the wordmark is already about 9px wider than its column at rest, this wrapped the full stop onto its own line for the whole sequence: the title doubled in height and pushed the tagline, volume, braid and call to explore down about 80px. The title is `white-space: nowrap` while the sequence plays, so the wordmark and its full stop keep one line and their final size from the first frame. `e2e/opening.spec.ts` checks at 1000, 1024, 1280, 1440, 390 and 320 that the wordmark's box, the full stop's line and the positions of everything below it are the same while the opening plays as after it; the 1024 case fails without the correction.

### 10.2.2 The signature opening: "Living Thread" (approved, Phase 6I.2)

The hero's woven SVG thread becomes the 3D thread: on desktop the two read as one continuous gold thread that leaves the first screen and carries the journey. Values live in `src/content/opening.ts`; the 3D side is `src/scenes/threadOpening.ts`, wired in `src/scenes/StageCanvas.tsx`.

- **Direction:** two were prototyped. **A, "Living Thread"** (approved) continues the existing braid into the Stage with one glint. **B, "The Loom"** was rejected: its sequential strand drawing and untwisted braid replaced the approved opening sequence rather than continuing it, its weaving was visible only with WebGL on desktop (phones and no-WebGL would have kept nothing of it), and it added more motion to the first screen. Nothing of B is used.
- **Join (desktop, 64rem and up, with WebGL):** the Stage shows on the hero. Its view is lens-shifted (`setViewOffset`) so that a point of the 3D thread lands exactly on the SVG braid's centre line near its exit (`anchor.t` 0.93, where both run upwards in the same direction), at the depth where the 3D braid is as wide on screen as the SVG braid (found by bisection). The joining point is measured from the artwork's live position, so it holds at every desktop width, while resizing and when web fonts move the layout (re-measured on scroll, resize and by a `ResizeObserver` on the hero). This removed the prototype's ~40px gap at 1024px.
- **One thread at the join:** across it the 3D plies taper to the SVG's line weight (`taper` 0.38 over 1.6 units) and fade in from 80% opacity (`joinOpacity`), and the SVG braid holds its fade at full opacity up to the join (`LEAVE_HOLD`), only while the joined 3D thread is shown (`svg.first-thread[data-joined]`, set by the Stage). Elsewhere (phones, no WebGL, after the handover) the SVG fade is unchanged.
- **Draw and glint (finite):** the 3D thread draws on from the join into depth (1.35–2.65s), after the SVG plies have drawn out of the knot; the glint then continues along it (2.65–4.3s, one band of extra emission). Then nothing animates.
- **Scroll handover (desktop, in screens of scroll):** up to 0.25 the joined thread follows the braid and shortens (its far fade ×0.4), clear of the chapter rail; 0.26–0.42 it fades out; 0.42–0.46, unseen, the join lets go; 0.48–0.70 it re-emerges in its own framing together with the threshold arcade, with no snapping, separation or duplicated thread. From 0.7 of a screen the Stage is exactly as before, and from 0.75 the journey is pixel-identical to the §9.2 behaviour.
- **Desktop arcade timing:** the threshold arcade's desktop fade-in moved to camera progress 0.72–0.9 (`THRESHOLD.visible.desktopIn`, blended by composition), so no archway appears early or crosses the chapter rail during the handover; it is complete by 0.75 of a screen at every desktop width. Portrait screens keep 0.55–0.85.
- **Phones (below 64rem):** the SVG braid as before, with the glint and the gold full stop only; the Stage stays hidden on the hero (§10.7). Narrowing to below 64rem while on the hero (rotation, resizing) hides the 3D thread during the Stage's fade, so it is never seen re-posing across the artwork.
- **Reduced motion, deep links, a page already scrolled, or a Stage ready after 8s:** no draw or glint; on desktop the joined 3D thread is simply whole. A Stage that is ready after its draw start but before 8s starts the draw at once. **No WebGL:** the SVG opening is identical to before.
- **Interaction:** the opening never blocks: the call to explore, the chapter links and scrolling work from the first frame.
- **Rendering cost:** demand rendering throughout. A driver waits on a timer until the draw, invalidates frames only from 1.35s to 4.3s and then stops for good; nothing renders while the page is still. No dependencies, post-processing, bloom or particles; DPR caps unchanged (1.0 / 1.25 / 1.25). Opening GPU p95 (warm, 1440×900 at DPR 2, Intel UHD, ANGLE D3D11): **13.7ms** at desktop standard and **14.9ms** at desktop high, within the 14–15ms budget. These are **single runs** per tier (memory-limited) and indicative only. Cold-start spikes (about 18–22ms maximum) are unchanged in kind; shader precompilation remains a separate open item.

### 10.3 The epilogue: "The Woven Memory"

_Historical: the original epilogue. Its composition, closing knot, layouts and 4:3 frames (§10.3–§10.5) are superseded by the Eternal Thread (Phase 8D.1C, §10.13); the headline, memory labels, plates, credits, loading and ids still apply as described there._

- **Composition, top to bottom:** the "Epilogue" eyebrow; the headline; a knot rule (a 16rem gold line fading at both ends, with a diamond knot); a short reflection (`--step-1`, at most 40ch); the three memories under the `WovenMemory` arrival; the closing knot; the tagline; "Return to the Beginning"; and the colophon, "Sources and Image Credits" (§10.9).
- **Headline:** "Three places. One woven story.", one sentence to a line with the second in italic, at `clamp(--step-5, 8vw, --step-6)` with display leading. It is the largest type after the wordmark.
- **Memory labels:** the chapter numeral (Fraunces italic, `--step-4`), the place (mono caps) and the chapter title (Fraunces italic, `--step-1`). Each label is an `<h3>`, and each memory has an open knot on the thread (an ink-filled diamond outlined in `--thread-gold-bright`).
- **Tagline:** _Every Land Has a Story._, Fraunces italic at `--step-4` (since Phase 6I.5, `clamp(--step-4, 6vw, --step-6)` as the final frame, §11). **Return to the Beginning** shares the call-to-action style and is a plain link to `#hero`.

### 10.4 The `WovenMemory` motif and the closing knot

- **Arrival:** the plied gold thread arrives from the upper right, where the 3D thread leaves the Kuala Lumpur journey, and runs back along the top of the memories. Over each memory one ply leaves it and drops to that memory's knot (Kuala Lumpur first, then Perak, then Penang), so the single cord resolves into three strands: the opening reversed, without repeating its shape.
- **Close:** below the memories the three strands gather again into the closing knot above the tagline (since Phase 6I.5 joined to the tagline by a fine gold line, §11). The closing knot is filled (a gold centre inside the outlined diamond), where the memory knots are open: the journey tied off. It is drawn in CSS, so it keeps its shape while the drawing stretches.
- **Drawing:** each part has two static drawings, and CSS shows one. The row drawing (1200 × 120 user units) stretches across the triptych (`preserveAspectRatio="none"`, non-scaling strokes), and its drops line up with the columns because the column gap (`MEMORY_GAP`, 4%) is shared with the layout. In the stacked and row layouts the column drawing sweeps the thread down to the left edge, where it becomes the gold rule running past the memories, and the close sweeps that rule back to the centre knot. Plies are a step heavier than the opening's (a 10px underlay at 16%, then 2.2px, 1.8px at 90% and 1.5px at 80%), so the cord still reads as twisted at phone width.
- Both motifs are purely decorative: `aria-hidden`, not focusable, with no text, and ordinary SVG, so they show with or without WebGL. Nothing animates. _(Phase 8B.1: where scroll-driven animations are supported and motion is allowed, the reader's scroll now reveals them and ties the closing knot, §10.10; their static drawing is the fallback.)_

### 10.5 Memory layouts and photography

- **Layouts** (rem breakpoints, so they follow the reader's text size):
  - _Below 40rem, stacked:_ one column beside a gold rule, with each memory's label above its photograph.
  - _40–72rem, editorial rows:_ the photograph on the left (9fr) and the label, caption and credit on the right (11fr), sharing the row through a subgrid.
  - _72rem and up, triptych:_ three columns under the thread. Labels, photographs and captions share rows across the columns (subgrid), so the photographs line up.
- **Photographs (Phase 8A):** Penang Street at China Street (E·1), Gua Kajang (E·2, also 02·1) and the 2010 Kampung Baru house (E·3, also 03·1). The 2023 village-and-skyline photograph moved into the Kuala Lumpur chapter as Plate 03·2. The thread composition and ending are unchanged. _(Phase 8C.2.6: E·2 is now the Lenggong aerial, also Plate 02·1; Gua Kajang stays in Perak as Plate 02·2, §7.6.)_
- **Photograph treatment:** memory photographs are exhibition plates (§8), 4:3 and as wide as their column, with no mat _(Phase 8C.2.6: the 4:3 frame is enforced for every memory, and a wider photograph is cropped to its centre by CSS, §7.6)_. The gold thread runs along the top edge, drawn outside the frame so the reserved aspect ratio is untouched, and the mount hairline closes the other three sides. The plate number (E·1 to E·3) opens the label.
- **Attribution hierarchy:** as on every plate (§8): the title, any historical context (left out where the epilogue has its own caption), then, set apart beneath a hairline, the full credit. Every appearance of a photograph carries its full credit.
- **Loading:** the image element is only created when its frame comes within 75% of a screen of the viewport, then loads lazily with async decoding and a responsive `srcset` (480, 800 and 1200px WebP). The frame's aspect ratio reserves the space first, so nothing is requested at the hero and nothing moves when an image arrives.
- **Ids:** each memory figure takes the id `memory-<photo id>`, so a photograph shown in both a chapter and the epilogue never duplicates an id.

### 10.6 Text protection over the Stage

- Every hero and epilogue text block takes the standard text scrim: a feathered wash of `--chapter-bg` at 85%, sized to the text (no cards), decorative only, following the palette.
- The unframed memory captions draw their scrim on `figcaption::before` at `z-index: -1`, which lands in `<main>`'s stacking context: beneath all of the story layer but still above the fixed Stage. Painting it on the caption itself would let a later grid item's feather dim the place label above it, the photograph and the gold rule.

### 10.7 Stage visibility, reduced motion and no WebGL

- **Tablets and phones (below 64rem):** while `data-palette` is set (the opening or the epilogue), the 3D canvas and the static fallback are hidden (opacity 0), because there the camera's views would run the thread straight through the artwork and the memories. They return over `--dur-cinematic` with `--ease-weave` as a chapter begins. Only visibility changes; the scene, camera and renderer carry on.
- **Wider screens (from 64rem), where scroll-driven animations are supported:** the gold thread is handed over with the scroll, so the handover scrubs and reverses with it, and only the canvas's opacity changes.
  - _Opening (Phase 6I.2):_ the 3D canvas is shown on the hero, its thread joined to the woven `FirstThread` (§10.2.2). The handover as the hero scrolls away follows the scroll in script; it replaced the earlier `stage-emerge` scroll-driven animation.
  - _Epilogue:_ the 3D thread stays through the epilogue's title and fades as the memories rise into view (`stage-yield` on the `--memories` view timeline, `cover 10vh` to `cover 40vh`), so it is gone before it could cross the `WovenMemory` motif. It stays hidden beside the closing knot, the colophon and the footer, and returns the same way on scrolling back into Kuala Lumpur.
  - Both handovers are complete at their section's edge, so nothing jumps when the palette changes.
- **Wider screens without scroll-driven animation support (currently Firefox):** the opening's join is scripted, so it applies there as well (not yet verified in Firefox). In the epilogue the canvas fades out over `--dur-cinematic` with `--ease-weave` once the epilogue becomes the current section. This fallback was accepted.
- **Reduced motion:** transitions shorten to 0.01ms, so palette swaps and the Stage's return are effectively instant. The opening's join and its scroll handover still apply, because they follow the reader's own scrolling; the draw and glint do not play, and the joined thread is whole. The epilogue's does not: the camera jumps straight to its overview, so the canvas is hidden as soon as the epilogue becomes the current section. The SVG motifs are static, so nothing else changes.
- **No WebGL:** the opening, the epilogue, their SVG motifs and the photographs are all HTML and SVG, so both sections are complete without WebGL. The Stage shows its static woven-thread fallback, which is hidden at every width while the opening or the epilogue is current (it would cross the woven thread, and there is no 3D thread to hand over to), and returns as a chapter begins.

### 10.8 Responsive and enlarged-text requirements

- No horizontal overflow from 320px to 1440px at standard and 200% text, verified with real browser text scaling (not page zoom) and covered by `e2e/epilogue.spec.ts`, `e2e/opening.spec.ts` and `e2e/text-scaling.spec.ts`.
- The opening and its call to action fit the first screen at 390 × 844.
- All targets are at least 44px tall, and the keyboard focus indicator (§8) is unchanged.
- Known trade-off: the wordmark's 12.5vw width cap does not grow with enlarged text.

### 10.9 The colophon: "Sources and Image Credits" (Phase 6; historical)

_Historical: superseded by the Living Archive Collector's Edition and cinematic footer (§10.14, Phase 8D.1D.2, `24fc3e2`). The record below describes the Phase 6 design (`4cebbdd`); where it differs from §10.14, §10.14 applies. Still current: the `<section id="colophon">` named by the h3 "Sources and Image Credits", the complete citations (`citation()`), the per-photograph credit ids (`credit-<photo id>`) used by plate numbers, lazy creation near the viewport (`useNearViewport`), and reuse of already-fetched files through matching `sizes`._

The colophon closes the epilogue as a quiet editorial research archive: quieter than the opening and the epilogue, on the same ink ground. It is implemented in `src/components/story/Colophon.tsx`, `src/content/colophon.ts` and `src/styles/layout.css`. It uses only the existing tokens and adds no animation, imagery or WebGL.

- **Structure and headings:** a `<section id="colophon">` inside the epilogue, named by its `<h3>` "Sources and Image Credits". Five `<h4>` sections follow: Cultural sources, Documentary photography, Original digital artwork, Design and development, and Project information. Each chapter group in the sources is an `<h5>` that reads "Chapter 01: Penang" and so on. The section is a focus target (`tabIndex=-1`) for the footer's "Sources and image credits" link and for `#colophon` deep links, and it lands below the sticky header.
- **Introduction (centred, like the epilogue):** the "Colophon" mono eyebrow; the heading in Fraunces at `--step-4`; the line _Behind every thread, a story._ (Fraunces italic `--step-1`, bone), which is a paragraph, not a heading; one short note in bone (at most 44ch) on the sources, the documentary photographs and the original artwork; and a static 8rem gold thread rule fading at both ends. Unlike the epilogue's knot rule, it has no knot, and no hero motif is reused.
- **Editorial hierarchy:**
  - The records below the introduction are set left-aligned for reading.
  - Section labels are mono caps at `--step--1`, followed by a hairline running to the edge.
  - Primary text (source and photograph titles, and the main statements) is paper at `--step-0`. Supporting text (notes, authors, licences and secondary sentences) is bone at `--step--1`.
  - Gold is limited to the short rule, the large chapter numerals, the middle-dot separators, the external-link arrows and the link underlines.
  - There are no cards, panels, glows or textures. Sections are separated by space, with hairlines only between chapter groups.
- **Cultural sources, a chapter index:**
  - The three groups (01 Penang, 02 Perak, 03 Kuala Lumpur) are stacked vertically and separated by hairlines.
  - Each group shows the chapter numeral (Fraunces italic `--step-3`, gold), the place (mono caps) and the chapter title (Fraunces italic, bone).
  - From a colophon width of 44rem the chapter sits in an 11rem column beside its sources. Below that it sits above them.
  - The sources fill columns at least 22rem wide, so there are two columns at 1440px and one on narrower screens.
- **Source entries:**
  - The title is the link (paper, gold hairline underline, a small gold arrow).
  - Beneath it is one bone line with the author or publishing body, the journal in italic `<cite>` and the date in mono.
  - The parts are separated by a gold middle dot that is hidden from screen readers, which hear a comma instead.
  - Each source keeps its complete citation: `citation()` in `colophon.ts` joins the parts back into the original wording, and a unit test checks every one.
- **Documentary photography:**
  - Six credit entries, in story order and then the epilogue's own. Each has a small copy of the photograph (6rem wide, at the approved crop and its own aspect ratio, decorative with `alt=""`).
  - Each entry also shows, in full and always visible: its plate numbers ("Plate 01·1", or "Plates 02·1 and E·2" for Gua Kajang _(Phase 8C.2.6: now for the Lenggong aerial; Gua Kajang reads "Plate 02·2", §7.6)_; mono caps in `--thread-gold-bright`), the "Shown in" note (mono caps), the title linked to its source, the photographer and source, the licence linked to its deed, the changes made and, for the two ShareAlike photographs, the adapted image's licence on its own line.
  - Nothing is hidden behind hover.
  - The entries fill columns at least 28rem wide, so there are two columns at 1440px. Below a colophon width of 22rem (narrow phones, or enlarged text) the photograph sits above its credit at 7rem wide.
  - Each photograph's complete credit also stays beside it wherever it appears. The colophon is an additional, consolidated record.
  - Each entry is a focus target (`tabIndex=-1`, id `credit-<photo id>`) for its plates' numbers (§8).
- **Thumbnail loading:**
  - A thumbnail is only created when it comes within 75% of a screen of the viewport (`useNearViewport.ts`, shared with the documentary plates), then loads lazily with async decoding. Its frame reserves the ratio first, on an ink-soft ground.
  - Its `sizes` attribute matches the photograph's previous appearance (the epilogue memory, otherwise the chapter plate, with `OPENING_PLATE_SIZES` for the opening plates; `photoSizes.ts`), so on a full journey the browser reuses files it already has. Only the five-foot-way photograph, which is otherwise shown only inside a discovery, may add a request: its 480px file, about 54 KB.
  - Nothing is requested at the hero.
- **Closing information:**
  - "Original digital artwork" and "Design and development" sit side by side when there is room (columns at least 24rem wide), each leading with its main statement and setting the secondary sentence smaller in bone.
  - "Project information" follows as a centred closing statement: its label between two hairlines, the first paragraph in Fraunces italic `--step-1` and the disclaimer smaller in bone.
- **Links:** every colophon link is external. It opens a new tab, says so to screen readers, keeps the standard focus indicator (§8) and thickens its gold underline on hover.
- **Responsive behaviour:**
  - The colophon is a size container, so its layouts follow its own width in rem, and therefore the reader's text size.
  - Long titles and URLs wrap (`overflow-wrap: anywhere`).
  - Verified with no horizontal overflow or clipped text at 1440, 1024, 768, 390 and 320px, at 200% text (Chromium and Firefox), with reduced motion and without WebGL.
- **Desktop chapter rail (historical, Phase 6; removed in Phase 6I.5 with the rail itself):**
  - The rail recedes as the colophon rises into view (a `--colophon` view timeline, `cover 20vh` to `cover 50vh`), and returns on scrolling back up. It is CSS only, with no scroll listeners.
  - Once faded it is also `visibility: hidden`, so it leaves the Tab order. The header's chapter links remain, and a rail that already holds focus stays as it is.
  - It changes opacity only, so it also applies under reduced motion. The rail is unchanged in every story section, and the bottom chapter bar below 64rem is unaffected.
  - Without support (currently Firefox), the rail stays visible.

### 10.10 Cinematic opening and closing (approved, Phase 8B.1)

Concept: "The Living Thread — From Three Places to One Story". A refinement of §10.2–§10.4, not a redesign: the same wordmark, artwork, motifs, palette and composition. Values live in `layout.css` (the "opening sequence" block and the epilogue's scroll-driven block); `navigateInstantly()` is in `src/lib/hashNavigation.ts`.

- **Opening sequence (Direction A2), replacing the corresponding §10.2.1 rows:**

  | Starts               | Element                          | Motion                                                                                    | Duration, easing      |
  | -------------------- | -------------------------------- | ----------------------------------------------------------------------------------------- | --------------------- |
  | 300 / 450 / 600ms    | Penang, Perak, Kuala Lumpur      | Each name rises 0.25rem in briefly lit `--thread-gold-bright`, settling to its own colour | 520ms, silk           |
  | 300 / 450 / 600ms    | Each name's strand               | Draws down from its name (stroke dash), with it                                           | 440ms, `--ease-weave` |
  | 1000ms               | Knot and the gold full stop      | Fade, scale from 0.4, once all three strands have arrived                                 | `--dur-base`, silk    |
  | 1030 / 1040 / 1050ms | Core and the three plies         | Draw out of the knot towards the 3D thread; the braid ends at about 1.51s                 | 460ms, silk           |
  | 1900ms               | Glint                            | Unchanged; the sequence still ends at 2.7s                                                | 800ms                 |
  | 2200ms               | Lead line in the call to explore | Draws in from the left (`scale` x)                                                        | 500ms, silk           |
  - _Destination stagger:_ each name's order sets its delay (`--place` on `.hero__place`, `calc(300ms + n × 150ms)`). The names stay plain text with the same screen-reader separators.
  - _Braid continuity:_ the braid must reach the joining point by the time the 3D thread draws on (`opening.ts`: 1.35s, unchanged). With a 560ms braid starting at 1040ms it fell 40–60px short at 1440 for under 100ms, so it draws in 460ms from 1030ms. Any future retiming must keep this relationship or retime the 3D opening with it.
  - _Unchanged:_ the wordmark, tagline and volume timings, the 2.7s length, the 3D draw-on and glint (to about 4.3s on desktop), the once-per-visit rule (`openingSequence.ts`: only on arrival at the opening with motion allowed; never replayed, including after "Return to the Beginning"), the call to explore usable from the first frame, and every reduced-motion, deep-link and no-animation fallback (§10.2.1).

- **Call-to-action lead line:** a short gold line (1.25rem, `--line-hairline`, `--thread-gold`) before the label inside "Explore the Stories", so the thread leads to the way in. Decorative (`::before`, no content), static at rest; it adds about 32px to the button's width and does not change its accessible name or the hover underline.
- **Typographic hero (decision):** the opening keeps no photographs. Photographic previews on the destination names (Phase 8B.0 Directions B and C) were rejected: they covered the knot and braid, and at 390px the call to explore, were too small to show a place, required a dense credit, and spent the epilogue's photographs before the journey. _(Superseded by Phase 8D.1, §10.11: the opening now shows three documentary photographs as a horizon above the names, not as previews on them.)_
- _Historical (superseded by the Eternal Thread braid and shared timeline, Phase 8D.1C, §10.13):_ **Closing convergence (E1):** the reader's scroll reveals the existing Woven Memory drawings and the CSS closing knot; shapes, positions and page length are unchanged (§10.4).
  - _Arrival:_ on the wide triptych (from 72rem) the cord unrolls right to left across the memories as they rise (`clip-path`, on the `--memories` timeline that also yields the 3D thread). In the stacked and row layouts the arrival stays drawn: it leads into the static rule beside the memories, and a partly drawn arrival would float above that rule.
  - _Close:_ at every width the strands draw down (`clip-path`, on the `--closing` view timeline of `.epilogue__close`); the knot appears and its gold centre fills (it is tied) as they arrive, near the middle of the screen (a little lower on phones); then the closing line descends to the tagline. The tagline never animates.
  - _Attachment and reversal:_ the knot is placed by the layout and only scales about its own centre, so it never moves; the strand ends meet its centre exactly (0px at 1440, 1024, 390 and 320). The state is a function of the scroll position alone: scrolling back retracts it to identical states.
  - _Static fallback (required):_ without scroll-driven animations (capability detection, `@supports (animation-timeline: view())`), under reduced motion (the system preference unless the reader chose full motion, or the site's toggle) and in print, the closing is complete and static, exactly as in §10.4. Clips rather than dash offsets, because the strokes are non-scaling in a stretched SVG.
- **Closing line to the way back:** a thin gold line (`--line-thread`, fading in from the tagline) runs down into "Return to the Beginning". Static and decorative; no new text or section.
- **Instant return:** "Return to the Beginning" calls `navigateInstantly()` before the existing `focusTarget('hero')`: `scroll-behavior: auto` on `<html>` for that one navigation, restored on `hashchange` (or after 250ms). The link stays a plain `#hero` fragment link, so the hash, the history entry (Back returns to the epilogue) and focus (the opening) are unchanged. It lands on the settled opening with no flight back through the chapters and no chapter palette on the way, and the opening does not replay. Other in-page links keep the page's smooth scrolling.

### 10.11 Cinematic photographic opening: "The Land Awakens" (approved, Phase 8D.1; historical)

_Historical: superseded by Phase 8D.1B (§10.12). The photographic horizon below, its separate feathered views, "Explore the Stories" and the 2.7 s sequence were replaced by the Woven Gateway and its signature motion. Kept as the record of the approved 8D.1 design._

**The opening shows the land itself: three authentic documentary photographs, one per place, standing as separate views over their names.** final-v4 is the approved implementation (`src/components/story/OpeningLand.tsx`, `openingLand.ts`, `Hero.tsx`, `layout.css`). It refines §10.2 and §10.10 and supersedes the "typographic hero" decision in §10.10.

- **Photographs:** Penang's Armenian Street shophouses (Plate 01·1), Lenggong from the air (Plate 02·1) and Kampung Baru under Kuala Lumpur's skyline (Plate 03·2), reusing the chapter plates' existing responsive files. They remain **separate feathered views, never an invented composite landscape**, divided by dark seams over the sky glows and the gold horizon line.
- **Superseded:** the original vector horizon (SVG landforms) was explored and set aside for the photographic direction.
- **Preserved:** the LANDWOVEN wordmark, tagline, volume identity and gold-thread storytelling; the strand geometry; the opening-to-Penang handover; reduced motion and no WebGL (§10.7).
- **Sequence:** a one-time photographic reveal and gold-thread sequence of about **2.7 s** (the once-per-visit rule of §10.10). No continuous decorative animation runs after it settles.
- **Destination links:** Penang, Perak and Kuala Lumpur are links into their chapters, with keyboard navigation, a visible focus state and hover interaction. Focusing or hovering a name shows it in full at once, so a focused control is never invisible.
- **Call to explore:** "Explore the Stories" is visible and usable from the first frame (it only settles 6 px into place, with no fade).
- **Final composition (final-v4):**
  - larger photographs: the views span about 98% of the strand artwork, sized `min(100%, 44rem, 72svh)`;
  - reduced edge masking (8% sides, 14% top) and a lighter veil;
  - a tighter vertical rhythm;
  - a quieter credit line whose colour comes from the current palette (foreground mixed 80% into background), which passes AA within the tested scope;
  - a compact photographic horizon on portrait phones under 48rem tall; the horizon is hidden below 36rem tall.
- **Attribution:** each photograph's photographer, licence and plate number in a credit line under the call to explore, and in full in the colophon (§10.9). The licence records are unchanged.
- **Cost:** JS +697 B and CSS +924 B gzip; initial photograph transfer 116,301 B (desktop) and 152,333 B (portrait); no new image assets or dependencies.
- **Accepted limitations:** the rectangular shading during the desktop handover; the hidden horizon on the shortest screens and the landscape CTA below the first viewport (Phase 8C.5); details in `PROJECT_STATUS.md`, Phase 8 log.

### 10.12 The Woven Gateway: "The Thread Comes Alive" (approved, Phase 8D.1B)

**Three places emerge; three strands become one; one journey begins.** The final approved opening (`84e91f5`; `src/components/story/Hero.tsx`, `OpeningLand.tsx`, `openingLand.ts`, `FirstThread.tsx`, `firstThread.ts`, `openingSequence.ts`, `src/scenes/threadOpening.ts`, `src/content/opening.ts`, `layout.css`). It supersedes §10.11 and the typographic-hero decision of §10.10; the wordmark, tagline, volume identity, palette (§10.1) and epilogue are unchanged.

- **Progression:** the original typographic opening (§10.2, §10.10) → the photographic horizon (§10.11) → the Woven Gateway (three portals over their strands) → the Living Atlas (balanced composition, shared clock, repaired SVG-to-3D continuity) → the final Signature Motion. The intermediate stages are recorded in `PROJECT_STATUS.md` (Phase 8 log) and the 8D.1B evidence.
- **Portals:** three cinematic photographic windows, Penang (Plate 01·1), Perak (Plate 02·1, a little taller, in the middle) and Kuala Lumpur (Plate 03·2), each centred over its strand on one gold horizon, with clear gaps between them, a light veil, a lower-third shade under its number, place and title, and a faint pool of its chapter's colour behind it (`--pg-terracotta`, `--pk-jade`, `--kl-glass`). Never an invented composite landscape.
- **Direct destination navigation:** each whole portal is one link to its chapter, named by its visible words ("02 Perak The Echoes of Time"), with plain hash, focus and history behaviour; usable from the first frame.
- **Entrance (once per visit, about 2.5 s, with a short highlight to ~3.8 s on the 3D thread):**
  - coordinated photographic shutter reveals: each window rises from the horizon (900 ms, 120 ms apart), its edge leaning in towards the knot (Penang's led by its right, Kuala Lumpur's by its left, Perak's a crest from its middle); each scene settles from 1.04× and develops out of the ink while its colour gathers behind it;
  - directional title reveals: number, place and title written in left to right;
  - synchronized convergence: each strand is traced along its curve from its node once its window is more than half open, and all three reach the knot together (1200 ms), where one restrained light blooms with the wordmark's gold full stop;
  - progressive three-ply braid tracing: the leading ply sets out at 1230 ms and reaches the join as the 3D thread draws on; the other two follow 70 and 140 ms behind, so their tips cross;
  - one shared timing clock: the hero marks the sequence start, and the 3D thread's draw (1550–2650 ms) and glint (2230–3830 ms) run on it, so the SVG braid hands over continuously into the 3D thread on wide screens;
  - a single travelling highlight runs the braid and is carried on by the 3D thread, then fades.
- **Interaction:** focusing or hovering a portal lifts its veil, brings its scene a little nearer inside the window, brightens its title and numeral, draws its gold sill in from both corners to its strand, lights that strand while the other two recede, and lets the knot answer with gold and a soft light (the knot's response to hover only on hover-capable devices, so a tap navigates at once). Keyboard focus equals pointer hover. No card scaling, layout shift or pointer tracking.
- **BEGIN THE JOURNEY:** a filled ivory button (`--chapter-fg` on `--chapter-bg`) with a gold lead line and knot; hover and focus warm it towards gold and brighten the braid and knot; pressing deepens it and sets its knot forward. Navigation is never delayed.
- **Credits:** one centred line beneath the button (plate, photographer and licence for each photograph), on the first screen on desktop and laptop; in full on the chapter plates and in the colophon (§10.9).
- **Departure into Penang:** scroll-driven and reversible: the masthead recedes, the windows settle back and fade, the strands fade to a trace and the call and credit fade, while the knot and braid stay at full strength and the 3D thread carries on; the chapter column wash fades in with the palette; the introduction's veil is a soft ellipse. Native scrolling; nothing pinned or delayed; camera, landmarks, `PASSAGE_SHARE` and scroll mapping unchanged.
- **Fallbacks:** reduced motion shows the complete opening at once and the departure does not animate; browsers without scroll-driven animation simply scroll; without WebGL the SVG thread stands alone; without CSS animation everything is shown.
- **Restraint:** transitions and one-time animations only. No continuous decorative animation runs after the opening settles, and the Stage returns to demand-based rendering.
- **Cost:** signature motion JS +74 B and CSS +685 B gzip (incremental); first-screen photograph transfer 243,009 B (desktop DPR-2) and 152,333 B (portrait); no new dependencies or image assets.
- **Accepted limitations:** recorded in `PROJECT_STATUS.md` (Phase 8 log, 8D.1B), including the partly visible introduction veil during the Penang transition, the CTA lead line touching its first letter on hover, and the 4.62:1 minimum label contrast's limited headroom.

### 10.13 The Eternal Thread: "Three Places. One Woven Story." (approved, Phase 8D.1C)

**Three memories become one woven signature.** The final approved epilogue (`408f41b`; `src/components/story/Epilogue.tsx`, `WovenMemory.tsx`, `wovenMemory.ts`, `photoSizes.ts`; the epilogue blocks of `src/styles/layout.css`). It consolidates Final Weave (8D.1C), Eternal Thread (8D.1C.2) and Signature Finale Polish (8D.1C.3). It supersedes, as history: the 8B.1 closing convergence (§10.10), the closing knot and column sweeps of §10.4, the 40–72rem editorial rows and the triptych of §10.5, and the 4:3 memory frames of §7.6.

- **Progression:** the original "Woven Memory" epilogue (§10.3–§10.5, with the 8B.1 convergence, §10.10) → Final Weave (scroll-driven acts; a 1 : 1.2 : 1 triptych of 4:3 frames; three curves to a glowing knot) → Eternal Thread (band, braid, closing title) → Signature Finale Polish (the approved state described here).
- **Editorial composition, four acts on the reader's scroll:**
  - _I. The last chapter becomes a memory:_ the heading "Three places. / One woven story." rises line by line out of its own line masks, the italic line warmed once by a passing light; the knot rule ties; the reflection settles. The 3D thread yields on the same stretch of scroll while the SVG thread is drawn down the centre axis and divides to each memory's knot. This is a coordinated **visual** handover, not a physical join.
  - _II. The living memories:_ the photographic band (below).
  - _III. The eternal thread:_ the braid and diamond (below).
  - _IV. The closing title:_ the brand signature and the way back (below).
- **Photographic hierarchy:** one band from 72rem (the page less 3rem each side, at most 100rem), wider than the text above it. Each photograph is shown **whole in its own proportion**, never reframed: Penang (E·1) and Kuala Lumpur (E·3) at 4:3 and equal; **Perak (E·2, the Lenggong aerial) at 16:9 and 1.3× their height**, the anchor, standing above and below both. The band descends north to south (Penang a little lower than Perak's top, Kuala Lumpur lower still). Perak's edge is a little brighter. Each opens in one shared motion language (the same curve, range and settle) in its own direction: Penang across, drifting along the street; Perak outwards from its horizon, from a quieter, further view (the passage of time); Kuala Lumpur upwards, in layers. At rest there is no mask, zoom, crop or filter. Captions and full credits stay visible under every photograph. `memorySizes()` asks for each photograph as wide as its column share (`COLUMN_WIDTHS`, `MEMORY_ROW`), so at 1440 DPR 2 Perak reuses the opening's 1200w AVIF.
- **Thread geometry** (`wovenMemory.ts`, `braid()`; pure and deterministic): strand _i_ lies at `centre + reach(y) · sin θᵢ` with depth `sin 2θᵢ`, phases a third of a turn apart: a true three-strand plait. Turning eases in at the start of the weave and out where it tapers into the diamond, and above the weave each strand blends from its memory's column, so there are no crossings before the weave. Crossings are found by bisection; strands are cut halfway between crossings, under pieces drawn first and over pieces after, each over a narrow casing of the background, so every crossing alternates over and under.
- **Metallic appearance:** strands in three tones of the gold (Penang `--thread-gold`, Perak `--thread-gold-bright`, Kuala Lumpur a paler gold mixed with `--bone`), each with a fixed, restrained vertical gradient: a little deeper where it leaves its memory, its own gold through the weave, a soft sheen (mixed with `--paper`) at mid-weave and at the diamond. Strands 2.2px; crossing casings 3.8px (about a hairline either side), so the over-and-under reads as depth rather than a break. Static: only the scroll draws and lights it.
- **Shared scroll timeline:** every thread is drawn by one rule, the pen (`--pen: 40vh`: a point is drawn as it crosses 60% of the screen), so the drawing front holds still while the page moves. The braid declares `--braid` (only the braid that is shown: the row from 72rem, the column below), shared through `timeline-scope` on `.epilogue`, and the whole finale follows it. In highlight-lengths (`--glint-run`, 12vh) after the braid is complete (`--woven`): highlight 0–1; line leaves the diamond 0.7–1.15; heart tied 0.8–1.1; light 0.85–1.6; words 0.95–2.11 (0.14 apart); tagline warmth 1.6–2.6; signature 1.5–2.2; return line 1.9–2.4; button 2.0–2.4.
- **Braid and diamond convergence:** each memory releases its strand from the knot at its foot; the three travel to the centre axis without crossing, are plaited as one drawing front, and taper into LANDWOVEN's diamond. One highlight (the registered `@property --glint-at`, inside each piece's own layer, so it passes over and under correctly) then runs through the finished braid; the diamond's gold heart is tied and its light rises once and settles to 0.35.
- **Final brand signature:** _Every Land Has a Story._ (one `<p>`; each word comes forward whole, a fade and a short rise with no mask, so no part of a letter is seen alone), warmed once by the light; beneath it **LANDWOVEN.** set small with wide tracking between two short lengths of thread drawn out from its centre, over **Volume 01 · Threads of the Peninsula** (mono, `--bone`); then the line resumes into **Return to the Beginning**, the ivory plate, lead line and knot of BEGIN THE JOURNEY, which fades in last (opacity only). The drop above the tagline is `clamp(3rem, 10svh, 6rem)` and the pause before the colophon `clamp(3.5rem, 11svh, 7rem)`.
- **Desktop and mobile behaviour:** from 72rem the band, the row arrival and the row braid (viewBox 1200 wide). Below 72rem a **vertical memory journey** down the centre axis: each photograph as wide as the page allows (at most 40rem, never taller than the screen), the thread running from the knot under one memory to the knot above the next and carrying a strand per memory passed (one after Penang, two, crossing once, after Perak), then a narrow braid of its own (96 × 264) resolving into the diamond. The settled brand composition fits between the header and the bottom chapter bar on representative portrait phones; small and landscape screens scroll naturally, and at 200% text the wordmark is capped by viewport width and its side threads give way.
- **Interaction and accessibility fallbacks:** every drawing is `aria-hidden`, not focusable and without text; the tagline is one paragraph, the signature plain text. Hover or focus on a memory's links brightens its strand through the braid; hover or focus on Return to the Beginning warms the plate, draws its lead line, sets its knot forward, brightens the line above and answers in the diamond (its heart brightens, a second light rises). Navigation stays immediate (`navigateInstantly()`, `focusTarget('hero')`), and the button is never hidden while it has keyboard focus. The choreography is reversible and deterministic, robust to fast scrolling and deep links, with no timers, `requestAnimationFrame`, pointer tracking or loops, and static at rest. Reduced motion, browsers without scroll-driven animations and print show the complete static composition; without WebGL the epilogue is unchanged and complete.
- **Cost:** cumulative against `43c2d54`, JS +1,150 B and CSS +2,232 B gzip; no new dependencies, images or fonts. Epilogue image transfer: 539,402 B at 1440 DPR 2 (unchanged), 562,406 B at 390 DPR 3 (−39,611 B), 404,495 B at 1024 DPR 1 (+51,486 B).
- **Accepted limitations:** recorded in `PROJECT_STATUS.md` (Phase 8 log, 8D.1C): Chromium-only and sampled-frame review, the visual handover, brief partial opacity during whole-word reveals, the band's remaining gallery cadence, and the Phase 9 check that Return to the Beginning cannot be accidentally pointer-activated while transparent.
- **Creative closure:** the opening (§10.12) and this closing are creatively complete and are not to be redesigned unless a specific defect requires correction.

### 10.14 The Living Archive and the cinematic footer: the Collector's Edition (approved, Phase 8D.1D.2)

**The volume's record, and its back cover.** The final approved archive and footer (`24fc3e2`; `src/components/story/Colophon.tsx`, `src/content/colophon.ts`, `src/components/story/photoSizes.ts`, `src/components/layout/Footer.tsx`; the archive and footer blocks of `src/styles/layout.css`). It consolidates the Living Archive (8D.1D), the Collector's Edition refinement (8D.1D.2) and the final acceptance correction F2. It supersedes, as history, the Phase 6 colophon and neutral footer (§10.9). Deliberately **restrained**: quieter than the opening (§10.12) and the Eternal Thread finale (§10.13), on the same ink ground, with no WebGL, no loops, no pinning and no new images.

- **Progression:** the Phase 6 "Sources and Image Credits" colophon and one-link footer (§10.9) → the Living Archive (publication introduction, index, catalogue-size photographs, back-cover footer) → the Collector's Edition (compact sources, geographic pairs on a subgrid, converging strands, tighter imprint and footer) → F2 (the footer's last range ends within `entry`, so it settles at maximum scroll).
- **Publication-style typography and hierarchy:**
  - The head reads, in order: the mono kicker "Colophon · Volume 01"; the display title _The Living Archive._ (Fraunces italic, `clamp(--step-5, 7.5vw, --step-6)`, two lines, balanced); the explicit h3 **Sources and Image Credits**, which still names the region; the motto _Behind every thread, a story._; and the short note. Beneath them, a gold thread tied by a diamond: the knot resolves first, then the line draws outward from it.
  - Below the head, the records are left-aligned for reading. Act labels are mono caps; primary text is paper, supporting text bone at `--step--1`. No cards, panels, glows or textures: space and hairlines separate the parts.
  - Heading levels: h3 Sources and Image Credits; h4 Cultural Sources, Documentary Photography, Art & Creation, Project Information; h5 for chapter groups, "Original digital artwork" and "Design and development".
- **Archive index and section numbering:**
  - A native `<nav aria-label="The archive">` with three in-page links to `#colophon-sources`, `#colophon-photography` and `#colophon-creation`; each target is a named region with `tabIndex=-1`, focused on arrival; the hash and history are native.
  - Each entry: a large italic serif number (`--step-3`), the part's name and a short detail ("15 references", …), read as "01 Cultural Sources, 15 references". Stacked below an index width of 44rem; three across from 44rem.
  - The acts are numbered in the same voice: "01 / The knowledge behind the journey.", "02 / Eight photographs. Three places.", "03 / The making of LANDWOVEN."
  - Hover or focus: the number brightens and steps forward slightly and a gold underline draws; press brightens the underline and tints the entry gold. Navigation is never delayed.
- **Cultural-reference composition:**
  - A compact research catalogue of **all 15 references**, grouped by destination. Each group's identity (number and place on one line, the chapter title, a source count) is pinned to the top of its column from 44rem, beside two balanced columns of references on fine rules; below 44rem it sits above them.
  - The destination's chapter colour appears only as a short rule under its identity, which extends as the group reveals.
  - Each reference keeps its title link, author or body, journal (`<cite>`), date and new-tab indicator, and its complete citation (`citation()`, unit-tested).
- **Geographic photograph pairing (the editorial catalogue):**
  - All **eight** documentary photographs are shown **whole in their own proportions**, at catalogue size, each in a fine gold frame.
  - From 64rem the gallery runs on ten columns 3rem apart: the **Penang shophouses** as a full-width feature (photograph in three fifths, at most 37.5rem, record beside it at its foot); then three **rows of two by place** on one subgrid, so the photographs stand on one line and their records begin on the next: **Penang** (the five-foot way, portrait, at most 20rem, beside Lim Jetty), **Perak** (the Lenggong aerial beside Gua Kajang), and **Kuala Lumpur** (Kampung Baru 2010 beside Kampung Baru under the 2023 skyline: the historical and contemporary pairing, "Between Two Worlds", then and now); and finally the epilogue's **Penang street** as a reversed closing feature (at most 32rem).
  - Every photograph is also capped at the screen's height (`(100svh − 7rem) × ratio`). Below 64rem the photographs stack at page width, each with its record beneath.
  - The archive's `sizes` (`ARCHIVE_SIZES`, `photoSizes.ts`) keep desktop requests at the 1200w files; photographs that are epilogue memories use `memorySizes()`, so the journey reuses the file already fetched.
- **Image attribution and usage navigation:**
  - Every record keeps its plate numbers, title linked to its source, photographer, source, licence linked to its deed, adaptation note and, where it applies, the ShareAlike notice. Nothing is hidden behind hover; external links open a new tab and say so.
  - "Shown in" is **derived** (`photoUsage()` from the opening gateway, the chapter content and the epilogue memories), not hand-written, and now records the opening's three portals. Each place is an in-page link back to `#hero`, its chapter or `#epilogue`: same tab, instant, focusing its target.
  - Each record remains the focus target (`credit-<photo id>`) for its plate numbers' "image credit" links.
- **Gold and chapter-coloured accents:**
  - Gold is limited to the threads, diamonds, photograph frames, index numbers, link underlines and the footer's highlight.
  - Chapter colour (`[data-accent]` on Penang, Perak and Kuala Lumpur) appears only as short rules: under each source group's identity, before each photograph's plate number, and on each footer chapter. It never fills text or ground.
- **Art & Creation convergence:**
  - Three strands (Cultural research, Documentary photography, Original artwork), each with a length of thread above its name and text that restates only facts already in the colophon.
  - From 44rem a small inline SVG of three fine gold lines converges from the three columns into one diamond, revealed with a downward clip (a `pathLength` dash was rejected: Chromium cut the lines short under `non-scaling-stroke`). Below 44rem the stacked strands are tied on one horizontal knot line.
  - "Original digital artwork" and "Design and development" follow as h5 notes, with the documentary-versus-stylised distinction and all library, typeface and licence credits kept.
- **Project identity:** Project Information is a title-page imprint, "LANDWOVEN. · Volume 01" / _Threads of the Peninsula_ / PENANG · PERAK · KUALA LUMPUR, followed by the independent-project statement and the non-affiliation disclaimer, unchanged. No owner details are invented.
- **Footer composition (the back cover):**
  - One centred column: a short gold thread descending into a diamond; **LANDWOVEN.** (the logotype, `min(clamp(--step-3, 4.5vw, --step-5), 10vw)`: the only text exempt from text resizing, so it never exceeds a phone's width); _Every Land Has a Story._; "Volume 01 — Threads of the Peninsula".
  - `<nav aria-label="Volume 01">` with **five links**: the three chapters ("01 Penang: The Streets of Memory", …; three across from a footer width of 40rem, stacked below, each at least a 44px target, each with its chapter-colour rule), **Sources and image credits** (`#colophon`) and **◇ Back to the opening** (`#hero`, instant, focusing the opening; named apart from the epilogue's unique "Return to the Beginning").
  - Last, the independent-project line. Hover or focus on a chapter lengthens its colour rule, draws a gold hairline across its top and brightens its number; press tints it in its chapter colour.
  - Heights: 543px at 1440 × 900, 609px at 390 × 844.
- **Motion choreography and static fallbacks:**
  - One CSS scroll-driven sequence on `view()` timelines inside `@supports (animation-timeline: view())` and `@media screen`; every part follows its own view, reverses with the scroll and is still at rest. Only opacity, translate, scale, clip and background position animate: never layout, and no letter is clipped (text fades and rises whole).
  - Archive: kicker, then the title's two lines in turn, heading, motto and note, then the knot, then the line, then the index entries in a stagger; each act's number and heading together with a line extending; the source groups' rules draw as their references settle; each photograph's frame establishes itself, the photograph opens into it (across for landscapes, down for the portrait), the record rises whole, and the chapter rule before its plate number draws last; the strands draw, then the knot ties them.
  - Footer: the thread descends; the diamond ties and one metallic highlight passes through it once and settles as plain gold (never loops); LANDWOVEN. settles; tagline, then volume; the three chapters together; then the secondary links and the closing note. Their range is `entry 30% entry 100%` (F2): the onset is unchanged, and the end lies within `entry`, so both settle fully at the document's maximum scroll (the earlier `cover 24%` end was unreachable for the page's last element).
  - Static fallbacks: under reduced motion (OS setting or the toggle), without scroll-driven animation support, and in print, the complete composition is shown at once.
- **Keyboard, touch and responsive behaviour:**
  - Links pass no pointer events until half revealed (`pointer-events: none` in the `from` keyframe), so a transparent link cannot be activated; any revealing group that contains focus has its animation removed, so a focused link is shown whole at once, with the standard focus ring (§8).
  - Touch targets are at least 44px; on phones the footer has less padding and a tighter signature, with the chapters stacked.
  - The archive is a size container, so its layouts follow its own width in rem, and therefore the reader's text size; long titles and URLs wrap. No horizontal overflow at 320–1440px, at standard and 200% text.
  - **Accepted limitation (mandatory in Phase 8C.5; to be resolved before publication):** at 844 × 390 with 200% text, the sticky header (129px) and the fixed chapter navigation (129px) leave a 132px band, and the stacked footer chapter links are 136px tall, so three cannot be fully unobscured (text legible, centres tappable, no overflow). This is a site-wide navigation and reading-space problem for Phase 8C.5 (`PROJECT_PLAN.md` §6.1, item 12), not to be fixed by reducing footer padding. _Resolved in Phase 8C.5B (§12.7) in the tested configurations: a 341px band, all three links fully visible, focusable and operable, without footer padding changes._
- **Cost:** against `21bc689`, JS +1,451 B and CSS +3,035 B gzip (149,099 B / 22,183 B); archive 5,475px at 1440 and 7,941px at 390 (slightly above the 4,800–5,300 and 7,000–7,600 targets); image transfer +28,818 B at 1440 and +72,604 B at 390 (DPR 2); no new dependencies or image assets.
- **Accepted limitations:** recorded in `PROJECT_STATUS.md` (Phase 8 log, 8D.1D.2): Chromium-only, no physical devices, sampled-frame review, the unsupported-animation fallback reviewed in code only, the archive height, and the short-landscape enlarged-text navigation issue above.
- **Creative closure:** the archive and footer, like the opening (§10.12) and the finale (§10.13), are creatively complete and are not to be redesigned unless a specific defect requires correction.

## 11. Premium composition (approved, Phase 6I.5)

The story layer's composition over the Stage. CSS only (`src/styles/layout.css`); the scenes, shaders, camera path, Kuala Lumpur knot framing, 3D handover timing and the Living Thread join are unchanged.

- **One chapter navigation:** from 64rem the Header's chapter list; below 64rem the bottom chapter bar. Both switch at the same rem breakpoint, so the choice follows the reader's text size (200% text at 1440px gets the bar). _Since Phase 8C.5B (§12): below 64rem wide and 34rem tall the compact chapter control replaces the bar, so 200% text at 1440 × 900 now gets compact navigation; the bar remains where the screen is 34rem tall or more._ The desktop vertical rail is `display: none` from 64rem, out of the Tab order and the accessibility tree; its wash and the colophon recede animation were removed. The braid labels in the opening are decorative, not links.
- **Scene reserve:** `--scene-reserve` (12rem, formerly `--rail-reserve`) keeps the hero and chapters clear of the scene at the right. The epilogue and footer are shifted back by half of it, so they are centred in the window.
- **Feathered text backgrounds (desktop):**
  - _Chapter openings_ (numeral, title, lede, provisional note) have no box. They sit on one soft column wash in the chapter colour (`.stage::after`, a horizontal gradient at 84% → 74% → 30% → 0 across the text column; _since Phase 8C.1 the strong part reaches 44rem and fades by 57rem, §9.10_), which follows the centred column on wide screens. It is not used on the opening palette. _Since Phase 8C.3E it steps aside while Kuala Lumpur is current, where the opening carries its own wash (§9.16)._
  - _Beats, discoveries and plate texts_ sit on a **veil**: a pseudo-element at `z-index: -1` at the earlier 85%/88% strength, feathered 4rem past each edge with an intersected mask, so it has no rectangular edge and never dims a neighbour or a photograph.
  - The hero, epilogue and colophon scrims (§10.6) are unchanged. Below 64rem the composition is unchanged (§9.1), apart from the numerals and the epilogue close. _Since Phase 8C.1:_ below 64rem the chapter-opening and beat scrims are full-width feathered bands (§9.10). _Since Phase 8C.5C:_ cinematic veils with eased feathers, scene windows and a short-landscape column (§13).
  - Settled contrast in headless Chromium: at least 6.86:1 everywhere (the same minimum as before, at the Penang beats; AA needs 4.5:1).
- **Chapter-opening copy:** the lede is capped at 34rem on desktop, so the scene owns the right.
- **Outlined chapter numerals:** the ghost numerals are stroked (`-webkit-text-stroke: max(1px, 0.012em)` in `--chapter-fg`, opacity 0.72), the same in every chapter and at every width. Only the stroke changes, so metrics do not move while fonts load; without stroke support the numeral stays solid. They remain `aria-hidden`.
- **Epilogue composition:** no full-width hairline at its top (it read as a page break); 1.5× section space above the eyebrow after Kuala Lumpur.
- **Closing thread:** the closing knot (1rem → 1.375rem) stays on its strands. A fine gold line leaves its lower point and fades as it descends (`--close-drop`, `clamp(4rem, 16svh, 9rem)`) to the tagline, set at `clamp(--step-4, 6vw, --step-6)` with "Return to the Beginning" below and generous space before the colophon. Ordinary flow: no pinning, timing or audio; the same under reduced motion and without WebGL.
- **Known limitations:** the Kuala Lumpur kampung is still partly behind the text column at 1024–1280px (§9.4); the 768px portrait openings keep their 6F directional feathers, with a faint lighter band behind the Penang title; the stroke weight and the veil masks are verified only in Chromium (check on real Safari and Firefox).

## 12. Adaptive cinematic navigation (approved, Phase 8C.5B)

Concept: compact navigation exists to **protect reading space without reducing the reader's chosen text size**. The chrome adapts to the screen and to the reader's text size; the text is never shrunk to make room.

Sources:

- code: `src/lib/navigationMode.ts`, `src/app/useChromeMetrics.ts`, `src/components/layout/ChapterIndex.tsx`, `src/styles/layout.css`;
- evidence: `LANDWOVEN-Review/Premium-Mobile-Composition/implementation-8c5b/NAVIGATION_DECISIONS.md`.

This supersedes, where they differ:

- the Phase 6I.5 "one chapter navigation" rule (§8, §11);
- the fixed `4rem` chrome assumption.

### 12.1 Modes

| Mode                      | When                                   | Header                                                                 | Chapter navigation                                                              | Motion toggle |
| ------------------------- | -------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------- |
| **Desktop**               | from 64rem wide                        | sticky; wordmark, chapter list, Motion toggle                          | the header's chapter list; no bottom bar                                        | in the header |
| **Portrait and ordinary** | below 64rem wide, 34rem tall or more   | sticky; wordmark, Motion toggle                                        | the three-chapter bottom bar (`nav "Chapters"`)                                 | in the header |
| **Compact**               | `(width < 64rem) and (height < 34rem)` | in the page flow at the top; scrolls away; neither sticks nor animates | one slim chapter control at the bottom with a contents panel (`nav "Contents"`) | in the panel  |

**How the breakpoint works**

- The query lives in `layout.css`, which decides what is shown, and in `COMPACT_NAV_QUERY`, which scripts use only to keep focus and the panel consistent.
- Its rem units follow the browser's text-size setting. Compact therefore covers phones on their side and enlarged text: at 200% text, 34rem is 1088 px tall, and 1440 px wide is 45rem.
- The width condition keeps short desktop windows at standard text on desktop navigation.
- Exactly one chapter navigation and one Motion control are shown in every mode.

### 12.2 Reading space, content-sized chrome and measured offsets

- **Reading band:** the screen height left between pinned chrome while reading inside a chapter, with the panel closed.
- **Targets:**
  - at least **300 px** at 844 × 390 with 200% text (measured 334.7 px);
  - at 16 px text, portrait and desktop chrome are unchanged (64 px rows, 65 px with the hairline).
- **Content sizing:** header and bottom-control minimums (`--header-min`, `--rail-min`, 64 px) come from 44 px targets plus padding, not `4rem`. Rows grow only when their content wraps.
- **Measured, not assumed:**
  - `useChromeMetrics` measures the rendered header row and the shown bottom row once before paint, then on `ResizeObserver` changes (no scroll or resize listener).
  - It writes `--header-h` and `--rail-bar-h` on `<html>`.
  - These drive `scroll-padding-top` and `scroll-padding-bottom`, the body's bottom padding, the hero height and the composed chapter openings and plates.
  - `--sticky-header-h` is the space the header holds while reading: the header normally, 0 in compact mode.
- **Hash landing:** a chapter lands just below the sticky header (portrait and desktop), or at the top of the screen in compact mode, with focus on the section.
- **Camera:** poses, station order, `PASSAGE_SHARE` and the scroll mapping are unchanged. Only the measured inputs change with the scroll padding, and station order is verified on measured layouts.

### 12.3 The compact chapter control and contents panel

**The bar**

- One native `<button aria-expanded aria-controls>` on the chapter palette (`--chapter-bg`, `--chapter-fg`), with a hairline top rule.
- Visible text: knot, numeral (display italic), place (mono capitals), `·`, CHAPTERS, and a chevron.
- Its accessible name repeats the visible words in order ("02 Perak, Chapters"; WCAG 2.5.3).

**States**

- **Chapter:** names the current chapter, with a filled knot.
- **Neutral:**
  - **Opening** over the hero;
  - **Volume 01** after the chapters (epilogue, archive, footer).
  - Both use a hollow knot and never name a chapter.

**The panel** reads like the footer's contents page, on ink:

- fine hairline rules;
- gold display numerals, mono place names and bone italic titles;
- rows: Opening; 01 Penang, 02 Perak, 03 Kuala Lumpur; Sources and image credits; Reduce motion.

**Chapter colours and active state**

- Each chapter row carries its colour as a short rule that lengthens on hover or focus:
  - Penang `--pg-terracotta`;
  - Perak jade mixed with bone;
  - Kuala Lumpur `--kl-glass`;
  - gold elsewhere. These are the same accents as the colophon and footer.
- The current chapter has `aria-current="step"`, a filled knot and a 3 px leading bar: shape as well as colour, never colour alone.
- Gold stays decorative.

**Destinations** use the same hash, focus and history mechanism as the header, rail and footer links. Opening behaves as the header wordmark: smooth unless motion is reduced.

### 12.4 Interaction and accessibility

**Landmarks and names**

- Desktop and portrait: `nav "Chapters"`.
- Compact: `nav "Contents"`.
- Only one is shown. Their names differ, so assistive technology never meets two landmarks with the same name.

**Keyboard**

- Enter or Space opens and closes.
- Tab and Shift+Tab follow the natural order from the button into the panel.
- Arrow keys, Home and End move between the five destinations, wrapping.
- **Escape** closes and returns focus to the button.
- Choosing a destination closes the panel and focuses the destination.
- Tab past the end closes.
- The panel is not modal and has no focus trap.

**Dismissal**

- A pointer press outside closes the panel without moving focus.
- A closed panel is `hidden`: nothing inside it is focusable or pointer-active.

**Panel scrolling**

- The panel's maximum height is the screen above the bar. Beyond that it scrolls internally (`overscroll-behavior: contain`).
- Every row, including Sources and image credits and Reduce motion, scrolls into the panel's view when focused.

**Rotation and text size**

- A mode change while open (rotation, resizing, a text-size change) closes the panel.
- Focus on a control that is no longer shown moves to its counterpart:
  - rail link ↔ chapter control;
  - panel item → rail or header list;
  - Motion toggle ↔ Motion toggle or the control.

**Touch targets**

- Every visible navigation target is at least **44 px** tall.
- Panel destination rows are at least **48 px**.
- Targets grow with text, never shrink.

**Focus:** the global focus ring (§8). The scroll padding keeps focused content clear of the pinned chrome. See the known limitation in §12.7.

### 12.5 Motion

- **Opening the panel:**
  - the panel rises 0.5rem as it fades in (`--dur-fast`, `--ease-out-silk`);
  - a gold top rule draws from the centre (`--dur-base`);
  - the chevron turns 45° → 225°.
- Closing is immediate. Nothing animates continuously: no blur, no render loop.
- **Motion preference:** reachable in every mode (the header, or the compact panel). It uses the shared `MotionToggle` and `useMotionPreference`, so a choice persists across modes and visits.
- **Reduced motion** (OS setting or toggle): the panel opens and closes at once, and every other navigation behaviour is unchanged.

### 12.6 Pointer safety for animated controls

- A control that is transparent while it reveals must not take pointer input.
- **Return to the Beginning:** `finale-appear`'s start state carries `pointer-events: none`, the footer's `archive-rise` pattern.
  - Because `pointer-events` is a discrete property, the link becomes operable from half its reveal onward, and is pointer-safe again when scrolled back.
  - Keyboard focus still reveals it at once with its outline.
  - Activation stays immediate.
  - Under reduced motion, and without scroll-driven animations, the link is static and whole.
- The Eternal Thread finale is otherwise unchanged (§10.13).

### 12.7 Footer and opening compatibility

**Footer (§10.14)**

- The footer is unchanged: no footer-only spacing.
- At 844 × 390 with 200% text, the reading band at the footer is **341 px** (previously 132). All three 136 px footer chapter links can be fully seen, focused and operated.
- Its final reveal settles completely.
- Verified in six configurations: 320×568, standard and at 200%; 390×844 at 200%; 844×390, standard and at 200%; 1440×900 at 200%.

**Opening (§10.12)**

- The opening is unchanged and its navigation is shown from the first screen.
- At enlarged text the opening scrolls, and all three portals and Begin the Journey can be reached by pointer and keyboard.
- The landscape call to begin sits above the shown bottom control.

**Known limitations** (`PROJECT_STATUS.md`, 8C.5B):

1. **Focus outline:** at enlarged text, an opening portal reached by Tab can sit about 1 px under the bar's hairline, hiding the bottom edge of its outline. `scroll-padding-bottom` omits the hairline. The portal stays largely visible, but this is not comprehensive focus-visibility compliance. _Resolved in Phase 8C.5C in the tested configurations (§13.6)._
2. **Chapter landing:** a chapter lands 8.2 px short at 1440 × 900 with 200% text. _Resolved in Phase 8C.5C in the tested configurations (§13.6)._
3. **Short landscape screens:** the open panel fills the reading band.
4. **Not yet verified:** physical devices, Safari/WebKit, Firefox and browser-native text preferences.

## 13. Mobile Cinematic Composition — The World Between the Words (approved, Phase 8C.5C)

Concept: below 64rem, the story alternates between **reading and seeing**: narration → a scene window (the world and the gold thread, clear) → a documentary photograph or the next narration.

Sources:

- code: `src/styles/layout.css` (the "Phase 8C.5C" rules), commit `fddbedc`;
- evidence: `LANDWOVEN-Review/Premium-Mobile-Composition/implementation-8c5c/` (`CREATIVE_DECISIONS.md`, `COMPOSITION_MEASUREMENTS.md`).

This supersedes, where they differ (the earlier passages are kept as the historical record):

- the Phase 8C.1 full-width mobile bands with a 1.5rem feather (§9.10, §11);
- the 34svh portrait opening window (§9.1).

### 13.1 Principles

- **The environment is a narrative participant**, not simply a background.
- **Cinematic composition must preserve reading comfort:** full-strength backing under every line and AA contrast.
- **Every environmental pause should reveal something worth looking at**, rather than merely adding empty scrolling space.
- **The reader's preferences are respected:** user-controlled text size (rem-based breakpoints; text is never shrunk) and reduced motion.
- **Desktop and mobile composition may differ** while keeping one identity. Desktop at standard text is unchanged by this section.

### 13.2 Cinematic text veil

**Where:** below 64rem, on the chapter title, the introduction (lede) and each beat.

**Technique:**

- One full-bleed `border-image` per block, as before. Its outset is ink overflow, so it never widens the page and paints beneath all text.
- No blur, mask or additional rendering layer in portrait.

**Colour:** `--band: color-mix(in oklab, var(--chapter-bg) var(--veil-strength, 85%), transparent)`.

| Palette              | `--veil-strength` | Paper contrast over a pure white scene (floor) |
| -------------------- | ----------------- | ---------------------------------------------- |
| Penang               | 80%               | 5.15:1                                         |
| Perak                | 70%               | 5.03:1                                         |
| Kuala Lumpur         | 65%               | 4.92:1                                         |
| Opening and epilogue | 85% (unchanged)   | —                                              |

**Feather:**

- Size: `--feather: clamp(2.5rem, 8svh, 5rem)`, above and below.
- Profile: eased stops 0 → 12% → 45% → 85% → 100% at 0.3, 0.6, 0.85 and 1 × the feather.
- The **full strength lies under every line**; only the outset fades.

**Contrast:**

- Each strength is the lightest that keeps paper text at AA (4.5:1) over the worst case, a white scene.
- Sampled over the live scene (8C.5C), the lowest was 5.92:1. That is sampling, not a compliance guarantee: re-measure rendered contrast against the actual pixels after any lighting or veil change.
- **Do not lighten Penang** below 80%: 70% gives 3.88:1 over the brightest sky.

### 13.3 Environmental windows and arrival

**Scene windows:**

- **Spacing:** below 64rem, `--scene-window: clamp(min(7rem, 24svh), 36svh, 20rem)`, a 36svh target. The minimum is at most a quarter of the screen, so short screens and enlarged text do not grow excessively.
- **Placement:** applied as `margin-block-start` before each beat after the first, and before each cinematic photograph that is not first.
- **Photographs:** a photograph and the beat it introduces stay together (`.cine-plate + .beat` takes no window).
- **Late-chapter portrait exceptions:** _since Phase 8C.5D.1_, no window before Penang Beats 03 and 04 or Kuala Lumpur Plate 03·2 in portrait (§13.8).
- **Perak exception:** while the camera travels, Perak's landscape reveal already is a window, so the photograph after it takes none (`[data-camera-travel] .chapter-passage--reveal + .cine-plate`).
- **No-WebGL fallback:** no windows (`:root:not(:has(.stage[data-state='fallback']))`), because there would be nothing to see.
- **Not added:** no spacer element, pinning, snapping or delayed text; native scrolling is unchanged.

**The camera:**

- Stations are measured from the story elements, so the windows slow the existing moves through the beats.
- No camera pose, station, mapping, `PASSAGE_SHARE`, interpolation, nightfall or clearance change.

**Arrival:** the composed portrait opening's world window is `minmax(clamp(10rem, 40svh, 26rem), 1fr)` (34svh and 22rem before).

**CSS values versus measurements:**

- The values above are spacing, not visibility. The evidence measures **text-free intervals** and reports "clear windows" as intervals of at least 40% of the **available reading band** (between the pinned header and the bottom control), not of the full viewport.
- At 390 × 844 these numbered Penang 2 → 5, Perak 1 → 3, Kuala Lumpur 2 → 5.
- A window's size does not establish what it shows: its content is a creative judgement.

### 13.4 Short-landscape composition

**When:** `(48rem <= width < 64rem) and (height < 34rem)`, a phone on its side at ordinary text sizes.

**Layout:**

- The opening's lede and provisional note, and the beats, form a left reading column: `max-inline-size: min(var(--measure), 30rem)`.
- The title keeps its width (`inline-size: fit-content`), because a narrower column wrapped it beyond the end of the screen.
- The camera already frames each subject to the right on wide screens (`FRAMING.landscape`), so the scene shows beside the words.

**Directional veil:**

- One `::before` per block replaces the border image: `border-image-source: none`, the longhand, because the build's minifier drops the `border-image: none` shorthand.
- It starts at `inset-inline-start: -100vw`; the off-screen part adds no scrollable overflow.
- Full strength under the text, then a fade over `--side-reach` to the right: 12rem, or 8rem for the title.
- It is masked above and below by the same feather.

**Enlarged text:** below 48rem (for example 844 px at 200% text, which is 26rem), the single column and the full-width veil (§13.2) return.

**Accepted trade-off:**

- The column wraps text to more lines, and the windows add height: per chapter, +506 to +621 px at 844 × 390.
- Perak's mean beat text coverage there rose from 58% to 63%.
- The spacing and column are retained pending whole-journey assessment (8C.5D).

### 13.5 Documentary content stays distinct

The veil applies only to narration (title, lede, beats). The following keep their own treatments and must remain visually distinct from it and from each other:

- the **interpretive 3D environments**;
- **documentary photographs** (§7, plates and crops unchanged);
- **photograph captions and attribution** (their existing backgrounds are retained, so credits never sit directly on the scene);
- **interactive exhibits** (the discovery panels);
- **scene labels** (backgrounds retained).

Do not convert captions or scene labels into cinematic veils without a new approval.

### 13.6 Accessibility and navigation coordination

**Focus-ring scroll clearance:** interactive elements, `:where(a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex='-1']))`, take `scroll-margin-block: calc(var(--focus-offset) + var(--focus-width))`.

- A control brought into view shows its whole 5 px ring.
- Sections that receive programmatic focus (`tabindex="-1"`) are excluded, so chapter landings are unchanged.

**Bar hairline:** below 64rem, `scroll-padding-bottom: calc(var(--rail-bar-h) + var(--line-hairline) + var(--safe-bottom))`, matching `scroll-padding-top`, which already adds the header's hairline.

**Stable compact navigation height:** the compact control's display numeral takes `margin-block: -0.5em`. The bar is therefore the same height in the Opening, chapter and Volume 01 states, and `--rail-bar-h` (with the opening's height above a chapter) no longer changes as the reader arrives.

**Reading band:** the windows and veils work inside the reading band that adaptive navigation (§12) protects. They add no chrome and do not change §12's modes or measured offsets.

**Tested at enlarged text** (Chromium, simulated through the default font size):

- **844 × 390 at 200%:** obscured focus rings 7 → 0, including the three opening portal links.
- **1440 × 900 at 200%:** chapter landing −8.6 px → 0 (8C.5B recorded −8.2 px).
- **390 × 844 and 1440 × 900 at 200%:** no obscured rings.

These results cover the tested configurations; this is not proof of universal focus-visibility compliance.

### 13.7 Motion and performance boundaries

- **Motion:** no new motion effects. The veils and windows are static layout, so reduced-motion behaviour is unchanged apart from the same composition.
- **Camera:** no camera configuration changes. Camera changes require physical-device evidence and a separately authorised camera review.
- **Scrolling:** native, with no snapping and no additional pinning.
- **No-WebGL fallback:** the existing fallback, without environmental windows.
- **Cost:**
  - CSS only (+570 B gzip); no post-processing, extra canvases, filters or JavaScript.
  - Demand rendering is preserved: no draws while stationary.
  - A longer journey means more total draws over a full scroll.
- **Not established:** physical-device or GPU performance, and short-landscape performance after the change, are unmeasured.

### 13.8 Late-chapter portrait spacing (approved, Phase 8C.5D.1)

Sources: `src/styles/layout.css` (the "Phase 8C.5D.1" rule), commit `a697283`; evidence in `LANDWOVEN-Review/Premium-Mobile-Composition/audit-8c5d0/` and `implementation-8c5d1/` (`CREATIVE_DECISIONS.md`, `COMPOSITION_MEASUREMENTS.md`).

**Principle:** environmental pauses should provide meaningful discovery, atmosphere or useful reading space. They should not be prolonged when the existing scene offers little visual value.

**Approved spacing exceptions** (the committed rule is the authoritative reference):

```css
@media (width < 64rem) and (orientation: portrait) {
  :root:not(:has(.stage[data-state='fallback'])) {
    #penang .chapter-section__beats > .plate--exhibit + .beat,
    #kuala-lumpur .chapter-section__beats > .cine-plate {
      margin-block-start: 0;
    }
  }
}
```

- **Scope:** portrait only, below 64rem. Short landscape (the scene beside the column) and wide screens keep their approved composition.
- **Fallback:** the existing exclusion when the Stage is in its fallback state, matching §13.3; the fallback has no windows to remove.
- **Ordinary gaps:** only the scene window (`margin-block-start`) is removed; the beats grid's ordinary gap remains.
- **Penang:** matches the two beats that follow an exhibit photograph, Beat 03 (The clan jetties) and Beat 04 (A living heritage). Windows w1–w3 are preserved.
- **Kuala Lumpur:** matches the cinematic photograph among the beats, Plate 03·2, which then directly follows "A rising skyline". Windows w1–w4 are preserved. The opening Plate 03·1 sits outside the beats container and is unaffected.
- **Perak:** unchanged (its exhibit is outside `#penang`).
- **Reduced motion:** the rule is layout only, so it applies equally in reduced-motion portrait layouts.

**Structural-selector maintenance requirement:** the rule relies on the current chapter content structure, so future changes to `story.ts` or the relevant chapter markup may make additional elements match. When modifying Penang or Kuala Lumpur content:

- recheck which beats follow exhibit photographs;
- recheck which cinematic photographs are direct children of the chapter beats container;
- verify that only the intended environmental pauses are reduced;
- review the affected responsive compositions;
- preserve the ordinary reading gaps.

**Camera and narrative coordination:**

- No camera configuration changed.
- Stations are measured from story elements, so changes to element positions may influence camera framing at narrative landmarks. Minor framing trade-offs must be evaluated visually.
- The accepted, slightly reduced thread-knot visibility beside the Lim Jetty photograph at 768 px does not justify additional camera changes.

The veil (§13.2), arrival (§13.3), short-landscape (§13.4), documentary (§13.5), navigation and accessibility (§13.6) and motion (§13.7) rules are unchanged.

## 14. Creative closure (Phase 8D.2)

- **Approved:** the LANDWOVEN design system in §0–§13 is creatively approved for Volume 01. Phase 8D.2 (Cinematic Experience Cohesion) concluded through Direction A, without production changes (`PROJECT_STATUS.md`, Phase 8 log).
- **Identity:** future refinements preserve the established identity and approved decisions. That includes the distinct chapter atmospheres (Kuala Lumpur's night included), the gold thread, the documentary conventions and the approved desktop and mobile compositions.
- **Phase 9:** technical corrections must not introduce unnecessary visual redesign. A creative change needs meaningful evidence of a specific weakness and separate approval. A camera change still needs physical-device evidence and a separately authorised investigation (§13.7).
