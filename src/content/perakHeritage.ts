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
 * Department of National Heritage Malaysia for Perak Man's congenital deformity and the
 * insight his burial gives.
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
      'At Kota Tampan, excavators found anvils, hammerstones, cores, finished and unfinished tools and the debris of tool-making still lying together, so the tool types and how they were made can be identified. Volcanic ash from the Toba eruption, at least 70,000 years ago, suggests the site was abandoned suddenly. Older hand axes from Bukit Bunuh were found embedded in suevite, a rock formed by a meteorite impact.',
    ],
    sources: [{ ...NOMINATION, locator: 'section 2, Description' }, UNESCO_DECISION],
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
      'Excavating Gua Gunung Runtuh in 1990, archaeologists uncovered an almost complete human skeleton in a burial, now known as Perak Man. The Department of National Heritage describes him as the only known prehistoric skeleton born with a congenital deformity, brachymesophalangia type A2. Studies of the burial and the mortuary goods placed with him give a rare insight into prehistoric life, disease, beliefs and burial rituals.',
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
