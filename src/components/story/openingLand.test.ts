/**
 * "The Woven Gateway" (Phase 8D.1B): the opening's three destination portals are the
 * approved documentary photographs, one per chapter in story order, each standing over its
 * strand, with Perak alone a little taller.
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
import { GATEWAY, TALL_RATIO } from './openingLand.ts';

describe('the opening gateway (Phase 8D.1B)', () => {
  it('opens on the three chapters in story order, each with its own number, place and title', () => {
    expect(GATEWAY.map((portal) => portal.id)).toEqual(volume01.chapters.map((c) => c.id));
    expect(GATEWAY.map((portal) => portal.chapter)).toEqual(volume01.chapters);
  });

  it('shows the approved documentary photographs, already on the site and credited', () => {
    expect(GATEWAY.map((portal) => portal.photo)).toEqual([
      penangShophouses,
      perakLenggongAerial,
      kualaLumpurSkyline2023,
    ]);
    for (const { photo } of GATEWAY) {
      expect(photographs).toContain(photo);
      expect(photo.credit).not.toBe('');
      expect(photo.licence.name).not.toBe('');
    }
  });

  it('stands each portal over its strand: the strands start in the middle of equal thirds', () => {
    // The portals divide the artwork's width into equal thirds (layout.css), so each
    // strand must start at the middle of its third.
    GATEWAY.forEach((_, index) => {
      expect(STRAND_X[index]).toBeCloseTo((VIEW_W * (2 * index + 1)) / 6, 6);
    });
  });

  it('raises only the central portal, a little, and frames every photograph explicitly', () => {
    expect(GATEWAY.map((portal) => portal.tall)).toEqual([false, true, false]);
    expect(TALL_RATIO).toBeGreaterThan(1);
    expect(TALL_RATIO).toBeLessThan(1.25);
    for (const { focus } of GATEWAY) expect(focus).toMatch(/^\d{1,3}% \d{1,3}%$/);
  });
});
