# LANDWOVEN

> **Every Land Has a Story.**

LANDWOVEN is a cinematic, interactive storytelling website about Malaysia. As you scroll, one continuous 3D camera journey carries you through three places, without cuts, while a woven gold thread links the story, the interface and every scene.

**Volume 01, _Threads of the Peninsula_**

1. **Penang**: _The Streets of Memory_. George Town's shophouses, five-foot ways and clan jetties.
2. **Perak**: _The Echoes of Time_. The limestone karst of the Lenggong Valley and its archaeological heritage.
3. **Kuala Lumpur**: _Between Two Worlds_. Kampung Baru's wooden houses beneath the modern skyline.

## Creative concept

Each chapter pairs an interpretive, stylised 3D environment with authentic documentary photographs and short, sourced editorial text. The 3D world sets the mood and the sense of place. The photographs and captions carry the facts. A single gold thread runs through the opening, all three chapters and the epilogue, tying them into one journey.

## Main features

- **One continuous scroll-driven camera journey** through procedurally built 3D environments: a George Town shophouse street, a karst valley, and a kampung-and-towers night city.
- **A cinematic opening and epilogue** with documentary photographs, a woven-thread motif and a closing memory band.
- **Documentary plates and heritage discoveries:** framed photographs with full credits, expandable "look closer" panels and a colophon.
- **Adaptive chapter navigation** for desktop and phone, with direct links to each place.
- **Native scrolling.** Nothing hijacks the scroll; the scroll position drives the journey.

## Technology

React 19 · TypeScript (strict) · Vite · Tailwind CSS v4 · three.js with React Three Fiber · GSAP ScrollTrigger · Vitest + React Testing Library · Playwright + axe-core · GitHub Actions. Fonts (Fraunces, Inter, JetBrains Mono) are self-hosted from Fontsource.

### Scroll-driven 3D architecture

- **One persistent stage.** A single WebGL `<Canvas>` sits behind a semantic DOM story layer. All readable content is in the DOM, and the canvas is `aria-hidden`.
- **One source of scroll progress.** GSAP ScrollTrigger writes scroll progress into a small store. The camera and scenes read it inside the render loop, imperatively, without React re-renders.
- **Typed configuration.** Chapter content, camera stations and keyframes live in typed config files under `src/content/`.
- **Lazy, disposable scenes.** Each chapter scene is a lazily loaded chunk that disposes its GPU resources on unmount. Environments are procedural (instanced geometry and shader-based surface detail), so the site ships no 3D model files.

### Adaptive rendering quality

A quality tier (low, standard or high) is chosen once per visit, from coarse device hints, before the 3D code loads. Tiers change only the rendering cost (pixel-density cap and secondary geometry detail), never the story or the camera path. For testing, `?quality=low|standard|high` overrides the choice.

### Demand-based rendering

The canvas uses `frameloop="demand"`. It draws only when the scroll position, a transition or an interaction changes the picture. When the page is still, the stage issues no draw calls. A chapter's world is skipped entirely while it is faded out.

### Accessibility and fallbacks

- **Readable without the 3D layer.** All content is semantic HTML. Without WebGL the site shows a static fallback and stays fully readable.
- **Reduced motion.** `prefers-reduced-motion` is respected, with an in-page "Reduce motion" control.
- **Keyboard and screen readers.** Interactions are keyboard- and screen-reader-accessible, with visible focus indicators and skip/chapter links.
- **Text and colour.** The layout reflows with text enlarged to 200%, and colour contrast is checked against WCAG AA in tests.
- **No audio.** There is no background audio and nothing autoplays.

## Development

Requires **Node.js 24** (see `.nvmrc`) and npm.

```bash
npm ci            # install exactly what package-lock.json records
npm run dev       # dev server at http://localhost:5173/landwoven/
```

| Command                   | What it does                                                                                  |
| ------------------------- | --------------------------------------------------------------------------------------------- |
| `npm run build`           | Production build to `dist/` (checks design tokens first)                                      |
| `npm run preview`         | Serve the production build locally (at `/landwoven/`)                                         |
| `npm run test`            | Unit and component tests (Vitest, single run)                                                 |
| `npm run test:e2e`        | Browser tests and axe accessibility scans (Playwright, Chromium) against the production build |
| `npm run test:e2e:webkit` | Focused WebKit viewport-stability tests                                                       |
| `npm run check`           | The full gate: `tokens:check`, `format:check`, `lint`, `typecheck`, `test` and `build`        |
| `npm run tokens`          | Regenerate `src/styles/tokens.css` from `src/styles/tokens.ts` (the design-token source)      |

For the first E2E run on a new machine, install the browser with `npx playwright install chromium`.

**Base path.** The site is served from `/landwoven/`, the GitHub Pages project path for a repository named `landwoven`. Set `VITE_BASE` to override it (for example `VITE_BASE=/` for a custom domain).

