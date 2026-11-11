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

The active palette is applied by setting `data-chapter="penang|perak|kuala-lumpur"` on `<html>`, which remaps the semantic tokens `--chapter-bg`, `--chapter-fg`, `--chapter-accent`, `--chapter-accent-2` and `--chapter-shadow`. `App.tsx` sets it from the active chapter. Text colour never animates. The background blends over `--dur-slow` only between two chapter palettes (all dark, so the paper text stays readable throughout); swaps between the light default and a chapter are instant, because a crossfade would pass through unreadable contrast.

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

These are defined in `chapterThemes` / `defaultTheme` in `src/styles/tokens.ts`. They reference the palette tokens above and never introduce new values.

| Context (`data-chapter`) | `--chapter-bg` | `--chapter-fg` | `--chapter-accent` | `--chapter-accent-2` | `--chapter-shadow` |
| ------------------------ | -------------- | -------------- | ------------------ | -------------------- | ------------------ |
| _(none: volume / hero)_  | `paper`        | `ink`          | `thread-gold`      | `bone`               | `ink-soft`         |
| `penang`                 | `pg-indigo`    | `paper`        | `pg-lantern`       | `pg-ochre`           | `pg-sea`           |
| `perak`                  | `pk-cave`      | `paper`        | `pk-shaft`         | `pk-jade`            | `ink`              |
| `kuala-lumpur`           | `kl-night`     | `paper`        | `kl-tungsten`      | `kl-glass`           | `ink`              |

Every `bg`/`fg` pair is an approved AA text pair (§2.3). **Accents are not automatically accessible.** When an accent colour is used for text, borders, buttons or any other meaningful UI element, check its contrast against the actual background it sits on: 4.5:1 for body text, 3:1 for large text and non-text UI (WCAG 1.4.3 and 1.4.11). Add the pair to `approvedTextPairs` in `tokens.ts` once it's verified.

### 2.3 Contrast rules (WCAG 2.2 AA)

- Body text needs 4.5:1 or better, and large text (24px+, or 18.66px+ bold) needs 3:1 or better.
- Approved text pairs: `ink/paper`, `paper/ink`, `bone/ink`, `paper/kl-night`, `paper/pg-indigo`, `paper/pk-cave`, `ink/pk-limestone`, `ink/kl-dome`.
- `--thread-gold` and `--mist` are **not** for body text on `--paper`. They're for accents and large type on dark only.
- Text over the 3D Canvas always sits on a scrim (`--scrim` gradient) or a solid panel, never directly on moving imagery.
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
- Camera motion is always scroll-scrubbed and damped, **never autoplayed** beyond ambient idle motion (such as lanterns or water).
- No bounce or overshoot, and no motion faster than 200ms on large elements.
- **Reduced motion:** all transforms become opacity crossfades at 200ms or less; the camera snaps to the per-beat keyframes; ambient scene motion freezes; and the thread draws appear already complete.

---

## 7. Iconography and imagery

- Icons are 1.5px-stroke line icons drawn in-house as inline SVG, using only a minimal set: menu, close, sound, motion, arrow and external link.
- Imagery is exclusively our own renders (posters and OG images). There's no stock photography.
- Maps are stylised outlines traced by hand from public-domain or open data (Natural Earth, which is public domain), and credited.

---

## 8. Components

| Component                  | Anatomy                                                                                               | States / a11y                                                                                                               |
| -------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| **SkipLink**               | "Skip to story", top-left                                                                             | Visible only on focus; `--z-skip`                                                                                           |
| **Header**                 | Wordmark (Fraunces, `--step-1`, tracked caps) · menu button                                           | Becomes transparent over the Canvas and solid on scroll-up; the menu is a dialog with a focus trap and closes on Escape     |
| **ChapterRail**            | Vertical list of numerals + a thread progress line (desktop); a horizontal bar at the bottom (mobile) | `<nav aria-label="Chapters">`, `aria-current="step"`, arrow keys move focus, Enter scrolls, labels appear on hover or focus |
| **ChapterTitle**           | Numeral (`--step-7` italic) · place (mono caps) · title (`--step-5`) · thread rule                    | Is the `<h2>` of its section; reveals with a mask                                                                           |
| **Beat**                   | Eyebrow (mono) · heading (`--step-2`) · body (`--step-0`, `--measure`)                                | Its heading is an `<h3>`; it sits on a scrim; its progress range comes from config                                          |
| **Caption**                | Index ("Fig. 03") · text, in mono `--step--1`                                                         | Associated with its hotspot via `aria-describedby`                                                                          |
| **HotspotList**            | DOM buttons that mirror the 3D hotspots                                                               | Focusing one highlights its 3D anchor; Enter opens the caption                                                              |
| **Toggle** (Sound, Motion) | Pill, icon + label                                                                                    | `role="switch"`, `aria-checked`, 44px target. Sound defaults to **off** and audio never autoplays                           |
| **Preloader**              | Thread line + percentage (mono) + Begin button                                                        | `aria-live="polite"` progress; a "Continue without 3D" escape appears after 8s                                              |
| **Button**                 | Text + thread underline that draws on hover                                                           | Variants `primary` (ink fill) and `ghost`; focus ring `2px --thread-gold`, offset 3px                                       |

**Phase 1 implementation notes (approved deviations).** The Header is a solid sticky bar: wordmark, an inline chapter list from `lg` (1024px) and the Motion switch; the menu dialog and transparent-over-Canvas behaviour arrive with the Canvas. Below `lg`, the ChapterRail becomes a bottom bar and is the only chapter navigation. Rail labels are always visible rather than on hover. The rail is one Tab stop (roving tabindex). Its active state is a filled knot plus an underline in `--chapter-fg`, with `aria-current="step"`; gold is decorative only.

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

---

## 9. 3D art direction

|                  | Penang                              | Perak                                           | Kuala Lumpur                             |
| ---------------- | ----------------------------------- | ----------------------------------------------- | ---------------------------------------- |
| Time of day      | Dusk                                | Misty morning → afternoon                       | Warm late afternoon, cooler city behind  |
| Key light        | Warm low sun + lantern points       | Soft overcast over the valley                   | Restrained urban light (Step 5.3)        |
| Fog              | Light, `--pg-indigo`                | Shader distance haze, `--pk-jade` (all tiers)   | Light haze, `--kl-night`                 |
| Materials        | Matte painted plaster, clay, timber | Limestone and granite under forest, river water | Timber, clay roofs, plaster; tower glass |
| Signature motion | Lantern sway, water ripples         | Drifting valley mist                            | Not yet decided (no river)               |

- **Style:** stylised low-poly with soft gradients. Use flat or MeshStandard materials with baked AO, avoid photoreal textures, and keep silhouettes readable from far away.
- **Thread in 3D:** an emissive gold tube with a soft additive glow (a sprite halo, not bloom on low), which is always the brightest element on screen.
- **Colour management:** sRGB output with ACES Filmic tone mapping, exposure tuned per chapter, and palette tokens converted from sRGB to linear in `tokens.ts`.
