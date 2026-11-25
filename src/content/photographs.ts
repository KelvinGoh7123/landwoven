/**
 * Documentary photographs (Phase 6): eight approved, licensed photographs (six openly
 * licensed since Phase 6, one under the Pexels Licence since Phase 8C.2.3 and, since
 * Phase 8C.2.4B, Lim Jetty under CC BY-SA 4.0), shown as
 * plain HTML figures beside the 3D story (never on the WebGL canvas). Each one is cropped
 * and resized from its original; the records below and ASSETS_LICENSES.md carry the full
 * attribution, and every figure credits its photographer, source and licence visibly.
 *
 * The images are local, Vite-managed WebP files (src/assets/photos/), so their URLs follow
 * the /landwoven/ base path; a photograph may also offer AVIF (`avifSrcSet`, Phase 8C.2.3)
 * and a separately cropped export for narrow screens (`narrow`, Phase 8C.2.4B). Widths are
 * listed in `srcSet`; `width` and `height` give the intrinsic ratio of the crop so the page
 * reserves the space before an image loads.
 */
import kualaLumpur480 from '../assets/photos/kuala-lumpur/kuala-lumpur-kampung-baru-480.webp';
import kualaLumpur800 from '../assets/photos/kuala-lumpur/kuala-lumpur-kampung-baru-800.webp';
import kualaLumpur1200 from '../assets/photos/kuala-lumpur/kuala-lumpur-kampung-baru-1200.webp';
import klSkyline480 from '../assets/photos/kuala-lumpur/kuala-lumpur-skyline-2023-480.webp';
import klSkyline800 from '../assets/photos/kuala-lumpur/kuala-lumpur-skyline-2023-800.webp';
import klSkyline1200 from '../assets/photos/kuala-lumpur/kuala-lumpur-skyline-2023-1200.webp';
import klSkyline1600 from '../assets/photos/kuala-lumpur/kuala-lumpur-skyline-2023-1600.webp';
import klSkyline2000 from '../assets/photos/kuala-lumpur/kuala-lumpur-skyline-2023-2000.webp';
import klSkyline480Avif from '../assets/photos/kuala-lumpur/kuala-lumpur-skyline-2023-480.avif';
import klSkyline800Avif from '../assets/photos/kuala-lumpur/kuala-lumpur-skyline-2023-800.avif';
import klSkyline1200Avif from '../assets/photos/kuala-lumpur/kuala-lumpur-skyline-2023-1200.avif';
import klSkyline1600Avif from '../assets/photos/kuala-lumpur/kuala-lumpur-skyline-2023-1600.avif';
import klSkyline2000Avif from '../assets/photos/kuala-lumpur/kuala-lumpur-skyline-2023-2000.avif';
import klSkyline2400Avif from '../assets/photos/kuala-lumpur/kuala-lumpur-skyline-2023-2400.avif';
import klSkylineNarrow480 from '../assets/photos/kuala-lumpur/kuala-lumpur-skyline-2023-narrow-480.webp';
import klSkylineNarrow800 from '../assets/photos/kuala-lumpur/kuala-lumpur-skyline-2023-narrow-800.webp';
import klSkylineNarrow1200 from '../assets/photos/kuala-lumpur/kuala-lumpur-skyline-2023-narrow-1200.webp';
import klSkylineNarrow480Avif from '../assets/photos/kuala-lumpur/kuala-lumpur-skyline-2023-narrow-480.avif';
import klSkylineNarrow800Avif from '../assets/photos/kuala-lumpur/kuala-lumpur-skyline-2023-narrow-800.avif';
import klSkylineNarrow1200Avif from '../assets/photos/kuala-lumpur/kuala-lumpur-skyline-2023-narrow-1200.avif';
import fiveFootWay480 from '../assets/photos/penang/penang-five-foot-way-480.webp';
import fiveFootWay800 from '../assets/photos/penang/penang-five-foot-way-800.webp';
import limJetty480 from '../assets/photos/penang/penang-lim-jetty-480.webp';
import limJetty800 from '../assets/photos/penang/penang-lim-jetty-800.webp';
import limJetty1200 from '../assets/photos/penang/penang-lim-jetty-1200.webp';
import limJetty480Avif from '../assets/photos/penang/penang-lim-jetty-480.avif';
import limJetty800Avif from '../assets/photos/penang/penang-lim-jetty-800.avif';
import limJetty1200Avif from '../assets/photos/penang/penang-lim-jetty-1200.avif';
import limJettyNarrow480 from '../assets/photos/penang/penang-lim-jetty-narrow-480.webp';
import limJettyNarrow800 from '../assets/photos/penang/penang-lim-jetty-narrow-800.webp';
import limJettyNarrow1200 from '../assets/photos/penang/penang-lim-jetty-narrow-1200.webp';
import limJettyNarrow480Avif from '../assets/photos/penang/penang-lim-jetty-narrow-480.avif';
import limJettyNarrow800Avif from '../assets/photos/penang/penang-lim-jetty-narrow-800.avif';
import limJettyNarrow1200Avif from '../assets/photos/penang/penang-lim-jetty-narrow-1200.avif';
import shophouses480 from '../assets/photos/penang/penang-shophouses-480.webp';
import shophouses800 from '../assets/photos/penang/penang-shophouses-800.webp';
import shophouses1200 from '../assets/photos/penang/penang-shophouses-1200.webp';
import shophouses1600 from '../assets/photos/penang/penang-shophouses-1600.webp';
import shophouses2000 from '../assets/photos/penang/penang-shophouses-2000.webp';
import shophouses480Avif from '../assets/photos/penang/penang-shophouses-480.avif';
import shophouses800Avif from '../assets/photos/penang/penang-shophouses-800.avif';
import shophouses1200Avif from '../assets/photos/penang/penang-shophouses-1200.avif';
import shophouses1600Avif from '../assets/photos/penang/penang-shophouses-1600.avif';
import shophouses2000Avif from '../assets/photos/penang/penang-shophouses-2000.avif';
import shophouses2400Avif from '../assets/photos/penang/penang-shophouses-2400.avif';
import shophousesNarrow480 from '../assets/photos/penang/penang-shophouses-narrow-480.webp';
import shophousesNarrow800 from '../assets/photos/penang/penang-shophouses-narrow-800.webp';
import shophousesNarrow1200 from '../assets/photos/penang/penang-shophouses-narrow-1200.webp';
import shophousesNarrow480Avif from '../assets/photos/penang/penang-shophouses-narrow-480.avif';
import shophousesNarrow800Avif from '../assets/photos/penang/penang-shophouses-narrow-800.avif';
import shophousesNarrow1200Avif from '../assets/photos/penang/penang-shophouses-narrow-1200.avif';
import streetJunction480 from '../assets/photos/penang/penang-street-junction-480.webp';
import streetJunction800 from '../assets/photos/penang/penang-street-junction-800.webp';
import streetJunction1200 from '../assets/photos/penang/penang-street-junction-1200.webp';
import guaKajang480 from '../assets/photos/perak/perak-gua-kajang-480.webp';
import guaKajang800 from '../assets/photos/perak/perak-gua-kajang-800.webp';
import guaKajang1200 from '../assets/photos/perak/perak-gua-kajang-1200.webp';
import lenggong480 from '../assets/photos/perak/perak-lenggong-aerial-480.webp';
import lenggong800 from '../assets/photos/perak/perak-lenggong-aerial-800.webp';
import lenggong1200 from '../assets/photos/perak/perak-lenggong-aerial-1200.webp';
import lenggong1600 from '../assets/photos/perak/perak-lenggong-aerial-1600.webp';
import lenggong2400 from '../assets/photos/perak/perak-lenggong-aerial-2400.webp';
import lenggong480Avif from '../assets/photos/perak/perak-lenggong-aerial-480.avif';
import lenggong800Avif from '../assets/photos/perak/perak-lenggong-aerial-800.avif';
import lenggong1200Avif from '../assets/photos/perak/perak-lenggong-aerial-1200.avif';
import lenggong1600Avif from '../assets/photos/perak/perak-lenggong-aerial-1600.avif';
import lenggong2400Avif from '../assets/photos/perak/perak-lenggong-aerial-2400.avif';

