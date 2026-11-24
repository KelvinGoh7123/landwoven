/**
 * Volume 01 story content (Phase 1 Step 7; Penang finalised in Phase 3; Perak aligned
 * with the Lenggong Valley in Phase 4; Kuala Lumpur aligned with Kampung Baru in Phase 5).
 *
 * Editorial copy that follows the beats in PROJECT_PLAN.md §3, factual but brief.
 * Chapters still marked `provisional` show the development note; their final text and
 * sources arrive with their own phase. Chapter identity (number, place, title) stays in
 * volume01.ts.
 */
import type { ChapterId } from '../styles/tokens.ts';
import { HERITAGE_INTRO, penangFeatures, type FeatureSet } from './heritage.ts';
import { KL_DISCOVERY_INTRO, klDiscoveries } from './kualaLumpurHeritage.ts';
import { PERAK_DISCOVERY_INTRO, perakDiscoveries } from './perakHeritage.ts';
import {
  kualaLumpurKampungBaru,
  kualaLumpurSkyline2023,
  penangShophouses,
  penangStreetJunction,
  perakGuaKajang,
  type Photograph,
} from './photographs.ts';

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
   * perakHeritage.ts, kualaLumpurHeritage.ts).
   */
  features?: FeatureSet;
  /**
   * Optional documentary photograph (photographs.ts): shown after the chapter opening
   * (`after: 'lede'`), or beside the beat with the given id.
   */
  plate?: { photo: Photograph; after: 'lede' | (string & {}) };
  /**
   * Optional photograph for this place in the epilogue, so it is remembered through a
   * different image from the chapter's own; without one the epilogue reuses the plate's.
   */
  memoryPhoto?: Photograph;
  /** True while the chapter's scene and story are still in development (shows the note). */
  provisional?: boolean;
  /**
   * Phase 7B: a text-free camera passage after the opening plate (`#<chapter>-passage`,
   * layout.css `.chapter-passage`). It has height only while the camera travels, so
   * reduced motion, the low tier and the no-WebGL fallback add no scroll.
   * Phase 7D.1B: `{ before }` places a shorter landscape reveal among the beats instead,
   * just before the beat with that id (`.chapter-passage--reveal`).
   */
  passage?: boolean | { before: string };
}

export const PROVISIONAL_NOTE =
  'Provisional text. The 3D scene and final story for this chapter are in development.';

export const hero = {
  lede: [
    'Follow one gold thread through three places on the Malay Peninsula: an island port, an ancient valley of forest and limestone, and a Malay village among a capital’s towers.',
  ] as RichText,
  cta: 'Explore the Stories',
} as const;

