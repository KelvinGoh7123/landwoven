/**
 * Perak archaeological discoveries (Phase 4 Step 4.4): three short, sourced explanations
 * of the Lenggong Valley's archaeology, complementing the chapter's beats rather than
 * repeating them. Every statement is taken from the cited sources; nothing here adds
 * dates, quotations or findings beyond them.
 *
 * The sites, the cave and the finds are not depicted: the 3D valley is a stylised,
 * decorative interpretation, and no rendered hill or tower stands for a particular site.
 * So the discoveries carry no 3D highlight, and each says where it lies beyond the scene.
 *
 * Sources: UNESCO World Heritage Committee decision 36 COM 8B.25 (2012), Statement of
 * Outstanding Universal Value, including its integrity and authenticity statements; the
 * nomination dossier (section 2, Description) for the Kota Tampan workshop finds, the
 * Bukit Bunuh hand axes in suevite and the 1990 excavation at Gua Gunung Runtuh; the
 * Department of National Heritage Malaysia for Perak Man's congenital deformity
 * (brachymesophalangia type A2, a shortening of finger bones, given here in plain words)
 * and the insight his burial gives; H. M. Goh et al., Antiquity 94 (2020), e25, for the
 * Kota Tampan tools beneath Toba ash, the luminescence date of about 70,000 years and the
 * still uncertain chronology. UNESCO's link between the eruption and the abandonment is
 * attributed to UNESCO.
 */
import type { FeatureIntro, HeritageFeature, HeritageSource } from './heritage.ts';

const UNESCO_DECISION: HeritageSource = {
  label: 'UNESCO World Heritage Committee, decision 36 COM 8B.25 (2012)',
  href: 'https://whc.unesco.org/en/decisions/4796',
};

const UNESCO_PROPERTY: HeritageSource = {
  label: 'UNESCO World Heritage Centre, “Archaeological Heritage of the Lenggong Valley”',
  href: 'https://whc.unesco.org/en/list/1396/',
};

const NOMINATION: HeritageSource = {
  label: 'Nomination dossier, Archaeological Heritage of the Lenggong Valley',
  href: 'https://whc.unesco.org/uploads/nominations/1396.pdf',
};

const KOTA_TAMPAN: HeritageSource = {
  label:
    'H. M. Goh et al., “The Palaeolithic stone assemblage of Kota Tampan, West Malaysia”, Antiquity (2020)',
  href: 'https://doi.org/10.15184/aqy.2020.158',
};

const NATIONAL_HERITAGE: HeritageSource = {
  label: 'Department of National Heritage Malaysia, “Archaeological Heritage of Lenggong Valley”',
  href: 'https://www.heritage.gov.my/en/warisan-arkeologi-lembah-lenggong-perak.html',
};

export const PERAK_DISCOVERY_INTRO: FeatureIntro = {
  eyebrow: 'Discover the archaeology',
  heading: 'Three discoveries from the valley',
  note: 'These sites and finds lie beyond the stylised valley shown here; the scene does not depict any particular site, cave or artefact.',
  prompt: 'Choose a discovery to read what was found and why it matters.',
};

export const perakDiscoveries: readonly HeritageFeature[] = [
  {
    id: 'discovery-stone-workshops',
    number: '01',
    title: 'Workshops in stone',
    place: {
      label: 'Beyond the scene',
      text: 'Open-air workshop sites such as Kota Tampan, on the shore of a former lake; none is modelled here.',
    },
    body: [
      'At Kota Tampan, excavators found anvils, hammerstones, cores, finished and unfinished tools and the debris of tool-making still lying together, so the tool types and how they were made can be identified. The tools lay just beneath volcanic ash from the Toba eruption. UNESCO links the workshop’s abandonment to that eruption, and the tool layer has been dated to about 70,000 years ago, but researchers still debate the site’s chronology. Older hand axes from Bukit Bunuh were found embedded in suevite, a rock formed by a meteorite impact.',
    ],
    sources: [{ ...NOMINATION, locator: 'section 2, Description' }, UNESCO_DECISION, KOTA_TAMPAN],
  },
  {
    id: 'discovery-perak-man',
    number: '02',
    title: 'Perak Man',
    place: {
      label: 'Beyond the scene',
      text: 'The cave of Gua Gunung Runtuh, in the limestone hill of Bukit Kepala Gajah; no cave or burial is shown here.',
    },
    body: [
      'Excavating Gua Gunung Runtuh in 1990, archaeologists uncovered an almost complete human skeleton in a burial, now known as Perak Man. He was born with a rare congenital condition that shortens bones of the fingers; the Department of National Heritage describes his skeleton as the only prehistoric one known with this deformity. Studies of the burial and the mortuary goods placed with him give a rare insight into prehistoric life, disease, beliefs and burial rituals.',
    ],
    sources: [NATIONAL_HERITAGE, { ...NOMINATION, locator: 'section 2, Description' }],
  },
  {
    id: 'discovery-valley-protection',
    number: '03',
    title: 'A valley worth protecting',
    place: {
      label: 'Beyond the scene',
      text: 'Four sites in two clusters along the Perak River; the scene is a stylised valley, not a map of them.',
    },
    body: [
      'In the Lenggong Valley the evidence belongs to its setting: tools lie where they were made beside an ancient lake and river gravels, and burials lie within caves. UNESCO’s statement on the 2012 inscription notes that the deposits are relatively undisturbed, that the landscape still allows the ancient river gravels and the meteorite impact to be understood, and that the whole valley holds the potential for further discoveries. Caring for the sites therefore means caring for the landscape around them.',
    ],
    sources: [{ ...UNESCO_DECISION, locator: 'integrity and authenticity' }, UNESCO_PROPERTY],
  },
];