export interface PhotoLicence {
  /** Short name as shown to the visitor, e.g. "CC BY 4.0". */
  name: string;
  /** The licence deed (or public-domain dedication). */
  url: string;
}

export interface Photograph {
  id: string;
  /** Fallback source (the middle width). */
  src: string;
  /** Every available width, as an HTML srcset (WebP). */
  srcSet: string;
  /**
   * The same widths in AVIF, preferred where the browser supports it (Phase 8C.2.3); the
   * WebP `srcSet` is the fallback. Only on photographs exported in both formats.
   */
  avifSrcSet?: string;
  /**
   * Phase 8C.2.4B: a separately cropped export of the same photograph for narrow screens
   * (below 64rem), where the wide crop would be a thin strip: the browser loads only the
   * crop its screen shows (PhotoSources.tsx), and the frame takes its ratio there.
   */
  narrow?: NarrowCrop;
  /** Intrinsic size of the fallback source; fixes the aspect ratio before load. */
  width: number;
  height: number;
  /** Describes what the image shows; complements the caption rather than repeating it. */
  alt: string;
  /**
   * Its exhibition plate number (Phase 6G), shown beside the photograph and on its credit:
   * the chapter number and the plate's order in it (`01·1`), or `E·n` for a photograph
   * shown only in the epilogue. A photograph shown again as an epilogue memory keeps this
   * number and is also numbered there by its place in the epilogue (Epilogue.tsx).
   */
  plate: string;
  /** Visible caption: the photograph's title on its plate. */
  caption: string;
  /**
   * Optional historical context, shown beneath the caption on the chapter plate (not on
   * an epilogue memory, which has its own `memoryCaption`).
   */
  context?: string;
  /**
   * Shorter, self-contained caption for the epilogue memory, where the chapter's context
   * (and any comparison the chapter caption draws) is absent. Defaults to `caption`.
   */
  memoryCaption?: string;
  /**
   * Title of the original work as shown to the visitor: the source's title, or a cleaned
   * display form of it (ASSETS_LICENSES.md keeps the original file title).
   */
  title: string;
  /** The credit exactly as the photographer or source asks for it. */
  credit: string;
  /** The original's page. */
  sourceUrl: string;
  /** Where the source page is, as shown to the visitor, e.g. "Wikimedia Commons". */
  sourceName: string;
  licence: PhotoLicence;
  /** What was changed from the original, as shown to the visitor. */
  changes: string;
  /**
   * The licence of this adapted image, when it must differ from "the same as the
   * original" in what the visitor is told (ShareAlike).
   */
  adaptationLicence?: PhotoLicence;
}

