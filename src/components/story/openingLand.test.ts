/**
 * "The Land Awakens" (Phase 8D.1): the opening's horizon is deterministic, shares the
 * strand artwork's horizontal units, stands one documentary view over each strand, keeps
 * the three views separate (dark seams between their solid centres) and stays inside its
 * own view, so the mask that dissolves its ends never cuts a glow.
 */
import { describe, expect, it } from 'vitest';
import {
  kualaLumpurSkyline2023,
  penangShophouses,
  perakLenggongAerial,
  photographs,
} from '../../content/photographs.ts';
import { volume01 } from '../../content/volume01.ts';
import { STRAND_X, VIEW_W } from './firstThread.ts';
import { GROUND, LAND_H, LAND_TOP, LAND_W, LAND_X0, OPENING_LAND, viewBox } from './openingLand.ts';

/** The fully opaque centre of a view: its horizontal feather is 8% on each side (layout.css). */
const FEATHER = 0.08;

describe('the opening horizon (Phase 8D.1)', () => {
  it('stands the three destinations in story order, each view centred over its strand', () => {
    expect(OPENING_LAND.map((land) => land.id)).toEqual(volume01.chapters.map((c) => c.id));
    OPENING_LAND.forEach((land, index) => {
      expect(land.x + land.width / 2).toBeCloseTo(STRAND_X[index]!, 6);
      expect(land.glow.cx).toBeCloseTo(STRAND_X[index]!, 6);
    });
  });

  it('shows the approved documentary photographs, one per chapter, already on the site', () => {
    expect(OPENING_LAND.map((land) => land.photo)).toEqual([
      penangShophouses,
      perakLenggongAerial,
      kualaLumpurSkyline2023,
    ]);
    for (const { photo } of OPENING_LAND) {
      expect(photographs).toContain(photo);
      expect(photo.credit).not.toBe('');
      expect(photo.licence.name).not.toBe('');
    }
  });

  it('keeps the three views separate: dark seams between them', () => {
    for (let i = 1; i < OPENING_LAND.length; i += 1) {
      const left = OPENING_LAND[i - 1]!;
      const right = OPENING_LAND[i]!;
      const leftSolidEnd = left.x + left.width * (1 - FEATHER);
      const rightSolidStart = right.x + right.width * FEATHER;
      expect(right.x - (left.x + left.width)).toBeGreaterThanOrEqual(8);
      expect(rightSolidStart - leftSolidEnd).toBeGreaterThan(30);
    }
  });

  it('spans most of the strand artwork: a panorama, not thumbnails', () => {
    const first = OPENING_LAND[0]!;
    const last = OPENING_LAND[OPENING_LAND.length - 1]!;
    expect(last.x + last.width - first.x).toBeGreaterThan(VIEW_W * 0.9);
  });

  it('extends the strand artwork evenly on both sides, in its own units', () => {
    expect(LAND_X0).toBeLessThan(0);
    expect(LAND_X0 + LAND_W).toBe(VIEW_W - LAND_X0);
    expect(GROUND).toBeLessThan(LAND_H);
  });

  it('keeps every view and glow inside the horizon, standing on the ground', () => {
    for (const land of OPENING_LAND) {
      const { cx, cy, rx, ry } = land.glow;
      expect(cy - ry).toBeGreaterThanOrEqual(LAND_TOP);
      expect(cy).toBeLessThan(GROUND);
      expect(cx - rx).toBeGreaterThanOrEqual(LAND_X0);
      expect(cx + rx).toBeLessThanOrEqual(LAND_X0 + LAND_W);
      expect(land.x).toBeGreaterThanOrEqual(LAND_X0);
      expect(land.x + land.width).toBeLessThanOrEqual(LAND_X0 + LAND_W);
      expect(GROUND - land.height).toBeGreaterThanOrEqual(LAND_TOP);
      const box = viewBox(land);
      for (const share of Object.values(box)) {
        const n = Number.parseFloat(share);
        expect(n).toBeGreaterThanOrEqual(0);
        expect(n).toBeLessThanOrEqual(100);
      }
    }
  });
});
