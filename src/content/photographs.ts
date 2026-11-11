/**
 * Documentary photographs (Phase 6): four approved, openly licensed photographs, shown as
 * plain HTML figures beside the 3D story (never on the WebGL canvas). Each one is cropped
 * and resized from its original; the records below and ASSETS_LICENSES.md carry the full
 * attribution, and every figure credits its photographer, source and licence visibly.
 *
 * The images are local, Vite-managed WebP files (src/assets/photos/), so their URLs follow
 * the /landwoven/ base path. Widths are listed in `srcSet`; `width` and `height` give the
 * intrinsic ratio of the crop so the page reserves the space before an image loads.
 */
import kualaLumpur480 from '../assets/photos/kuala-lumpur/kuala-lumpur-kampung-baru-480.webp';
import kualaLumpur800 from '../assets/photos/kuala-lumpur/kuala-lumpur-kampung-baru-800.webp';
import kualaLumpur1200 from '../assets/photos/kuala-lumpur/kuala-lumpur-kampung-baru-1200.webp';
import fiveFootWay480 from '../assets/photos/penang/penang-five-foot-way-480.webp';
import fiveFootWay800 from '../assets/photos/penang/penang-five-foot-way-800.webp';
import shophouses480 from '../assets/photos/penang/penang-shophouses-480.webp';
import shophouses800 from '../assets/photos/penang/penang-shophouses-800.webp';
import shophouses1200 from '../assets/photos/penang/penang-shophouses-1200.webp';
import guaKajang480 from '../assets/photos/perak/perak-gua-kajang-480.webp';
import guaKajang800 from '../assets/photos/perak/perak-gua-kajang-800.webp';
import guaKajang1200 from '../assets/photos/perak/perak-gua-kajang-1200.webp';

export interface PhotoLicence {
  /** Short name as shown to the visitor, e.g. "CC BY 4.0". */
  name: string;
  /** The licence deed. */
  url: string;
}

export interface Photograph {
  id: string;
  /** Fallback source (the middle width). */
  src: string;
  /** Every available width, as an HTML srcset. */
  srcSet: string;
  /** Intrinsic size of the fallback source; fixes the aspect ratio before load. */
  width: number;
  height: number;
  /** Describes what the image shows; complements the caption rather than repeating it. */
  alt: string;
  /** Visible caption. */
  caption: string;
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

const srcSet = (sources: Readonly<Record<number, string>>) =>
  Object.entries(sources)
    .map(([width, url]) => `${url} ${width}w`)
    .join(', ');

/** P1: the Penang main plate. */
export const penangShophouses: Photograph = {
  id: 'photo-penang-shophouses',
  src: shophouses800,
  srcSet: srcSet({ 480: shophouses480, 800: shophouses800, 1200: shophouses1200 }),
  width: 800,
  height: 600,
  alt: 'A row of two-storey shophouses with louvred timber shutters on the upper floor, lime-washed walls and a covered walkway behind square pillars at street level, under a strung line of red lanterns.',
  caption: 'Shophouses in George Town, Penang.',
  title: 'Penang.Shophouse (VI)',
  credit: 'Supanut Arunoprayote',
  sourceUrl: 'https://commons.wikimedia.org/wiki/File:Penang.Shophouse_(VI).jpg',
  sourceName: 'Wikimedia Commons',
  licence: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  changes: 'Cropped and resized.',
};

/** P2: the photograph inside the Penang five-foot-way discovery. */
export const penangFiveFootWay: Photograph = {
  id: 'photo-penang-five-foot-way',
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

/** K1: the Perak main plate, beside Beat 03. It shows Gua Kajang, not Gua Gunung Runtuh. */
export const perakGuaKajang: Photograph = {
  id: 'photo-perak-gua-kajang',
  src: guaKajang800,
  srcSet: srcSet({ 480: guaKajang480, 800: guaKajang800, 1200: guaKajang1200 }),
  width: 800,
  height: 600,
  alt: 'Pale, weathered columns of limestone frame a dark passage into the rock, with a glimpse of green forest through a gap.',
  caption: 'Gua Kajang, a separate limestone rock shelter in the Lenggong Valley, Perak.',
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

/** Every photograph on the site, for the licence record and tests. */
export const photographs: readonly Photograph[] = [
  penangShophouses,
  penangFiveFootWay,
  perakGuaKajang,
  kualaLumpurKampungBaru,
];
