/**
 * Kuala Lumpur heritage discoveries (Phase 5 Step 5.4): three short, sourced explanations
 * of Kampung Baru's houses, skyline and living heritage, complementing the chapter's
 * beats rather than repeating them. Every statement is taken from the cited studies;
 * nothing here adds dates, quotations, residents' views or the fate of particular houses,
 * and the conservation strategies are reported as the researchers' recommendations, not
 * as adopted policy.
 *
 * The 3D houses and towers are procedural and illustrative: they do not correspond to
 * surveyed houses, studied streets or real towers. So the discoveries carry no 3D
 * highlight, and each says where it lies beyond the scene.
 *
 * Sources: S. R. Ju, S. Omar and Y. E. Ko, "Modernization of the Vernacular Malay House
 * in Kampong Bharu, Kuala Lumpur", JAABE 11(1), 2012 (abstract: the survey of more than
 * 100 houses by roof, wall and pillar, houses from the 1900s transformed and modernised
 * into "modern" vernacular typologies between the traditional and the modern, and why
 * they are worth documenting); R. Ahmad, A. S. Azmi, R. Roslan and N. Z. Harun,
 * "Balancing tradition and development: preserving the skyline of Kampung Baru Urban
 * Village, Kuala Lumpur", Built Environment Journal 23(2), 2026 (abstract, findings and
 * discussion: the site observations, interviews and survey; the traditional-dominant,
 * balanced and modern-dominant skylines; the wider cultural landscape; the recommended
 * strategies and the managed process rather than a binary choice).
 */
import type { FeatureIntro, HeritageFeature, HeritageSource } from './heritage.ts';

const HOUSE_STUDY: HeritageSource = {
  label:
    'S. R. Ju, S. Omar and Y. E. Ko, “Modernization of the Vernacular Malay House in Kampong Bharu, Kuala Lumpur”, JAABE (2012)',
  href: 'https://doi.org/10.3130/jaabe.11.95',
};

const SKYLINE_STUDY: HeritageSource = {
  label:
    'R. Ahmad, A. S. Azmi, R. Roslan and N. Z. Harun, “Balancing tradition and development: preserving the skyline of Kampung Baru Urban Village, Kuala Lumpur”, Built Environment Journal (2026)',
  href: 'https://ir.uitm.edu.my/id/eprint/146209/',
};

const BEYOND = 'Beyond the scene';

export const KL_DISCOVERY_INTRO: FeatureIntro = {
  eyebrow: 'Discover the neighbourhood',
  heading: 'Three discoveries from Kampung Baru',
  note: 'The houses and skyline are a stylised interpretation of Kampung Baru, not replicas of specific buildings.',
  prompt: 'Choose a discovery to read what researchers have found.',
};

export const klDiscoveries: readonly HeritageFeature[] = [
  {
    id: 'kl-discovery-houses',
    number: '01',
    title: 'Houses that evolve',
    place: {
      label: BEYOND,
      text: 'The surveyed houses are not modelled; the houses here are illustrative, not replicas of specific buildings.',
    },
    body: [
      'A 2012 study surveyed more than 100 vernacular Malay houses in Kampung Baru, reading each one through three elements of the traditional house’s elevation: its roof, its walls and its pillars. Many date from the 1900s, but they did not keep their original form; they were transformed and modernised. The researchers describe them as “modern” vernacular houses, lying between the traditional and the modern, and argue that documenting them shows how the traditional Malay house changed through modernisation.',
    ],
    sources: [{ ...HOUSE_STUDY, locator: 'abstract' }],
  },
  {
    id: 'kl-discovery-skyline',
    number: '02',
    title: 'A village among towers',
    place: {
      label: BEYOND,
      text: 'The streets and viewpoints studied are not mapped here; the towers are generic forms, not real buildings.',
    },
    body: [
      'Combining site observations, interviews and a survey, a 2026 study finds three skyline conditions in Kampung Baru. On traditional-dominant streets, timber houses, mosques and food stalls keep a low, village-scale skyline; on balanced streets, traditional and modern forms stand together; on modern-dominant streets, high-rises reduce older elements to fragments in the background. The study shows how high-rise development reshapes how visible the neighbourhood’s heritage is.',
    ],
    sources: [{ ...SKYLINE_STUDY, locator: 'abstract and findings' }],
  },
  {
    id: 'kl-discovery-living-heritage',
    number: '03',
    title: 'Keeping a living heritage',
    place: {
      label: BEYOND,
      text: 'These are proposals from research; the scene shows no planned or future development.',
    },
    body: [
      'The same study treats the neighbourhood’s character as a cultural landscape, not a set of single buildings: traditional houses, mosques, vegetation, food culture and village-scale streets together. Rather than a choice between preservation and development, its authors argue for a managed process, and recommend height control, preservation zoning, restoration of traditional houses, landscape management and community-based planning. These are the researchers’ recommendations, not adopted policy.',
    ],
    sources: [{ ...SKYLINE_STUDY, locator: 'discussion and conclusion' }],
  },
];
