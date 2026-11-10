/**
 * Volume 01 story content (Phase 1 Step 7; Penang finalised in Phase 3; Perak aligned
 * with the Lenggong Valley in Phase 4, still provisional).
 *
 * Editorial copy that follows the beats in PROJECT_PLAN.md §3, factual but brief.
 * Chapters still marked `provisional` show the development note; their final text and
 * sources arrive with their own phase. Chapter identity (number, place, title) stays in
 * volume01.ts.
 */
import type { ChapterId } from '../styles/tokens.ts';
import { HERITAGE_INTRO, penangFeatures, type FeatureSet } from './heritage.ts';
import { PERAK_DISCOVERY_INTRO, perakDiscoveries } from './perakHeritage.ts';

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
  /**
   * Optional sourced heritage features, shown after the chapter opening (heritage.ts,
   * perakHeritage.ts).
   */
  features?: FeatureSet;
  /** True while the chapter's scene and story are still in development (shows the note). */
  provisional?: boolean;
}

export const PROVISIONAL_NOTE =
  'Provisional text. The 3D scene and final story for this chapter are in development.';

export const hero = {
  lede: [
    'A scroll-driven journey along one gold thread, through three places on the Malay Peninsula: an island port, an ancient valley of forest and limestone, and a city at a river confluence.',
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
    features: { intro: HERITAGE_INTRO, items: penangFeatures },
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
  /*
   * Perak sources: UNESCO World Heritage Committee decision 36 COM 8B.25 (2012),
   * Statement of Outstanding Universal Value (https://whc.unesco.org/en/decisions/4796),
   * also on the property page (https://whc.unesco.org/en/list/1396/), for the 2012
   * inscription, the 1.83-million-year span, the workshops at Bukit Bunuh and Kota Tampan,
   * the Bukit Kepala Gajah caves, Perak Man and the sites' management; Department of National Heritage Malaysia,
   * "Warisan Arkeologi Lembah Lenggong, Perak"
   * (https://www.heritage.gov.my/en/warisan-arkeologi-lembah-lenggong-perak.html) for the
   * Palaeolithic-to-Metal sequence and Perak Man at about 10,000 years; the nomination
   * dossier (https://whc.unesco.org/uploads/nominations/1396.pdf) for the granite ranges.
   * Beat 03 is marked as lying beyond the landscape shown in the scene.
   */
  perak: {
    provisional: true,
    features: { intro: PERAK_DISCOVERY_INTRO, items: perakDiscoveries },
    lede: [
      'In the Lenggong Valley, the Perak River runs between forested granite ranges and steep-walled limestone hills. Along it, open-air and cave sites hold traces of early people across an immense span of time.',
    ],
    beats: [
      {
        id: 'perak-deep-time',
        eyebrow: 'Beat 01',
        heading: 'A valley through time',
        body: [
          'UNESCO dates the earliest evidence here to about 1.83 million years ago. The record continues through the Palaeolithic, Neolithic and Metal ages, one of the longest of early human activity found in a single place.',
        ],
      },
      {
        id: 'perak-stone-tools',
        eyebrow: 'Beat 02',
        heading: 'Traces in stone',
        body: [
          'Stone-tool workshops lie on the shores of an ancient lake and on old river gravels. UNESCO describes hand axes from Bukit Bunuh, made by early hominins, as among the oldest found outside Africa, and a workshop at Kota Tampan as abandoned after the Toba eruption, about 70,000 years ago.',
        ],
      },
      {
        id: 'perak-caves',
        eyebrow: 'Beat 03 · Beyond this view',
        heading: 'Beneath the limestone',
        body: [
          'In the limestone hill of Bukit Kepala Gajah, three caves have revealed prehistoric burials. In one of them, Gua Gunung Runtuh, lay Perak Man: about 10,000 years old, South-East Asia’s oldest and most complete human skeleton.',
        ],
      },
      {
        id: 'perak-heritage',
        eyebrow: 'Beat 04',
        heading: 'A landscape of memory',
        body: [
          'In 2012, UNESCO inscribed the Archaeological Heritage of the Lenggong Valley on the World Heritage List, recognising its long record of early human activity in South-East Asia. Its sites are managed by the Lenggong District Council with the Department of National Heritage.',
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
