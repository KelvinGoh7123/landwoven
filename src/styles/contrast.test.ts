/**
 * Design-token contrast checks (DESIGN_SYSTEM.md §2.3, §8 "Focus indicator").
 *
 * Expected values below are deliberately written out by hand rather than derived from
 * tokens.ts, so an accidental change to an approved colour, pair or role fails a test.
 * If one of these fails, report it — do not edit tokens to make the test pass.
 */
import { describe, expect, it } from 'vitest';
import { contrastRatio, WCAG_AA } from '../lib/contrast.ts';
import {
  approvedTextPairs,
  chapterThemes,
  colors,
  defaultTheme,
  focus,
  type ColorToken,
} from './tokens.ts';

const ratio = (fg: ColorToken, bg: ColorToken) => contrastRatio(colors[fg], colors[bg]);

/** Approved palette values (DESIGN_SYSTEM.md §2.1–2.2), locked independently of tokens.ts. */
const APPROVED_PALETTE: Record<ColorToken, string> = {
  ink: '#14110F',
  'ink-soft': '#2A2622',
  paper: '#F2EDE4',
  bone: '#D9D0C1',
  mist: '#8C8A85',
  'thread-gold': '#C9A24A',
  'thread-gold-bright': '#E6C26B',
  'pg-indigo': '#2E3A6B',
  'pg-terracotta': '#B5573B',
  'pg-celadon': '#9DB8A6',
  'pg-ochre': '#D9A55B',
  'pg-lantern': '#D8452F',
  'pg-sea': '#3B5B6E',
  'pk-limestone': '#BFB8A8',
  'pk-jade': '#3F6B5C',
  'pk-tin': '#7D8288',
  'pk-cave': '#1E2420',
  'pk-shaft': '#F0E3C0',
  'pk-pond': '#5E6E63',
  'kl-river': '#6B5A3E',
  'kl-brick': '#A4553A',
  'kl-dome': '#D6C7A1',
  'kl-glass': '#5B8FB0',
  'kl-tungsten': '#E3A857',
  'kl-night': '#0D1424',
  // Environment palette (Phase 8C.1): 3D materials and air only, never text.
  'env-lime': '#E4DDCD',
  'env-lime-cream': '#E2D2B3',
  'env-lime-sea': '#BFCCCB',
  'env-pg-sun': '#F0CB98',
  'env-pg-air': '#AE9C8B',
  'env-pg-land': '#4F4944',
  'env-road': '#6E6863',
  'env-limestone': '#A29E92',
  'env-limestone-shade': '#55554D',
  'env-canopy': '#3B5833',
  'env-meadow': '#56703F',
  'env-pk-sun': '#EDE2C6',
  'env-pk-air': '#76837A',
  'env-pk-land': '#2D3A2B',
  'env-kl-air': '#29334C',
  'env-kl-glow': '#A97F63',
  'env-kl-land': '#171D2B',
};

/** Approved normal-text pairs [foreground, background] (DESIGN_SYSTEM.md §2.3). */
const APPROVED_TEXT_PAIRS: ReadonlyArray<readonly [ColorToken, ColorToken]> = [
  ['ink', 'paper'],
  ['paper', 'ink'],
  ['bone', 'ink'],
  ['paper', 'kl-night'],
  ['paper', 'pg-indigo'],
  ['paper', 'pk-cave'],
  ['ink', 'pk-limestone'],
  ['ink', 'kl-dome'],
];

/** Approved chapter role mappings (DESIGN_SYSTEM.md §2.2 "Semantic chapter roles"). */
const APPROVED_ROLES = {
  default: {
    bg: 'paper',
    fg: 'ink',
    accent: 'thread-gold',
    'accent-2': 'bone',
    shadow: 'ink-soft',
  },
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
} as const;

describe('approved palette', () => {
  it('tokens.ts contains exactly the approved colours and values', () => {
    expect(colors).toEqual(APPROVED_PALETTE);
  });
});