/** A narrow-screen crop of a photograph (Photograph.narrow). */
export interface NarrowCrop {
  srcSet: string;
  avifSrcSet?: string;
  /** Its intrinsic size, which sets the frame's ratio on narrow screens. */
  width: number;
  height: number;
}

const srcSet = (sources: Readonly<Record<number, string>>) =>
  Object.entries(sources)
    .map(([width, url]) => `${url} ${width}w`)
    .join(', ');

/**
 * P1: the Penang cinematic documentary plate (Phase 8C.2.4B; until then a smaller plate
 * after the chapter opening), before Beat 02 "Shop below, home above". The photographer's
 * own description places it on Lebuh Armenian (Armenian Street); taken 15 January 2020.
 * Two honest crops of the original, exported separately so a screen loads only the one it
 * shows: on desktop the full width of the three shophouses, from the roof tiles to the
 * ground-floor openings (it stops just above a parked car); on phones and tablets 4:3 on
 * the two left-hand houses. Nothing is removed from the photograph.
 */
export const penangShophouses: Photograph = {
  id: 'photo-penang-shophouses',
  plate: '01·1',
  src: shophouses1600,
  srcSet: srcSet({
    480: shophouses480,
    800: shophouses800,
    1200: shophouses1200,
    1600: shophouses1600,
    2000: shophouses2000,
  }),
  avifSrcSet: srcSet({
    480: shophouses480Avif,
    800: shophouses800Avif,
    1200: shophouses1200Avif,
    1600: shophouses1600Avif,
    2000: shophouses2000Avif,
    2400: shophouses2400Avif,
  }),
  narrow: {
    srcSet: srcSet({
      480: shophousesNarrow480,
      800: shophousesNarrow800,
      1200: shophousesNarrow1200,
    }),
    avifSrcSet: srcSet({
      480: shophousesNarrow480Avif,
      800: shophousesNarrow800Avif,
      1200: shophousesNarrow1200Avif,
    }),
    width: 1200,
    height: 900,
  },
  width: 1600,
  height: 757,
  alt: 'Adjoining two-storey shophouses in bright morning sun: rows of louvred timber shutters and pierced green vents on the upper floors, lime-washed walls and arched openings at street level, and red lanterns strung across the façades.',
  caption: 'Shophouses on Armenian Street, George Town, Penang, January 2020.',
  title: 'Penang.Shophouse (VI)',
  credit: 'Supanut Arunoprayote',
  sourceUrl: 'https://commons.wikimedia.org/wiki/File:Penang.Shophouse_(VI).jpg',
  sourceName: 'Wikimedia Commons',
  licence: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  changes: 'Cropped and resized.',
};

