/**
 * Penang heritage features (Phase 3 Step 3.4): three short, sourced explanations of the
 * shophouse features shown in the Penang street. Every statement is taken from the cited
 * sources; nothing here adds dates, quotations or meanings beyond them. The scene itself
 * is a stylised interpretation, not a reconstruction of any particular building.
 *
 * The explanations are plain DOM content, so they work without WebGL; the 3D highlight
 * (`highlight`) is decorative only.
 */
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
  /** Stable id: also the base of the panel and heading element ids. */
  id: string;
  /** Short mono label on the control, e.g. "01". */
  number: string;
  title: string;
  /** Where to look in the scene. */
  inScene: string;
  body: RichText;
  sources: readonly HeritageSource[];
  highlight: FeatureHighlight;
}

const GTWHI_SHOPHOUSES: HeritageSource = {
  label: 'George Town World Heritage Incorporated, “Shophouses”',
  href: 'https://gtwhi.com.my/our-work/shophouses/',
};

const SPECIAL_AREA_PLAN = {
  label: 'Special Area Plan, George Town, Historic Cities of the Straits of Malacca (2016)',
  href: 'https://gtwhi.com.my/ms/wp-content/uploads/2024/09/Special-Area-Plan_WHSGT_20160109.pdf',
} as const;

export const HERITAGE_INTRO = {
  eyebrow: 'Look closer',
  heading: 'Three features of the shophouse street',
  note: 'The street in the scene is a stylised interpretation of George Town’s shophouses, not a reconstruction of any particular building.',
  prompt: 'Choose a feature to read how it works and where it comes from.',
} as const;

export const penangFeatures: readonly HeritageFeature[] = [
  {
    id: 'feature-five-foot-way',
    number: '01',
    title: 'The five-foot way',
    inScene: 'The covered walkway behind the square pillars, under the upper floors.',
    body: [
      'Along the street front, a row of shophouses shares one continuous covered walkway beneath its upper floors, the ',
      { ms: 'kaki lima' },
      '. These shaded public walkways give shelter from the heat and rain, and in George Town they remain a significant feature of the streetscape.',
    ],
    sources: [GTWHI_SHOPHOUSES, { ...SPECIAL_AREA_PLAN, locator: 'section A4.11.4, p. A4-22' }],
    highlight: 'walkway',
  },
  {
    id: 'feature-louvred-shutters',
    number: '02',
    title: 'Windows that breathe',
    inScene: 'The louvred timber shutters on the upper-floor windows.',
    body: [
      'The upper-floor windows of shophouses were fitted with timber louvred shutters, which kept out the glaring sunlight but let the cool breeze in. Ground-floor shutters under the five-foot way were solid, not louvred. Conservation guidance counts glass louvred windows that replaced the authentic timber-louvre shutters among the changes that can be reversed.',
    ],
    sources: [GTWHI_SHOPHOUSES, { ...SPECIAL_AREA_PLAN, locator: 'fig. D3.1 and section D3.4' }],
    highlight: 'shutters',
  },
  {
    id: 'feature-materials',
    number: '03',
    title: 'Materials of memory',
    inScene: 'The plastered walls and the terracotta roofs.',
    body: [
      'Most shophouses were built of soft burnt clay brick, and their thick walls kept out the midday sun. Lime plaster or lime wash is the finish of most buildings in the World Heritage Site; where it is original, conservation calls for a breathable paint or lime wash. Roofs are of unglazed terracotta tiles, V-shaped tiles being used mainly on shophouses, and the pitched terracotta roofscape is one of the most distinctive features of George Town and Melaka.',
    ],
    sources: [GTWHI_SHOPHOUSES, { ...SPECIAL_AREA_PLAN, locator: 'p. A4-22 and section D5.10' }],
    highlight: 'materials',
  },
];
