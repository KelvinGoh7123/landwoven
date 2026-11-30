/**
 * Cultural accuracy and the publication colophon (Phase 6): the corrected wording, the
 * claims it replaced, and the colophon's sources and photo credits.
 */
import { describe, expect, it } from 'vitest';
import {
  ARCHIVE_PARTS,
  archivePartId,
  COLOPHON_ID,
  citation,
  colophon,
  creditId,
} from './colophon.ts';
import { penangFeatures } from './heritage.ts';
import { klDiscoveries } from './kualaLumpurHeritage.ts';
import { perakDiscoveries } from './perakHeritage.ts';
import { photographs } from './photographs.ts';
import { chapterContent, epilogue, hero } from './story.ts';

/** Every visitor-facing string in the story's content, as one text. */
const allText = JSON.stringify([
  hero,
  chapterContent,
  epilogue,
  penangFeatures,
  perakDiscoveries,
  klDiscoveries,
  photographs.map(({ alt, caption, memoryCaption, title }) => [alt, caption, memoryCaption, title]),
  colophon,
]);

describe('cultural accuracy', () => {
  it('drops the claims the review found unsupported or unclear', () => {
    for (const phrase of [
      /at least 70,000/i,
      /brachymesophalangia/i,
      /built in the 1900s/i,
      /Many date from the 1900s/i,
      /a separate limestone rock shelter/i,
      /scroll-driven journey/i,
      /Author credit to be added|Portfolio link to be added/i,
    ]) {
      expect(allText).not.toMatch(phrase);
    }
  });

  it('attributes the Toba link to UNESCO and notes the debated dating', () => {
    expect(allText).toContain(
      'UNESCO links the workshop’s abandonment to that eruption, about 70,000 years ago, though researchers still debate the site’s dating.',
    );
    expect(allText).toContain('researchers still debate the site’s chronology');
  });

  it('names Kampung Baru’s 1900 gazette as a Malay Agricultural Settlement', () => {
    expect(allText).toContain('was gazetted in 1900 as a Malay Agricultural Settlement');
    // No contested founding year is stated as fact.
    expect(allText).not.toMatch(/founded in 18(97|99)|established in 18(97|99)/i);
  });

  it('attributes Perak Man’s condition to the Department of National Heritage', () => {
    expect(allText).toContain(
      'the Department of National Heritage describes his skeleton as the only prehistoric one known with this deformity',
    );
  });
});

describe('colophon', () => {
  it('has its parts, in order, under the living archive', () => {
    expect(COLOPHON_ID).toBe('colophon');
    expect(colophon.heading).toBe('Sources and Image Credits');
    expect(colophon.title.join(' ')).toBe('The Living Archive.');
    expect(ARCHIVE_PARTS.map(archivePartId)).toEqual([
      'colophon-sources',
      'colophon-photography',
      'colophon-creation',
    ]);
    expect(
      [colophon.sources, colophon.photography, colophon.creation, colophon.project].map(
        (section) => section.heading,
      ),
    ).toEqual([
      'Cultural Sources',
      'Documentary Photography',
      'Art & Creation',
      'Project Information',
    ]);
    expect(colophon.photography.title).toBe('Eight photographs. Three places.');
    expect(colophon.creation.title).toBe('The making of LANDWOVEN.');
    // Within Art & Creation, unchanged.
    expect([colophon.artwork.heading, colophon.development.heading]).toEqual([
      'Original digital artwork',
      'Design and development',
    ]);
  });

  it('groups the cultural sources by place, each a full https URL, with no duplicates', () => {
    expect(colophon.sources.groups.map((group) => group.place)).toEqual([
      'Penang',
      'Perak',
      'Kuala Lumpur',
    ]);
    const hrefs = colophon.sources.groups.flatMap((group) => group.sources.map((s) => s.href));
    for (const group of colophon.sources.groups) expect(group.sources.length).toBeGreaterThan(0);
    for (const href of hrefs) expect(href).toMatch(/^https:\/\/[^\s]+$/);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it('keeps each source’s complete citation, in order', () => {
    expect(
      colophon.sources.groups.flatMap((group) => group.sources.map((source) => citation(source))),
    ).toEqual([
      'George Town World Heritage Incorporated, “The George Town UNESCO World Heritage Site”',
      'George Town World Heritage Incorporated, “People”',
      'George Town World Heritage Incorporated, “Shophouses”',
      'Special Area Plan, George Town, Historic Cities of the Straits of Malacca (2016)',
      'UNESCO World Heritage Centre, “Archaeological Heritage of the Lenggong Valley”',
      'UNESCO World Heritage Committee, decision 36 COM 8B.25 (2012)',
      'Nomination dossier, Archaeological Heritage of the Lenggong Valley',
      'Department of National Heritage Malaysia, “Archaeological Heritage of Lenggong Valley”',
      'Department of National Heritage Malaysia, “Gua Kajang, Gua Ngaum, Gua Asar, Gua Teluk Kelawar”',
      'H. M. Goh et al., “The Palaeolithic stone assemblage of Kota Tampan, West Malaysia”, Antiquity (2020)',
      'H. M. Goh and M. Saidin, “The prehistoric human presence in Gua Kajang: ancient lifeways in the Malay Peninsula”, Journal of the Malaysian Branch of the Royal Asiatic Society (2018)',
      'S. R. Ju, S. Omar and Y. E. Ko, “Modernization of the Vernacular Malay House in Kampong Bharu, Kuala Lumpur”, JAABE (2012)',
      'R. Ahmad, A. S. Azmi, R. Roslan and N. Z. Harun, “Balancing tradition and development: preserving the skyline of Kampung Baru Urban Village, Kuala Lumpur”, Built Environment Journal (2026)',
      'Prasarana Malaysia, “Timeless and Enduring: The Unique Charm of Kampung Baru”',
      'The Star, “Redevelopment must honour Kg Baru’s Malay heritage” (19 September 2025)',
    ]);
  });

  it('lists every source a discovery cites', () => {
    const listed = new Set(
      colophon.sources.groups.flatMap((group) => group.sources.map((s) => s.href)),
    );
    for (const feature of [...penangFeatures, ...perakDiscoveries, ...klDiscoveries]) {
      for (const source of feature.sources) expect(listed).toContain(source.href);
    }
  });

  it('credits all eight photographs once, with unique ids', () => {
    const credits = colophon.photography.credits;
    expect(credits).toHaveLength(8);
    expect(credits.map(({ photo }) => photo.id).sort()).toEqual(
      photographs.map((photo) => photo.id).sort(),
    );
    const ids = credits.map(({ photo }) => creditId(photo));
    expect(new Set(ids).size).toBe(8);
    // Distinct from the figures' own ids (the photo id, and memory-<id> in the epilogue).
    for (const { photo } of credits) {
      expect(creditId(photo)).not.toBe(photo.id);
      expect(creditId(photo)).not.toBe(`memory-${photo.id}`);
    }
  });

  it('says the artwork is interpretive and the project independent, without owner details', () => {
    const text = JSON.stringify([
      colophon.creation,
      colophon.artwork,
      colophon.development,
      colophon.project,
    ]);
    expect(text).toContain('stylised artistic interpretations');
    expect(text).toContain('not affiliated with or endorsed by UNESCO');
    expect(text).not.toMatch(/©|copyright|all rights reserved|MIT|@|portfolio|contact/i);
  });
});