**Deployment.** `.github/workflows/deploy.yml` runs the full gate on every push to `main`, then publishes `dist/` to GitHub Pages. `.github/workflows/ci.yml` runs the same gate plus the Playwright suite.

## Verification

Results from local verification of the released implementation:

- **Unit and component tests:** 506/506 passed.
- **Chromium browser regression:** 152/152 test instances passed. This total was accumulated across sequential batches on a memory-constrained machine; it was not a single uninterrupted run.
- **Desktop performance:** checked on real hardware with an NVIDIA RTX 5060 Laptop GPU and Intel UHD integrated graphics. There were no stalls, and the stage draws nothing while the page is still.
- **WebKit:** focused smoke checks (Playwright desktop WebKit) covering loading, chapter navigation, scrolling both ways, the epilogue, keyboard focus and reduced motion.
- **Firefox:** a partial smoke check (Playwright desktop Firefox): the site loads, the 3D stage starts and the opening renders. The full journey was not completed in Firefox.
- **Human review:** positive subjective feedback from a physical-phone review and from a continuous desktop motion review.

These results cover the tested browsers and devices only; they are not a universal cross-browser or performance guarantee. Safari on iOS has not been tested on a physical device.

## Known limitations

- **Penang:** as the camera rises past the nearest row of shophouses, the fading buildings can briefly show as flat dark shapes, most visibly near the five-foot-way and Lim Jetty photographs. This was judged slightly noticeable. A prototype fix was evaluated and not adopted, because it changed the look and doubled the street's rendering cost.
- **Integrated graphics:** a short frame-time hitch can occur on integrated graphics at the Perak-to-Kuala Lumpur handover.
- **Interpretive 3D:** the environments are stylised and evocative, not architectural or geological reconstructions. Landmarks appear as generic forms.
- **Coverage:** browser coverage beyond desktop Chromium is limited to focused smoke checks, and accessibility beyond the automated and keyboard checks (for example a full screen-reader audit) has not been carried out.

## Photography credits

All photographs are documentary images used under their licences, cropped and resized (details and changes in [ASSETS_LICENSES.md](ASSETS_LICENSES.md); credits are also shown beside each photograph and in the site's colophon).

| Photograph                                | Author               | Source                                                                                                                       | Licence        |
| ----------------------------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------- |
| Penang shophouses (Penang.Shophouse (VI)) | Supanut Arunoprayote | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Penang.Shophouse_(VI).jpg>)                                     | CC BY 4.0      |
| Five Foot Way in George Town, Penang      | LeonardKong          | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Five_Foot_Way_in_George_Town_,_Penang.jpg)                       | CC BY 2.0      |
| Lim Jetty in George Town, Penang          | HundenvonPenang      | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Lim_Jetty_in_George_Town,_Penang.jpg)                            | CC BY-SA 4.0   |
| Early morning streets of Penang           | Sheba_Also           | [Wikimedia Commons](<https://commons.wikimedia.org/wiki/File:Early_morning_streets_of_Penang_Malaysia-03_(24285319811).jpg>) | CC BY-SA 2.0   |
| Gua Kajang limestone rock shelter         | Alagappan Ramanathan | [Imaggeo (EGU)](https://imaggeo.egu.eu/view/17327/)                                                                          | CC BY 3.0      |
| Aerial view of Lenggong, Perak            | Kz Chai              | [Pexels](https://www.pexels.com/photo/aerial-view-of-lenggong-perak-malaysia-landscape-34087031/)                            | Pexels Licence |
| Kampung Baru, Kuala Lumpur, 2010          | Elisa.rolle          | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Kampung_Baru,_Kuala_Lumpur,_2010.jpg)                            | CC BY-SA 4.0   |
| Kampung Baru, Kuala Lumpur, 2023          | Wiki Farazi          | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Kampung_Baru,_Kuala_Lumpur_20230828_145020.jpg)                  | CC0 1.0        |

The adapted versions of the CC BY-SA photographs are shared under the same licence as their originals.

## Other third-party software and fonts

- **Fonts:** Fraunces, Inter and JetBrains Mono (SIL Open Font License 1.1), self-hosted from Fontsource.
- **Libraries:** three.js, React, React Three Fiber and their dependencies (MIT; one BSD-3-Clause); GSAP (GSAP Standard "no charge" licence).

## Documentation

- [PROJECT_PLAN.md](PROJECT_PLAN.md): architecture, sections, assets, performance, accessibility, phases
- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md): tokens, typography, motion, components, 3D art direction
- [PROJECT_STATUS.md](PROJECT_STATUS.md): progress log, decisions and known limitations
- [ASSETS_LICENSES.md](ASSETS_LICENSES.md): full photograph sources, licences and changes

## Licence

The source code is not released under an open-source licence (all rights reserved). Third-party photographs, fonts and libraries remain under their own licences, listed above.
