/**
 * LANDWOVEN design tokens — SINGLE SOURCE OF TRUTH.
 *
 * Every value here mirrors DESIGN_SYSTEM.md. `src/styles/tokens.css` is GENERATED from
 * this file by `npm run tokens` (scripts/generate-tokens.ts) and must never be edited by hand.
 * `npm run tokens:check` (run automatically by `npm run build`) fails if the CSS is stale.
 *
 * Three.js (Phase 2+) imports colours from here directly. Pass the sRGB hex strings to
 * `THREE.Color`; with three's ColorManagement enabled (the default) they are converted to
 * linear working space automatically, so no manual conversion is stored here.
 *
 * Keep this file to erasable TypeScript only: it is executed by Node's type stripping.
 */

/* ------------------------------------------------------------------ colour */

/** Core brand colours (DESIGN_SYSTEM.md §2.1). CSS: `--<name>`. */
export const coreColors = {
  ink: '#14110F',
  'ink-soft': '#2A2622',
  paper: '#F2EDE4',
  bone: '#D9D0C1',
  mist: '#8C8A85',
  'thread-gold': '#C9A24A',
  'thread-gold-bright': '#E6C26B',
} as const;

/** Chapter palettes (DESIGN_SYSTEM.md §2.2). CSS: `--<prefix>-<name>`. */
export const chapterPalettes = {
  penang: {
    prefix: 'pg',
    colors: {
      indigo: '#2E3A6B',
      terracotta: '#B5573B',
      celadon: '#9DB8A6',
      ochre: '#D9A55B',
      lantern: '#D8452F',
      sea: '#3B5B6E',
    },
  },
  perak: {
    prefix: 'pk',
    colors: {
      limestone: '#BFB8A8',
      jade: '#3F6B5C',
      tin: '#7D8288',
      cave: '#1E2420',
      shaft: '#F0E3C0',
      pond: '#5E6E63',
    },
  },
  'kuala-lumpur': {
    prefix: 'kl',
    colors: {
      river: '#6B5A3E',
      brick: '#A4553A',
      dome: '#D6C7A1',
      glass: '#5B8FB0',
      tungsten: '#E3A857',
      night: '#0D1424',
    },
  },
} as const;

/**
 * Environment palette (DESIGN_SYSTEM.md §9.6, Phase 8C.1 "Natural Light & Air"). The 3D
 * environments' own material and air colours, kept apart from the editorial palettes
 * above: those stay with the typography, interface, navigation, text protection and the
 * upper sky, while surfaces, sunlight, horizons and distant land use believable natural
 * colours. Never used for text. CSS: `--env-<name>`.
 */
export const environmentColors = {
  // Penang: late-afternoon heritage street.
  'env-lime': '#E4DDCD',
  'env-lime-cream': '#E2D2B3',
  'env-lime-sea': '#BFCCCB',
  'env-pg-sun': '#F0CB98',
  'env-pg-air': '#AE9C8B',
  'env-pg-land': '#4F4944',
  'env-road': '#6E6863',
  // Perak: humid limestone valley.
  'env-limestone': '#A29E92',
  'env-limestone-shade': '#55554D',
  'env-canopy': '#3B5833',
  'env-meadow': '#56703F',
  'env-pk-sun': '#EDE2C6',
  'env-pk-air': '#76837A',
  'env-pk-land': '#2D3A2B',
  // Kuala Lumpur: blue-hour city.
  'env-kl-air': '#29334C',
  'env-kl-glow': '#A97F63',
  'env-kl-land': '#171D2B',
} as const;

export type ChapterId = keyof typeof chapterPalettes;
export const chapterIds = Object.keys(chapterPalettes) as ChapterId[];

type PaletteToken = {
  [C in ChapterId]: `${(typeof chapterPalettes)[C]['prefix']}-${Extract<
    keyof (typeof chapterPalettes)[C]['colors'],
    string
  >}`;
}[ChapterId];

/** Any named colour token, e.g. `ink`, `thread-gold`, `pg-indigo`. */
export type ColorToken = keyof typeof coreColors | PaletteToken | keyof typeof environmentColors;

/** Flat lookup of every colour token → sRGB hex. */
export const colors = Object.fromEntries([
  ...Object.entries(coreColors),
  ...Object.values(chapterPalettes).flatMap(({ prefix, colors: palette }) =>
    Object.entries(palette).map(([name, hex]) => [`${prefix}-${name}`, hex]),
  ),
  ...Object.entries(environmentColors),
]) as Record<ColorToken, string>;

/**
 * Semantic chapter roles (DESIGN_SYSTEM.md §2.2). Swapped by `data-chapter` on <html>.
 * Each bg/fg pair is one of the approved AA text pairs in DESIGN_SYSTEM.md §2.3.
 */
export interface ChapterTheme {
  bg: ColorToken;
  fg: ColorToken;
  accent: ColorToken;
  'accent-2': ColorToken;
  shadow: ColorToken;
}

export const defaultTheme: ChapterTheme = {
  bg: 'paper',
  fg: 'ink',
  accent: 'thread-gold',
  'accent-2': 'bone',
  shadow: 'ink-soft',
};

