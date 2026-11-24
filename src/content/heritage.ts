/**
 * Penang heritage features (Phase 3 Step 3.4): three short, sourced explanations of the
 * shophouse features shown in the Penang street. Every statement is taken from the cited
 * sources; nothing here adds dates, quotations or meanings beyond them. The scene itself
 * is a stylised interpretation, not a reconstruction of any particular building.
 *
 * The explanations are plain DOM content, so they work without WebGL; the 3D highlight
 * (`highlight`) is decorative only.
 *
 * The types are shared by every chapter's feature set (Perak: perakHeritage.ts; Kuala
 * Lumpur: kualaLumpurHeritage.ts); only Penang's features carry a 3D highlight.
 */
import type { Photograph } from './photographs.ts';
import type { RichText } from './story.ts';

export interface HeritageSource {
  /** Publisher and title, as shown to the visitor. */
  label: string;
  href: string;
  /** Where in the source, e.g. a section number. */
  locator?: string;
}

/** Which part of the 3D street a feature softly highlights (decorative). */
export type FeatureHighlight = 'walkway' | 'shutters' | 'materials';

export interface HeritageFeature {
  /**
   * Stable id, unique across all chapters: also the base of the panel and heading
   * element ids (Penang `feature-*`, Perak `discovery-*`, Kuala Lumpur `kl-discovery-*`).
   */
  id: string;
  /** Short mono label on the control, e.g. "01". */
  number: string;
  title: string;
  /** Where the feature is: in the scene (Penang), or beyond it (Perak, Kuala Lumpur). */
  place: { label: string; text: string };
  body: RichText;
  sources: readonly HeritageSource[];
  /** Optional documentary photograph shown in the open panel (photographs.ts). */
  photo?: Photograph;
}

/** A Penang street feature, which the 3D street mirrors as a decorative highlight. */
export interface PenangFeature extends HeritageFeature {
  highlight: FeatureHighlight;
}

/** The heading block of a chapter's feature set. */
export interface FeatureIntro {
  eyebrow: string;
  heading: string;
  note: string;
  prompt: string;
}

/** A chapter's features with their heading block. */
export interface FeatureSet {
  intro: FeatureIntro;
  items: readonly HeritageFeature[];
}

const GTWHI_SHOPHOUSES: HeritageSource = {
  label: 'George Town World Heritage Incorporated, “Shophouses”',
  href: 'https://gtwhi.com.my/our-work/shophouses/',
};

const SPECIAL_AREA_PLAN = {
  label: 'Special Area Plan, George Town, Historic Cities of the Straits of Malacca (2016)',
  href: 'https://gtwhi.com.my/ms/wp-content/uploads/2024/09/Special-Area-Plan_WHSGT_20160109.pdf',
} as const;

export const HERITAGE_INTRO: FeatureIntro = {
  eyebrow: 'Look closer',
  heading: 'Three features of the shophouse street',
  note: 'The street in the scene is a stylised interpretation of George Town’s shophouses, not a reconstruction of any particular building.',
  prompt: 'Choose a feature to read how it works and where it comes from.',
};

const IN_SCENE = 'In the scene';

export const penangFeatures: readonly PenangFeature[] = [
  {
    id: 'feature-five-foot-way',
    number: '01',
    title: 'The five-foot way',
    place: {
      label: IN_SCENE,
      text: 'The covered walkway behind the square pillars, under the upper floors.',
    },
    body: [
      'Along the street front, a row of shophouses shares one continuous covered walkway beneath its upper floors, the ',
      { ms: 'kaki lima' },
      '. These shaded public walkways give shelter from the heat and rain, and in George Town they remain a significant feature of the streetscape.',
    ],
    sources: [GTWHI_SHOPHOUSES, { ...SPECIAL_AREA_PLAN, locator: 'section A4.11.4, p. A4-22' }],
    // Phase 8A: its photograph (Plate 01·2) is now the chapter's exhibit, beside the beats.
    highlight: 'walkway',
  },
  {
    id: 'feature-louvred-shutters',
    number: '02',
    title: 'Windows that breathe',
    place: { label: IN_SCENE, text: 'The louvred timber shutters on the upper-floor windows.' },
    body: [
      'The upper-floor windows of shophouses were fitted with timber louvred shutters, which kept out the glaring sunlight but let the cool breeze in. Ground-floor shutters under the five-foot way were solid, not louvred. Where glass louvres later replaced the timber shutters, conservation guidance treats the change as one that can be reversed.',
    ],
    sources: [GTWHI_SHOPHOUSES, { ...SPECIAL_AREA_PLAN, locator: 'fig. D3.1 and section D3.4' }],
    highlight: 'shutters',
  },
  {
    id: 'feature-materials',
    number: '03',
    title: 'Materials of memory',
    place: { label: IN_SCENE, text: 'The plastered walls and the terracotta roofs.' },
    body: [
      'Most shophouses were built of soft burnt clay brick, and their thick walls kept out the midday sun. Lime plaster or lime wash is the finish of most buildings in the World Heritage Site; where it is original, conservation calls for a breathable paint or lime wash. Roofs are of unglazed terracotta tiles, V-shaped tiles being used mainly on shophouses, and the pitched terracotta roofscape is one of the most distinctive features of George Town and Melaka.',
    ],
    sources: [GTWHI_SHOPHOUSES, { ...SPECIAL_AREA_PLAN, locator: 'p. A4-22 and section D5.10' }],
    highlight: 'materials',
  },
];
