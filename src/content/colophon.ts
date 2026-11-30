/**
 * Sources and image credits (Phase 6; "The Living Archive", Phase 8D.1D): the colophon that
 * closes the epilogue. It gathers the cultural sources behind the story, the eight
 * documentary photographs with their full credits, what the original artwork is (and is
 * not), and how the site was built.
 *
 * Every source below is one the story's content files cite (story.ts, heritage.ts,
 * perakHeritage.ts, kualaLumpurHeritage.ts, photographs.ts). The photographs keep their
 * complete credit beside each appearance; these entries add to that, never replace it.
 *
 * Owner-dependent details (the public author name, a portfolio URL, a contact method and
 * a code licence) are not set yet, so nothing here names or links them.
 */
import {
  kualaLumpurKampungBaru,
  kualaLumpurSkyline2023,
  penangFiveFootWay,
  penangLimJetty,
  penangShophouses,
  penangStreetJunction,
  perakGuaKajang,
  perakLenggongAerial,
  type Photograph,
} from './photographs.ts';

/** The colophon's id: the target of the footer's "Sources and image credits" link. */
export const COLOPHON_ID = 'colophon';

/**
 * The archive's three parts, each a target of its index (Phase 8D.1D): their ids, in
 * order, are the colophon's own, followed by the part.
 */
export const ARCHIVE_PARTS = ['sources', 'photography', 'creation'] as const;
export type ArchivePart = (typeof ARCHIVE_PARTS)[number];
export const archivePartId = (part: ArchivePart) => `${COLOPHON_ID}-${part}`;

/**
 * A cultural source, split into its parts so the colophon can set them apart (the title
 * as the link, then the author or body, the journal and the date). `citation()` joins
 * them back into the complete citation.
 */
export interface ColophonSource {
  /** The author(s) or the publishing body, as cited. */
  by?: string;
  /** The title as cited: a work's title (quoted) or a document's name. */
  title: string;
  /** Whether the title is a quoted title (an article or a page) rather than a document's name. */
  quoted?: boolean;
  /** The journal it appeared in. */
  in?: string;
  /** The publication year or date, where known. */
  date?: string;
  href: string;
}

/** The complete citation as one line, e.g. 'H. M. Goh et al., “…”, Antiquity (2020)'. */
export const citation = ({ by, title, quoted, in: journal, date }: ColophonSource) =>
  [by, quoted ? `“${title}”` : title, journal].filter(Boolean).join(', ') +
  (date ? ` (${date})` : '');

export interface SourceGroup {
  place: string;
  sources: readonly ColophonSource[];
}

/**
 * A photograph's credit. Where it is shown (the opening, its chapter, the epilogue) is not
 * written here but read from where the story places it (Colophon.tsx, photoUsage), so it
 * cannot drift from the story (Phase 8D.1D).
 */
export interface PhotoCredit {
  photo: Photograph;
}

/** The credit entry's id for a photograph (distinct from its figures' ids). */
export const creditId = (photo: Photograph) => `credit-${photo.id}`;

