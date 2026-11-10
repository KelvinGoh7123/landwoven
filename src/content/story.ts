/**
 * Volume 01 story content (Phase 1 Step 7; Penang finalised in Phase 3).
 *
 * Editorial copy that follows the beats in PROJECT_PLAN.md §3, factual but brief.
 * Chapters still marked `provisional` show the development note; their final text and
 * sources arrive with their own phase. Chapter identity (number, place, title) stays in
 * volume01.ts.
 */
import type { ChapterId } from '../styles/tokens.ts';
import { penangFeatures, type HeritageFeature } from './heritage.ts';

/** Inline text; `{ ms }` marks a Malay term so it is announced with lang="ms". */
export type RichText = ReadonlyArray<string | { ms: string }>;

export interface Beat {
  id: string;
  /** Short mono label, e.g. "Beat 01". */
  eyebrow: string;
  heading: string;
  body: RichText;
}

export interface ChapterContent {
  lede: RichText;
  beats: readonly Beat[];
  /** Optional sourced heritage features, shown after the chapter opening (heritage.ts). */
  features?: readonly HeritageFeature[];
  /** True while the chapter's scene and story are still in development (shows the note). */
  provisional?: boolean;
}

export const PROVISIONAL_NOTE =
  'Provisional text. The 3D scene and final story for this chapter are in development.';

export const hero = {
  lede: [
    'A scroll-driven journey along one gold thread, through three places on the Malay Peninsula: an island port, a valley of limestone and tin, and a city at a river confluence.',
  ] as RichText,
  route: 'Penang · Perak · Kuala Lumpur',
  cta: 'Begin the journey',
} as const;

export const chapterContent: Record<ChapterId, ChapterContent> = {
  /*
   * Penang sources: George Town World Heritage Incorporated, "Shophouses"
   * (https://gtwhi.com.my/our-work/shophouses/) for the 2008 inscription and the shophouse
   * row; Special Area Plan, George Town (2016), A4.2.17 for 1786, A4.7.6-A4.7.7 for the
   * clan jetties and D5.10 for lime wash. Beat 03 is marked as lying beyond the street
   * shown in the scene.
   */
  penang: {
    features: penangFeatures,
    lede: [
      'George Town grew as a trading port on the Strait of Malacca. Its shophouse streets, clan jetties and lime-washed façades hold the memory of the communities who arrived by sea.',
    ],
    beats: [
      {
        id: 'penang-arrival',
        eyebrow: 'Beat 01',
        heading: 'Arrival by sea',
        body: [
          'Penang became a British trading post in 1786, and ships from across Asia made its harbour a meeting place of languages, faiths and trades.',
        ],
      },
      {
        id: 'penang-shophouse-row',
        eyebrow: 'Beat 02',
        heading: 'Shop below, home above',
        body: [
          'Shophouses stand side by side along the street with no gaps between them. The ground floor was typically used for business and trading, and the proprietors lived on the upper floor.',
        ],
      },
      {
        id: 'penang-jetties',
        eyebrow: 'Beat 03 · Beyond this street',
        heading: 'The clan jetties',
        body: [
          'On George Town’s waterfront, timber houses stand on stilts along jetties of timber planks. Each jetty is home to members of one clan, sharing the same surname.',
        ],
      },
      {
        id: 'penang-living-heritage',
        eyebrow: 'Beat 04',
        heading: 'A living heritage',
        body: [
          'In 2008, George Town and Melaka were inscribed together by UNESCO as the Historic Cities of the Straits of Malacca, for a cultural diversity carried in their buildings and in everyday life.',
        ],
      },
    ],
  },
  perak: {
    provisional: true,
    lede: [
      'In the Kinta Valley, limestone towers rise out of the mist. Beneath and around them lies the story of tin, which shaped the towns of the valley.',
    ],
    beats: [
      {
        id: 'perak-stone',
        eyebrow: 'Beat 01',
        heading: 'Ancient stone',
        body: [
          'Steep karst hills, formed from limestone over millions of years, rise from the valley floor and are riddled with caves.',
        ],
      },
      {
        id: 'perak-cave',
        eyebrow: 'Beat 02',
        heading: 'Into the cave',
        body: [
          'Inside, a single shaft of daylight falls through an opening in the rock onto the cave floor.',
        ],
      },
      {
        id: 'perak-tin',
        eyebrow: 'Beat 03',
        heading: 'The tin rush',
        body: [
          'From the late nineteenth century the valley became one of the richest tin fields in the world. Dredges floated on the ponds they dug, and many ponds remain as quiet lakes.',
        ],
      },
      {
        id: 'perak-town',
        eyebrow: 'Beat 04',
        heading: 'The quiet town',
        body: [
          'The wealth of tin built arcaded shophouse streets in the old towns of the valley, now quiet in the afternoon light.',
        ],
      },
    ],
  },
  'kuala-lumpur': {
    provisional: true,
    lede: [
      'The capital began where two rivers meet. From a tin-mining settlement it rose into a city where old arches and new towers share the same skyline.',
    ],
    beats: [
      {
        id: 'kl-confluence',
        eyebrow: 'Beat 01',
        heading: 'The muddy confluence',
        body: [
          'The name Kuala Lumpur is usually translated as "muddy confluence", for the meeting of the Klang and Gombak rivers where the settlement began in the mid-nineteenth century.',
        ],
      },
      {
        id: 'kl-old-city',
        eyebrow: 'Beat 02',
        heading: 'The old city',
        body: [
          'Colonial-era buildings along the river combine brick, arcades, arches and domes in an architectural style drawn from many traditions.',
        ],
      },
      {
        id: 'kl-ascent',
        eyebrow: 'Beat 03',
        heading: 'The ascent',
        body: [
          'As night falls, glass towers rise above the old centre and their windows light up one by one.',
        ],
      },
      {
        id: 'kl-two-worlds',
        eyebrow: 'Beat 04',
        heading: 'Between two worlds',
        body: [
          'Old domes in the foreground, new towers behind: a single view that holds the city’s past and present together.',
        ],
      },
    ],
  },
};

export const epilogue = {
  heading: 'The threads braid together',
  body: [
    'Three places, three colours of thread: the indigo of a Penang dusk, the jade of the Perak mist and the tungsten light of Kuala Lumpur at night. Woven together, they form a single cord.',
  ] as RichText,
  next: 'Volume 02 is in preparation.',
  colophon: [
    {
      term: 'Sources',
      detail: 'A list of sources consulted will be added before publication.',
    },
    {
      term: 'Assets',
      detail: 'All 3D assets are original or CC0; licences will be listed here.',
    },
    {
      term: 'Built with',
      detail: 'React, TypeScript and Vite. Typeset in Fraunces, Inter and JetBrains Mono.',
    },
  ],
} as const;