/**
 * P2: the Penang exhibit beside the beats (Phase 8A; until then inside the five-foot-way
 * discovery), with its "Look closer" details (story.ts).
 */
export const penangFiveFootWay: Photograph = {
  id: 'photo-penang-five-foot-way',
  plate: '01·2',
  src: fiveFootWay800,
  srcSet: srcSet({ 480: fiveFootWay480, 800: fiveFootWay800 }),
  width: 800,
  height: 1000,
  alt: 'A long covered walkway with a patterned tile floor runs under a series of arches, between tall carved timber doors on one side and square pillars on the street side.',
  caption: 'A five-foot way in George Town, Penang.',
  title: 'Five-foot way, George Town, Penang',
  credit: 'LeonardKong',
  sourceUrl: 'https://commons.wikimedia.org/wiki/File:Five_Foot_Way_in_George_Town_,_Penang.jpg',
  sourceName: 'Wikimedia Commons',
  licence: { name: 'CC BY 2.0', url: 'https://creativecommons.org/licenses/by/2.0/' },
  changes: 'Cropped and resized.',
};

/**
 * N2 (Phase 8C.2.4B): the Penang secondary exhibit beside Beat 03 "The clan jetties". The
 * source describes it as a drone photograph of Lim Jetty, taken in December 2023 (21
 * December); the caption says no more than that. CC BY-SA 4.0 (ShareAlike): this adapted
 * image is itself licensed under CC BY-SA 4.0; ShareAlike covers the adapted photograph
 * only. Two honest crops: 21:9 on desktop, 3:2 on the jetty walkway on phones and tablets.
 */