const sourceGroups: readonly SourceGroup[] = [
  {
    place: 'Penang',
    sources: [
      {
        by: 'George Town World Heritage Incorporated',
        title: 'The George Town UNESCO World Heritage Site',
        quoted: true,
        href: 'https://gtwhi.com.my/about-us/george-town-unesco-world-heritage-site/',
      },
      {
        by: 'George Town World Heritage Incorporated',
        title: 'People',
        quoted: true,
        href: 'https://gtwhi.com.my/our-work/people/',
      },
      {
        by: 'George Town World Heritage Incorporated',
        title: 'Shophouses',
        quoted: true,
        href: 'https://gtwhi.com.my/our-work/shophouses/',
      },
      {
        title: 'Special Area Plan, George Town, Historic Cities of the Straits of Malacca',
        date: '2016',
        href: 'https://gtwhi.com.my/ms/wp-content/uploads/2024/09/Special-Area-Plan_WHSGT_20160109.pdf',
      },
    ],
  },
  {
    place: 'Perak',
    sources: [
      {
        by: 'UNESCO World Heritage Centre',
        title: 'Archaeological Heritage of the Lenggong Valley',
        quoted: true,
        href: 'https://whc.unesco.org/en/list/1396/',
      },
      {
        by: 'UNESCO World Heritage Committee',
        title: 'decision 36 COM 8B.25',
        date: '2012',
        href: 'https://whc.unesco.org/en/decisions/4796',
      },
      {
        title: 'Nomination dossier, Archaeological Heritage of the Lenggong Valley',
        href: 'https://whc.unesco.org/uploads/nominations/1396.pdf',
      },
      {
        by: 'Department of National Heritage Malaysia',
        title: 'Archaeological Heritage of Lenggong Valley',
        quoted: true,
        href: 'https://www.heritage.gov.my/en/warisan-arkeologi-lembah-lenggong-perak.html',
      },
      {
        by: 'Department of National Heritage Malaysia',
        title: 'Gua Kajang, Gua Ngaum, Gua Asar, Gua Teluk Kelawar',
        quoted: true,
        href: 'https://www.heritage.gov.my/ms/component/content/article/arkeologi-penyelidikan-arkeologi-di-malaysia-lembah-warisan-lenggong-perak-gua-kajang-gua-ngaum-gua-asar-gua-teluk-kelawar.html?Itemid=982&catid=17',
      },
      {
        by: 'H. M. Goh et al.',
        title: 'The Palaeolithic stone assemblage of Kota Tampan, West Malaysia',
        quoted: true,
        in: 'Antiquity',
        date: '2020',
        href: 'https://doi.org/10.15184/aqy.2020.158',
      },
      {
        by: 'H. M. Goh and M. Saidin',
        title:
          'The prehistoric human presence in Gua Kajang: ancient lifeways in the Malay Peninsula',
        quoted: true,
        in: 'Journal of the Malaysian Branch of the Royal Asiatic Society',
        date: '2018',
        href: 'https://doi.org/10.1353/ras.2018.0015',
      },
    ],
  },
  {
    place: 'Kuala Lumpur',
    sources: [
      {
        by: 'S. R. Ju, S. Omar and Y. E. Ko',
        title: 'Modernization of the Vernacular Malay House in Kampong Bharu, Kuala Lumpur',
        quoted: true,
        in: 'JAABE',
        date: '2012',
        href: 'https://doi.org/10.3130/jaabe.11.95',
      },
      {
        by: 'R. Ahmad, A. S. Azmi, R. Roslan and N. Z. Harun',
        title:
          'Balancing tradition and development: preserving the skyline of Kampung Baru Urban Village, Kuala Lumpur',
        quoted: true,
        in: 'Built Environment Journal',
        date: '2026',
        href: 'https://ir.uitm.edu.my/id/eprint/146209/',
      },
      {
        by: 'Prasarana Malaysia',
        title: 'Timeless and Enduring: The Unique Charm of Kampung Baru',
        quoted: true,
        href: 'https://www.prasarana.com.my/mobiliti/timeless-and-enduring-the-unique-charm-of-kampung-baru/',
      },
      {
        by: 'The Star',
        title: 'Redevelopment must honour Kg Baru’s Malay heritage',
        quoted: true,
        date: '19 September 2025',
        href: 'https://www.thestar.com.my/news/nation/2025/09/19/redevelopment-must-honour-kg-barus-malay-heritage',
      },
    ],
  },
];

/** The eight photographs in story order, then the epilogue's own. */
const photoCredits: readonly PhotoCredit[] = [
  { photo: penangShophouses },
  { photo: penangFiveFootWay },
  { photo: penangLimJetty },
  { photo: perakLenggongAerial },
  { photo: perakGuaKajang },
  { photo: kualaLumpurKampungBaru },
  { photo: kualaLumpurSkyline2023 },
  { photo: penangStreetJunction },
];

export const colophon = {
  eyebrow: 'Colophon',
  /** The archive's display title, above its explicit heading (Phase 8D.1D). */
  title: ['The Living', 'Archive.'],
  heading: 'Sources and Image Credits',
  motto: 'Behind every thread, a story.',
  intro:
    'The heritage bodies and published research behind each chapter, the documentary photographs that show its places, and a note on the original digital artwork that interprets them.',
  sources: {
    heading: 'Cultural Sources',
    title: 'The knowledge behind the journey.',
    note: 'The histories in this volume are drawn from heritage bodies and published research. Each discovery also lists the sources it draws on.',
    groups: sourceGroups,
  },
  photography: {
    heading: 'Documentary Photography',
    title: 'Eight photographs. Three places.',
    note: 'Eight photographs of real places, each used under its own licence and credited in full where it appears.',
    credits: photoCredits,
  },
  creation: {
    heading: 'Art & Creation',
    title: 'The making of LANDWOVEN.',
    /**
     * The three strands the volume is woven from, each restating what this colophon
     * records (the sources above, the photographs above, the artwork below).
     */
    strands: [
      { term: 'Cultural research', detail: 'Heritage bodies and published research.' },
      {
        term: 'Documentary photography',
        detail: 'Eight real photographs, each under its own licence.',
      },
      { term: 'Original artwork', detail: 'Three stylised 3D environments and the gold thread.' },
    ],
  },
  artwork: {
    heading: 'Original digital artwork',
    body: [
      'The three 3D environments and the gold-thread artwork are original work made for LANDWOVEN. They are stylised artistic interpretations, not surveyed or historically exact reconstructions of any building, site or find.',
      'The documentary photographs are real photographs by the photographers named above, used under their own licences.',
    ],
  },
  development: {
    heading: 'Design and development',
    body: [
      'Built with React and TypeScript and bundled with Vite. The 3D scenes are drawn with three.js through React Three Fiber, and GSAP ScrollTrigger follows the scroll. Type is set in Fraunces, Inter and JetBrains Mono, self-hosted from Fontsource under the SIL Open Font License.',
      'Each library and typeface is used under its own licence.',
    ],
  },
  project: {
    heading: 'Project Information',
    body: [
      'LANDWOVEN is an independent digital heritage project. Volume 01, Threads of the Peninsula, follows Penang, Perak and Kuala Lumpur.',
      'It is not affiliated with or endorsed by UNESCO, the heritage bodies and researchers cited, or the photographers credited.',
    ],
  },
} as const;