export const chapterContent: Record<ChapterId, ChapterContent> = {
  /*
   * Penang sources: George Town World Heritage Incorporated, "Shophouses"
   * (https://gtwhi.com.my/our-work/shophouses/) for the 2008 inscription and the shophouse
   * row; George Town World Heritage Incorporated, "People"
   * (https://gtwhi.com.my/our-work/people/) for the traders from Sumatra, the Malay
   * Peninsula, India and China and the many communities who settled; Special Area Plan,
   * George Town (2016), A4.2.17 for 1786, A4.7.6-A4.7.7 for the clan jetties and D5.10 for
   * lime wash. Beat 03 is marked as lying beyond the street shown in the scene.
   */
  penang: {
    passage: true,
    features: { intro: HERITAGE_INTRO, items: penangFeatures },
    plate: { photo: penangShophouses, after: 'lede' },
    memoryPhoto: penangStreetJunction,
    lede: [
      'George Town grew as a trading port on the Strait of Malacca, drawing traders from Sumatra, the Malay Peninsula, India and China. Its shophouse streets, clan jetties and lime-washed façades hold the memory of the many communities who settled here.',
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
   * dossier (https://whc.unesco.org/uploads/nominations/1396.pdf) for the granite ranges;
   * H. M. Goh et al., "The Palaeolithic stone assemblage of Kota Tampan, West Malaysia",
   * Antiquity 94 (2020), e25 (https://doi.org/10.15184/aqy.2020.158), for the tools sealed
   * beneath Toba ash and the site's still uncertain chronology. The abandonment after the
   * eruption is UNESCO's interpretation and is attributed to it, not stated as settled.
   * Beat 03 is marked as lying beyond the landscape shown in the scene.
   */
  perak: {
    // Phase 7D.1B: a short, text-free landscape reveal before Beat 03, while the camera
    // comes down to the valley floor (content/cameraPath.ts, PERAK_STATIONS).
    passage: { before: 'perak-caves' },
    features: { intro: PERAK_DISCOVERY_INTRO, items: perakDiscoveries },
    plate: { photo: perakGuaKajang, after: 'perak-caves' },
    lede: [
      'In the Lenggong Valley, the Perak River runs between forested granite ranges and steep-walled limestone hills. Along it, open-air and cave sites hold traces of early people across an immense span of time.',
    ],
    beats: [
      {
        id: 'perak-deep-time',
        eyebrow: 'Beat 01',
        heading: 'A valley through time',
        body: [
          'UNESCO dates the earliest evidence here to about 1.83 million years ago. The record continues through the Palaeolithic, Neolithic and Metal ages, one of the longest records of early human activity in a single place.',
        ],
      },
      {
        id: 'perak-stone-tools',
        eyebrow: 'Beat 02',
        heading: 'Traces in stone',
        body: [
          'Stone-tool workshops lie on the shores of an ancient lake and on old river gravels. UNESCO describes hand axes from Bukit Bunuh, made by early hominins, as among the oldest found outside Africa. At Kota Tampan, tools lay beneath ash from the Toba eruption; UNESCO links the workshop’s abandonment to that eruption, about 70,000 years ago, though researchers still debate the site’s dating.',
        ],
      },
      {
        id: 'perak-caves',
        eyebrow: 'Beat 03 · Beyond this view',
        heading: 'Beneath the limestone',
        body: [
          'In the limestone hill of Bukit Kepala Gajah, three caves have revealed prehistoric burials. In one of them, Gua Gunung Runtuh, lay Perak Man: about 10,000 years old, described by UNESCO as South-East Asia’s oldest and most complete human skeleton.',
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
  /*
   * Kuala Lumpur sources: S. R. Ju, S. Omar and Y. E. Ko, "Modernization of the Vernacular
   * Malay House in Kampong Bharu, Kuala Lumpur", JAABE 11(1), 2012
   * (https://doi.org/10.3130/jaabe.11.95), for the "new village" reserved for Malays, the
   * houses from the 1900s that still stand and their transformation between traditional and
   * modern forms; R. Ahmad, A. S. Azmi, R. Roslan and N. Z. Harun, "Balancing tradition and
   * development: preserving the skyline of Kampung Baru Urban Village, Kuala Lumpur", Built
   * Environment Journal 23(2), 2026 (https://ir.uitm.edu.my/id/eprint/146209/), for its
   * late-19th-century origin, its standing among the oldest surviving Malay urban villages,
   * the traditional-, balanced- and modern-dominant skylines and the "living" rather than
   * static heritage; Prasarana, "Timeless and Enduring: The Unique Charm of Kampung Baru"
   * (https://www.prasarana.com.my/mobiliti/timeless-and-enduring-the-unique-charm-of-kampung-baru/)
   * for the shaded lanes and the 1900 gazette as a Malay Agricultural Settlement (also given
   * in The Star, 19 September 2025, https://www.thestar.com.my/news/nation/2025/09/19/redevelopment-must-honour-kg-barus-malay-heritage).
   * The sources date the founding itself to 1897 or 1899, so the copy says "the turn of
   * the twentieth century" and names only the 1900 gazette. The house studies say the
   * houses were "built in the 1900s", which could mean a decade or a century, so the copy
   * calls them "older" houses and gives no date. The scene is a stylised interpretation:
   * its houses and towers are not identifiable buildings.
   */
  'kuala-lumpur': {
    passage: true,
    features: { intro: KL_DISCOVERY_INTRO, items: klDiscoveries },
    plate: { photo: kualaLumpurKampungBaru, after: 'lede' },
    memoryPhoto: kualaLumpurSkyline2023,
    lede: [
      'In the centre of Kuala Lumpur, Kampung Baru has been a Malay neighbourhood since the turn of the twentieth century. Its timber houses and tree-shaded lanes keep a village scale within sight of the city’s towers.',
    ],
    beats: [
      {
        id: 'kl-confluence',
        eyebrow: 'Beat 01',
        heading: 'A village in the city',
        body: [
          'Kampung Baru, the “new village”, was gazetted in 1900 as a Malay Agricultural Settlement: land reserved for Malays. Researchers count it among the oldest surviving Malay urban villages in a city that has grown up all around it.',
        ],
      },
      {
        id: 'kl-old-city',
        eyebrow: 'Beat 02',
        heading: 'Houses that change',
        body: [
          'Many of the neighbourhood’s older Malay houses still stand. Over time their roofs, walls and pillars have been altered and modernised, into forms that sit between the traditional and the modern.',
        ],
      },
      {
        id: 'kl-ascent',
        eyebrow: 'Beat 03',
        heading: 'A rising skyline',
        body: [
          'High-rise towers now ring the neighbourhood. On some streets the low village roofline still leads; on others, new development dominates and older houses become fragments of the view.',
        ],
      },
      {
        id: 'kl-two-worlds',
        eyebrow: 'Beat 04',
        heading: 'Between two worlds',
        body: [
          'Recent research describes Kampung Baru as a living cultural landscape rather than a static heritage site. What it keeps as it grows remains a question for its residents, its planners and the city.',
        ],
      },
    ],
  },
};

/**
 * The epilogue, "The Woven Memory" (Phase 6): one closing reflection, the three
 * remembered places (each chapter's documentary photograph), the tagline and the way
 * back to the beginning. The sources and image credits follow it (colophon.ts). The
 * reflection's facts are the chapters' own: the port's trading communities (GTWHI), the
 * valley's long record (UNESCO, Department of National Heritage) and Kampung Baru among
 * the towers (Ahmad et al. 2026).
 */
export const epilogue = {
  heading: 'Three places. One woven story.',
  body: [
    'A port where cultures met through trade, a valley that holds one of the longest records of early human activity, a Malay village that keeps its place among towers. Each has its own story; followed together, they form a single thread.',
  ] as RichText,
  tagline: 'Every Land Has a Story.',
  returnCta: 'Return to the Beginning',
} as const;

/**
 * A memory's plate number: E·1 to E·3 in story order. A photograph shown only here has
 * the same number as its own (photographs.ts); one shown again (Gua Kajang) keeps its
 * chapter number on its credit, beside this one.
 */
export const memoryPlate = (index: number) => `E·${index + 1}`;