export const chapterThemes: Record<ChapterId, ChapterTheme> = {
  penang: {
    bg: 'pg-indigo',
    fg: 'paper',
    accent: 'pg-lantern',
    'accent-2': 'pg-ochre',
    shadow: 'pg-sea',
  },
  perak: { bg: 'pk-cave', fg: 'paper', accent: 'pk-shaft', 'accent-2': 'pk-jade', shadow: 'ink' },
  'kuala-lumpur': {
    bg: 'kl-night',
    fg: 'paper',
    accent: 'kl-tungsten',
    'accent-2': 'kl-glass',
    shadow: 'ink',
  },
};

/** Approved AA text pairs [foreground, background] (DESIGN_SYSTEM.md §2.3). */
export const approvedTextPairs: ReadonlyArray<readonly [ColorToken, ColorToken]> = [
  ['ink', 'paper'],
  ['paper', 'ink'],
  ['bone', 'ink'],
  ['paper', 'kl-night'],
  ['paper', 'pg-indigo'],
  ['paper', 'pk-cave'],
  ['ink', 'pk-limestone'],
  ['ink', 'kl-dome'],
];

/* -------------------------------------------------------------- typography */

/**
 * Each web font is followed by its metric-matched local fallback (fonts.css), then the
 * plain stack used where that local font is missing. `display-large` and `tagline-enlarged`
 * differ only in that fallback, for Fraunces at its largest sizes (layout.css).
 */
export const fontFamilies = {
  display: "'Fraunces Variable', 'Fraunces Fallback', Georgia, 'Times New Roman', serif",
  'display-large':
    "'Fraunces Variable', 'Fraunces Large Fallback', Georgia, 'Times New Roman', serif",
  'tagline-enlarged':
    "'Fraunces Variable', 'Fraunces Fallback Large Italic', Georgia, 'Times New Roman', serif",
  body: "'Inter Variable', 'Inter Fallback', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  mono: "'JetBrains Mono Variable', 'JetBrains Mono Fallback', ui-monospace, 'Cascadia Mono', Menlo, Consolas, monospace",
} as const;

/** Fluid type range: sizes interpolate linearly between these viewport widths (px). */
export const fluidRange = { minViewport: 360, maxViewport: 1440 } as const;

/** Fluid type scale in px (DESIGN_SYSTEM.md §3.1). CSS: `--step-<n>`. */
export const typeScale = {
  '-1': { min: 12, max: 13 },
  '0': { min: 16, max: 18 },
  '1': { min: 19, max: 22 },
  '2': { min: 23, max: 28 },
  '3': { min: 28, max: 38 },
  '4': { min: 34, max: 54 },
  '5': { min: 41, max: 80 },
  '6': { min: 49, max: 120 },
  '7': { min: 56, max: 200 },
} as const;

export const leading = { body: 1.55, heading: 1.1, display: 0.9 } as const;
export const tracking = { display: '-0.02em', mono: '0.08em' } as const;

/* ------------------------------------------------------------ space/layout */

/** Spacing scale in px, 4px base (DESIGN_SYSTEM.md §4). CSS: `--space-<n>`. */
export const space = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 24,
  6: 32,
  7: 48,
  8: 64,
  9: 96,
  10: 128,
  11: 192,
} as const;

export const layout = {
  /** Fluid vertical rhythm between sections. */
  'space-section': 'clamp(96px, 16vh, 192px)',
  /** Page side gutter; 16px minimum on phones. */
  gutter: 'clamp(16px, 4vw, 64px)',
  /** Grid column gap on desktop. */
  'grid-gap': '24px',
  /** Body line length. */
  measure: '62ch',
  /** Maximum content width. */
  'container-max': '1440px',
} as const;

/** Breakpoints in px (DESIGN_SYSTEM.md §4). */
export const breakpoints = { sm: 480, md: 768, lg: 1024, xl: 1280, '2xl': 1536 } as const;

/** Z-layers (DESIGN_SYSTEM.md §4). CSS: `--z-<name>`. */
export const zIndex = {
  stage: 0,
  scrim: 5,
  content: 10,
  chrome: 20,
  overlay: 30,
  skip: 40,
} as const;

/* ------------------------------------------------------------------- shape */

/** Radii (DESIGN_SYSTEM.md §5). CSS: `--radius-<name>`. */
export const radii = { '0': '0', pill: '999px' } as const;

export const lines = {
  hairline: '1px',
  thread: '1.5px',
} as const;

export const scrim = 'linear-gradient(to top, rgb(0 0 0 / 0.55), transparent 60%)';

/* ------------------------------------------------------------------ motion */

/** Easing curves (DESIGN_SYSTEM.md §6) as cubic-bezier control points. */
export const easings = {
  weave: [0.65, 0, 0.35, 1],
  'out-silk': [0.16, 1, 0.3, 1],
  'in-thread': [0.7, 0, 0.84, 0],
} as const;

/** Durations in ms (DESIGN_SYSTEM.md §6). CSS: `--dur-<name>`. */
export const durations = { fast: 200, base: 400, slow: 800, cinematic: 1600 } as const;

/* ------------------------------------------------------------------- focus */

/**
 * Focus indicator (DESIGN_SYSTEM.md §8: 2px thread-gold, 3px offset).
 * Thread-gold alone is only ~2.1:1 against paper, below the WCAG 1.4.11 3:1 minimum,
 * so a solid ink halo fills the offset gap. Gold vs ink is ~7.8:1 and ink vs paper ~16:1,
 * so the indicator is visible on both light and dark surfaces.
 */
export const focus = {
  width: '2px',
  offset: '3px',
  color: 'thread-gold',
  halo: 'ink',
} as const satisfies Record<string, string>;
