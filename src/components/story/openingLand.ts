/**
 * "The Woven Gateway" (Phase 8D.1B; "The Land Awakens", Phase 8D.1, before it): the
 * opening's three destination portals. Each approved documentary photograph stands in its
 * own window above its strand of "The First Thread" (firstThread.ts), with its chapter's
 * number, place and title: Penang's shophouses on Armenian Street (Plate 01·1), Lenggong
 * from the air (Plate 02·1) and Kampung Baru under Kuala Lumpur's skyline (Plate 03·2).
 * They stay three separate windows, divided by clear seams: never one invented landscape.
 *
 * Pure and deterministic. The portals share the strand artwork's width and divide it into
 * equal thirds, each window centred in its third (layout.css), so every strand starts
 * under the middle of its window (STRAND_X) at every width. Perak, in the middle, is a
 * little taller, for rhythm.
 */
import {
  kualaLumpurSkyline2023,
  penangShophouses,
  perakLenggongAerial,
  type Photograph,
} from '../../content/photographs.ts';
import { volume01, type ChapterMeta } from '../../content/volume01.ts';

/** One destination portal: its chapter, its photograph and the photograph's framing. */
export interface Portal {
  readonly id: string;
  readonly chapter: ChapterMeta;
  readonly photo: Photograph;
  /** The photograph's framing inside the window (CSS object-position). */
  readonly focus: string;
  /** The central portal stands taller than the two beside it (layout.css). */
  readonly tall: boolean;
}

function portal(index: 0 | 1 | 2, photo: Photograph, focus: string): Portal {
  const chapter = volume01.chapters[index]!;
  return { id: chapter.id, chapter, photo, focus, tall: index === 1 };
}

/**
 * Framing keeps each place recognisable in a window much narrower than its photograph:
 * the shutters, vents and lanterns of the shophouse fronts; the causeway and the island
 * beneath Lenggong's forested hills; the Petronas Towers above Kampung Baru's roofs.
 */
export const GATEWAY: readonly Portal[] = [
  portal(0, penangShophouses, '34% 46%'),
  portal(1, perakLenggongAerial, '52% 60%'),
  portal(2, kualaLumpurSkyline2023, '62% 50%'),
];

/** How much taller the central portal is than the two beside it (layout.css). */
export const TALL_RATIO = 1.14;
