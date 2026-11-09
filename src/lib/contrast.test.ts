import { describe, expect, it } from 'vitest';
import { contrastRatio, parseHex, relativeLuminance, WCAG_AA } from './contrast.ts';

describe('parseHex', () => {
  it('parses 6- and 3-digit hex, case-insensitively', () => {
    expect(parseHex('#C9A24A')).toEqual([201, 162, 74]);
    expect(parseHex('#c9a24a')).toEqual([201, 162, 74]);
    expect(parseHex('#fff')).toEqual([255, 255, 255]);
  });

  it.each(['C9A24A', '#C9A24', '#GGGGGG', 'rgb(0,0,0)', ''])('rejects invalid input %j', (bad) => {
    expect(() => parseHex(bad)).toThrow(/Invalid hex colour/);
  });
});

describe('relativeLuminance (WCAG definition)', () => {
  it('is 0 for black and 1 for white', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#FFFFFF')).toBe(1);
  });

  it('applies the sRGB transfer function (linear segment and power segment)', () => {
    // 0x0A = 10/255 ≈ 0.0392 ≤ 0.04045 → linear segment: c / 12.92
    expect(relativeLuminance('#0A0A0A')).toBeCloseTo(10 / 255 / 12.92, 10);
    // Mid grey #808080 is a widely published reference value: ≈ 0.2159
    expect(relativeLuminance('#808080')).toBeCloseTo(0.2159, 4);
  });

  it('weights channels 0.2126 R, 0.7152 G, 0.0722 B', () => {
    expect(relativeLuminance('#FF0000')).toBeCloseTo(0.2126, 10);
    expect(relativeLuminance('#00FF00')).toBeCloseTo(0.7152, 10);
    expect(relativeLuminance('#0000FF')).toBeCloseTo(0.0722, 10);
  });
});

describe('contrastRatio', () => {
  it('is 21:1 for black on white and 1:1 for identical colours', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 10);
    expect(contrastRatio('#14110F', '#14110F')).toBe(1);
  });

  it('is symmetric', () => {
    expect(contrastRatio('#2E3A6B', '#F2EDE4')).toBe(contrastRatio('#F2EDE4', '#2E3A6B'));
  });

  it('matches published reference values around the AA thresholds', () => {
    // #767676 on white is the classic "just passes 4.5:1" grey; #777777 just fails.
    expect(contrastRatio('#767676', '#FFFFFF')).toBeCloseTo(4.54, 2);
    expect(contrastRatio('#767676', '#FFFFFF')).toBeGreaterThanOrEqual(WCAG_AA.text);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeLessThan(WCAG_AA.text);
  });

  it('detects insufficient contrast (negative cases)', () => {
    expect(contrastRatio('#FFFFFF', '#FFFF00')).toBeLessThan(WCAG_AA.largeText); // ≈ 1.07
    expect(contrastRatio('#959595', '#FFFFFF')).toBeLessThan(WCAG_AA.largeText); // ≈ 2.96
  });
});