export const penangLimJetty: Photograph = {
  id: 'photo-penang-lim-jetty',
  plate: '01·3',
  src: limJetty800,
  srcSet: srcSet({ 480: limJetty480, 800: limJetty800, 1200: limJetty1200 }),
  avifSrcSet: srcSet({ 480: limJetty480Avif, 800: limJetty800Avif, 1200: limJetty1200Avif }),
  narrow: {
    srcSet: srcSet({ 480: limJettyNarrow480, 800: limJettyNarrow800, 1200: limJettyNarrow1200 }),
    avifSrcSet: srcSet({
      480: limJettyNarrow480Avif,
      800: limJettyNarrow800Avif,
      1200: limJettyNarrow1200Avif,
    }),
    width: 1200,
    height: 800,
  },
  width: 1200,
  height: 514,
  alt: 'Seen from the air, timber houses with red and grey corrugated roofs stand on stilts over dark water along a plank walkway, with small boats moored beside them, and the buildings and towers of the city rise behind under a blue sky.',
  caption: 'Lim Jetty, George Town, Penang, from the air, December 2023.',
  title: 'Lim Jetty in George Town, Penang',
  credit: 'HundenvonPenang',
  sourceUrl: 'https://commons.wikimedia.org/wiki/File:Lim_Jetty_in_George_Town,_Penang.jpg',
  sourceName: 'Wikimedia Commons',
  licence: { name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' },
  changes: 'Cropped and resized.',
  adaptationLicence: {
    name: 'CC BY-SA 4.0',
    url: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
};

/**
 * K2 (Phase 8C.2.3): the Perak landscape, the chapter's cinematic documentary reveal after
 * the valley-floor view (story.ts `reveal`, CinematicDocumentaryPlate.tsx), and since Phase
 * 8C.2.6 the Perak epilogue memory, E·2 (its 4:3 centre, the same files). Pexels Licence
 * (not Creative Commons): free use and modification, attribution not required (credited
 * anyway); see ASSETS_LICENSES.md for its restrictions. The location is the photographer's
 * statement; the lake is not named (unverified), and the hills are not called limestone:
 * the photograph shows a lake, a causeway road, forested hills and distant ranges.
 */
export const perakLenggongAerial: Photograph = {
  id: 'photo-perak-lenggong-aerial',
  plate: '02·1',
  src: lenggong1600,
  srcSet: srcSet({
    480: lenggong480,
    800: lenggong800,
    1200: lenggong1200,
    1600: lenggong1600,
    2400: lenggong2400,
  }),
  avifSrcSet: srcSet({
    480: lenggong480Avif,
    800: lenggong800Avif,
    1200: lenggong1200Avif,
    1600: lenggong1600Avif,
    2400: lenggong2400Avif,
  }),
  width: 1600,
  height: 900,
  alt: 'Seen from the air, a road on a narrow causeway curves across still, dark water past a small island of red-roofed buildings, towards forested lowland, with forested hills and hazy mountain ranges under a grey sky beyond.',
  caption: 'Lenggong, Perak, from the air. A causeway crosses the water beneath forested hills.',
  title: 'Aerial View of Lenggong, Perak, Malaysia Landscape',
  credit: 'Kz Chai',
  sourceUrl:
    'https://www.pexels.com/photo/aerial-view-of-lenggong-perak-malaysia-landscape-34087031/',
  sourceName: 'Pexels',
  licence: { name: 'Pexels Licence', url: 'https://www.pexels.com/license/' },
  changes: 'Resized.',
};

/**
 * K1: the Perak main plate, beside Beat 03 (and the Perak epilogue memory until Phase
 * 8C.2.6, whose short `memoryCaption` is kept with the record). It shows Gua
 * Kajang, not Gua Gunung Runtuh. Department of National Heritage Malaysia, "Gua Kajang, Gua
 * Ngaum, Gua Asar, Gua Teluk Kelawar": a cave in the Bukit Kepala Gajah limestone massif,
 * the site of Malaysia's first cave excavation (1917), with prehistoric burials; H. M. Goh
 * and M. Saidin, JMBRAS 91 (2018), for its two human burials. The source page titles the
 * photograph a rock shelter; the captions follow the heritage sources and call it a cave.
 */
export const perakGuaKajang: Photograph = {
  id: 'photo-perak-gua-kajang',
  // 02·2 since Phase 8C.2.3: the landscape (02·1) now comes first in the chapter.
  plate: '02·2',
  src: guaKajang800,
  srcSet: srcSet({ 480: guaKajang480, 800: guaKajang800, 1200: guaKajang1200 }),
  width: 800,
  height: 600,
  alt: 'Pale, weathered columns of limestone frame a dark passage into the rock, with a glimpse of green forest through a gap.',
  caption: 'Gua Kajang, Lenggong Valley, Perak.',
  context:
    'A limestone cave first excavated in 1917, where prehistoric burials have been found. Perak Man came from a different cave, Gua Gunung Runtuh.',
  memoryCaption: 'Gua Kajang, a prehistoric limestone cave site in the Lenggong Valley, Perak.',
  title: 'Gua kajang limestone rock shelter',
  credit: 'Alagappan Ramanathan (distributed via imaggeo.egu.eu)',
  sourceUrl: 'https://imaggeo.egu.eu/view/17327/',
  sourceName: 'Imaggeo',
  licence: { name: 'CC BY 3.0', url: 'https://creativecommons.org/licenses/by/3.0/' },
  changes: 'Cropped, resized and slightly brightened.',
};

/**
 * A: the Kuala Lumpur main plate. CC BY-SA 4.0 (ShareAlike): this adapted image is itself
 * licensed under CC BY-SA 4.0. ShareAlike covers the adapted photograph only.
 */
export const kualaLumpurKampungBaru: Photograph = {
  id: 'photo-kuala-lumpur-kampung-baru',
  plate: '03·1',
  src: kualaLumpur800,
  srcSet: srcSet({ 480: kualaLumpur480, 800: kualaLumpur800, 1200: kualaLumpur1200 }),
  width: 800,
  height: 600,
  alt: 'A raised timber Malay house with turquoise trim, lattice panels and a rusted corrugated roof, with a cylindrical high-rise tower and the KL Tower rising behind it under a pale sky.',
  caption: 'Kampung Baru, Kuala Lumpur · September 2010',
  title: 'Kampung Baru, Kuala Lumpur, 2010',
  credit: 'Elisa.rolle',
  sourceUrl: 'https://commons.wikimedia.org/wiki/File:Kampung_Baru,_Kuala_Lumpur,_2010.jpg',
  sourceName: 'Wikimedia Commons',
  licence: { name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' },
  changes: 'Cropped and resized.',
  adaptationLicence: {
    name: 'CC BY-SA 4.0',
    url: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
};

/**
 * E1: the Penang epilogue memory (only there). CC BY-SA 2.0 (ShareAlike): this adapted
 * image is itself licensed under CC BY-SA 2.0.
 */
export const penangStreetJunction: Photograph = {
  id: 'photo-penang-street-junction',
  plate: 'E·1',
  src: streetJunction800,
  srcSet: srcSet({ 480: streetJunction480, 800: streetJunction800, 1200: streetJunction1200 }),
  width: 800,
  height: 600,
  alt: 'A quiet street of shophouses runs into the distance under a pale morning sky: a three-storey white shophouse with arched timber shutters on the right, shopfronts, potted bougainvillea and a tall palm on the left, and a few people and motorcycles far down the road.',
  caption: 'Penang Street at China Street, George Town, December 2015.',
  title: 'Early morning streets of Penang Malaysia-03 (24285319811)',
  credit: 'Sheba_Also',
  sourceUrl:
    'https://commons.wikimedia.org/wiki/File:Early_morning_streets_of_Penang_Malaysia-03_(24285319811).jpg',
  sourceName: 'Wikimedia Commons',
  licence: { name: 'CC BY-SA 2.0', url: 'https://creativecommons.org/licenses/by-sa/2.0/' },
  changes: 'Black border removed by cropping; resized.',
  adaptationLicence: {
    name: 'CC BY-SA 2.0',
    url: 'https://creativecommons.org/licenses/by-sa/2.0/',
  },
};

/**
 * E2: Kuala Lumpur's cinematic documentary photograph, framed between "A rising skyline"
 * and "Between two worlds" (Phase 8C.2.5; the exhibit beside "A rising skyline" from
 * Phase 8A, and the epilogue memory, numbered E·3, until then). Re-exported in Phase
 * 8C.2.5 from the verified original as two crops: on desktop the full width at 2:1, from
 * the sky above the Petronas Towers' spires to the field in front of the houses; on phones
 * 4:3, both yellow houses with the towers behind them. Dedicated to the public domain
 * (CC0 1.0): no attribution is required, but it is credited like every other photograph.
 */
export const kualaLumpurSkyline2023: Photograph = {
  id: 'photo-kuala-lumpur-skyline-2023',
  plate: '03·2',
  src: klSkyline1600,
  srcSet: srcSet({
    480: klSkyline480,
    800: klSkyline800,
    1200: klSkyline1200,
    1600: klSkyline1600,
    2000: klSkyline2000,
  }),
  avifSrcSet: srcSet({
    480: klSkyline480Avif,
    800: klSkyline800Avif,
    1200: klSkyline1200Avif,
    1600: klSkyline1600Avif,
    2000: klSkyline2000Avif,
    2400: klSkyline2400Avif,
  }),
  narrow: {
    srcSet: srcSet({
      480: klSkylineNarrow480,
      800: klSkylineNarrow800,
      1200: klSkylineNarrow1200,
    }),
    avifSrcSet: srcSet({
      480: klSkylineNarrow480Avif,
      800: klSkylineNarrow800Avif,
      1200: klSkylineNarrow1200Avif,
    }),
    width: 1200,
    height: 900,
  },
  width: 1600,
  height: 800,
  alt: 'Low yellow houses with red-tiled roofs stand at the edge of an open grassy field, while the glass towers of the city centre, among them the twin spires of the Petronas Towers, rise close behind them under heavy grey clouds.',
  caption: 'Kampung Baru and Kuala Lumpur’s changing skyline, August 2023.',
  title: 'Kampung Baru, Kuala Lumpur 20230828 145020',
  credit: 'Wiki Farazi',
  sourceUrl:
    'https://commons.wikimedia.org/wiki/File:Kampung_Baru,_Kuala_Lumpur_20230828_145020.jpg',
  sourceName: 'Wikimedia Commons',
  licence: { name: 'CC0 1.0', url: 'https://creativecommons.org/publicdomain/zero/1.0/' },
  changes: 'Cropped and resized.',
};

/** Every photograph on the site, for the licence record and tests. */
export const photographs: readonly Photograph[] = [
  penangShophouses,
  penangFiveFootWay,
  penangLimJetty,
  perakLenggongAerial,
  perakGuaKajang,
  kualaLumpurKampungBaru,
  penangStreetJunction,
  kualaLumpurSkyline2023,
];