describe('normal text contrast (WCAG 1.4.3, ≥ 4.5:1)', () => {
  it('tokens.ts approvedTextPairs matches DESIGN_SYSTEM.md §2.3', () => {
    expect(approvedTextPairs).toEqual(APPROVED_TEXT_PAIRS);
  });

  it.each(APPROVED_TEXT_PAIRS)('%s on %s meets 4.5:1', (fg, bg) => {
    expect(ratio(fg, bg)).toBeGreaterThanOrEqual(WCAG_AA.text);
  });

  it('::selection (ink text on thread-gold) meets 4.5:1', () => {
    // src/styles/globals.css: ::selection { background: thread-gold; color: ink }
    expect(ratio('ink', 'thread-gold')).toBeGreaterThanOrEqual(WCAG_AA.text);
  });
});

describe('large text contrast (WCAG 1.4.3, ≥ 3:1)', () => {
  // DESIGN_SYSTEM.md §2.3: thread-gold and mist are for accents and large type on dark only.
  it.each([
    ['thread-gold', 'ink'],
    ['mist', 'ink'],
  ] as const)('%s on %s meets 3:1 for large type', (fg, bg) => {
    expect(ratio(fg, bg)).toBeGreaterThanOrEqual(WCAG_AA.largeText);
  });
});

describe('chapter roles', () => {
  it('match the approved mappings', () => {
    expect({ default: defaultTheme, ...chapterThemes }).toEqual(APPROVED_ROLES);
  });

  it.each(Object.entries(APPROVED_ROLES))('%s: foreground on background meets 4.5:1', (_, role) => {
    expect(ratio(role.fg, role.bg)).toBeGreaterThanOrEqual(WCAG_AA.text);
  });

  it('every bg/fg role pair is one of the approved text pairs', () => {
    for (const role of Object.values(APPROVED_ROLES)) {
      expect(APPROVED_TEXT_PAIRS).toContainEqual([role.fg, role.bg]);
    }
  });

  it('no accent is approved as text on its chapter background merely by being a role', () => {
    // DESIGN_SYSTEM.md §2.2: accent-on-background use must be verified and approved
    // individually. Approving one means adding it to §2.3, tokens.ts and this file.
    for (const role of Object.values(APPROVED_ROLES)) {
      expect(APPROVED_TEXT_PAIRS).not.toContainEqual([role.accent, role.bg]);
      expect(APPROVED_TEXT_PAIRS).not.toContainEqual([role['accent-2'], role.bg]);
    }
  });
});

describe('focus indicator (WCAG 1.4.11, ≥ 3:1 against adjacent colours)', () => {
  it('uses the approved layered tokens: thread-gold ring, ink halo', () => {
    expect(focus).toMatchObject({ width: '2px', offset: '3px', color: 'thread-gold', halo: 'ink' });
  });

  it('gold ring and ink halo are distinguishable from each other', () => {
    expect(ratio(focus.color, focus.halo)).toBeGreaterThanOrEqual(WCAG_AA.nonText);
  });

  it.each(['paper', 'pg-indigo', 'pk-cave', 'kl-night', 'ink'] as const)(
    'at least one layer meets 3:1 against the %s surface',
    (surface) => {
      const best = Math.max(ratio(focus.color, surface), ratio(focus.halo, surface));
      expect(best).toBeGreaterThanOrEqual(WCAG_AA.nonText);
    },
  );
});

describe('insufficient combinations are detected (negative cases)', () => {
  // Real token combinations that must NOT be used as text or meaningful UI.
  it.each([
    ['thread-gold', 'paper', WCAG_AA.nonText], // ≈ 2.06 — why the focus ring needs the ink halo
    ['mist', 'paper', WCAG_AA.largeText], // ≈ 2.96
    ['bone', 'paper', WCAG_AA.largeText], // ≈ 1.31 — default accent-2
    ['pg-lantern', 'pg-indigo', WCAG_AA.largeText], // ≈ 2.49 — Penang accent on its background
    ['pk-jade', 'pk-cave', WCAG_AA.largeText], // ≈ 2.61 — Perak accent-2 on its background
  ] as const)('%s on %s is below %s:1', (fg, bg, threshold) => {
    expect(ratio(fg, bg)).toBeLessThan(threshold);
  });
});
