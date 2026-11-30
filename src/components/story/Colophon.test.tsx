/**
 * The colophon (Phase 6; "The Living Archive", Phase 8D.1D): its headings and index, the
 * cultural source links, the eight photo credits with their source and licence links,
 * ShareAlike notices and where each is shown, and unique ids on the page.
 */
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '../../App.tsx';
import { ARCHIVE_PARTS, archivePartId, colophon, creditId } from '../../content/colophon.ts';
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
} from '../../content/photographs.ts';
import { Colophon, photoUsage } from './Colophon.tsx';

/** A source's link: its title, then the new-tab notice (jsdom drops the space between). */
const sourceLink = (title: string) => (name: string) =>
  name.startsWith(title) && name.endsWith('(opens in a new tab)');

/** The text as a literal pattern (titles contain brackets and dots). */
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const region = () => screen.getByRole('region', { name: 'Sources and Image Credits' });

describe('Colophon', () => {
  it('heads its parts, its three places and the two parts of its making', () => {
    render(<Colophon />);
    expect(within(region()).getByRole('heading', { level: 3 })).toHaveTextContent(
      'Sources and Image Credits',
    );
    // The kicker and display title stand above the explicit heading, as text, not headings.
    const head = region().querySelector('.colophon__head')!;
    expect(head.querySelector('.archive__kicker')).toHaveTextContent('Colophon · , Volume 01');
    // One space between its lines, in the text itself (an inline block drops its own).
    expect(head.querySelector('.archive__title')!.textContent).toBe('The Living Archive.');
    expect(head.querySelector('.colophon__motto')).toHaveTextContent(colophon.motto);
    expect(
      within(region())
        .getAllByRole('heading', { level: 4 })
        .map((heading) => heading.textContent),
    ).toEqual([
      'Cultural Sources',
      'Documentary Photography',
      'Art & Creation',
      'Project Information',
    ]);
    expect(
      within(region())
        .getAllByRole('heading', { level: 5 })
        .map((heading) => heading.textContent),
    ).toEqual([
      'Chapter 01: Penang',
      'Chapter 02: Perak',
      'Chapter 03: Kuala Lumpur',
      'Original digital artwork',
      'Design and development',
    ]);
    for (const name of [
      'Cultural Sources',
      'Documentary Photography',
      'Art & Creation',
      'Project Information',
    ]) {
      expect(within(region()).getByRole('region', { name })).toBeInTheDocument();
    }
  });

  it('indexes its three parts with in-page links that move focus to each', async () => {
    const user = userEvent.setup();
    render(<Colophon />);
    const index = within(region()).getByRole('navigation', { name: 'The archive' });
    const links = within(index).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual(
      ARCHIVE_PARTS.map((part) => `#${archivePartId(part)}`),
    );
    for (const link of links) expect(link).not.toHaveAttribute('target');
    expect(links.map((link) => link.textContent)).toEqual([
      '01 Cultural Sources, 15 references',
      '02 Documentary Photography, 8 photographs',
      '03 Art & Creation, Artwork and production',
    ]);
    expect(links[0]).toHaveAccessibleName('01 Cultural Sources, 15 references');
    for (const [i, part] of ARCHIVE_PARTS.entries()) {
      const target = document.getElementById(archivePartId(part))!;
      expect(target).toHaveAttribute('tabindex', '-1');
      await user.click(links[i]!);
      expect(target).toHaveFocus();
    }
  });

  it('records where each photograph is shown, from where the story places it', () => {
    const usage = (photo: Photograph) =>
      photoUsage(photo).map(({ label, target }) => `${label} #${target}`);
    // The opening's gateway shows three (Phase 8D.1B), unrecorded before Phase 8D.1D.
    expect(usage(penangShophouses)).toEqual(['Opening #hero', 'Penang chapter #penang']);
    expect(usage(penangFiveFootWay)).toEqual(['Penang chapter #penang']);
    expect(usage(penangLimJetty)).toEqual(['Penang chapter #penang']);
    expect(usage(perakLenggongAerial)).toEqual([
      'Opening #hero',
      'Perak chapter #perak',
      'Epilogue #epilogue',
    ]);
    expect(usage(perakGuaKajang)).toEqual(['Perak chapter #perak']);
    expect(usage(kualaLumpurKampungBaru)).toEqual([
      'Kuala Lumpur chapter #kuala-lumpur',
      'Epilogue #epilogue',
    ]);
    expect(usage(kualaLumpurSkyline2023)).toEqual([
      'Opening #hero',
      'Kuala Lumpur chapter #kuala-lumpur',
    ]);
    expect(usage(penangStreetJunction)).toEqual(['Epilogue #epilogue']);
  });

  it('links every cultural source by its title in a new tab, and says so', () => {
    render(<Colophon />);
    for (const group of colophon.sources.groups) {
      for (const source of group.sources) {
        const link = within(region()).getByRole('link', {
          name: sourceLink(source.title),
        });
        expect(link).toHaveAttribute('href', source.href);
        expect(link).toHaveAttribute('target', '_blank');
        expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      }
    }
  });

  it('shows each source’s author or body, journal and date beside its title', () => {
    render(<Colophon />);
    for (const group of colophon.sources.groups) {
      for (const source of group.sources) {
        const entry = within(region())
          .getByRole('link', { name: sourceLink(source.title) })
          .closest('li')!;
        for (const part of [source.by, source.in, source.date]) {
          if (part) expect(entry).toHaveTextContent(part);
        }
      }
    }
  });

  it('credits each photograph with its source, photographer, licence and changes', () => {
    render(<Colophon />);
    const entries = within(region())
      .getAllByRole('listitem')
      .filter((li) => li.id);
    expect(entries.map((li) => li.id)).toEqual(
      colophon.photography.credits.map(({ photo }) => creditId(photo)),
    );
    colophon.photography.credits.forEach(({ photo }, index) => {
      const entry = entries[index]!;
      expect(entry).toHaveTextContent(`by ${photo.credit}, ${photo.sourceName}.`);
      expect(entry).toHaveTextContent(photo.changes);
      // Where it is shown: one in-page link (same tab) to each place.
      const shown = entry.querySelector<HTMLElement>('.colophon__shown')!;
      expect(shown).toHaveTextContent(/^Shown in /);
      const places = within(shown).getAllByRole('link');
      expect(places.map((link) => [link.textContent, link.getAttribute('href')])).toEqual(
        photoUsage(photo).map(({ label, target }) => [label, `#${target}`]),
      );
      for (const link of places) expect(link).not.toHaveAttribute('target');
      expect(
        within(entry).getByRole('link', { name: new RegExp(escape(photo.title)) }),
      ).toHaveAttribute('href', photo.sourceUrl);
      const licence = within(entry).getAllByRole('link', {
        name: new RegExp(`^${escape(photo.licence.name)}`),
      })[0]!;
      expect(licence).toHaveAttribute('href', photo.licence.url);
      expect(licence).toHaveAttribute('rel', 'license noopener noreferrer');
      if (photo.adaptationLicence) {
        expect(entry).toHaveTextContent(
          `This adapted image is licensed under ${photo.adaptationLicence.name}`,
        );
      } else {
        expect(entry).not.toHaveTextContent('adapted image');
      }
    });
  });

  it('cross-references each credit to the plates it is shown under', () => {
    render(<Colophon />);
    const plates = colophon.photography.credits.map(
      ({ photo }) =>
        document.getElementById(creditId(photo))!.querySelector('.colophon__plates')!.textContent,
    );
    expect(plates).toEqual([
      'Plate 01·1',
      'Plate 01·2',
      'Plate 01·3',
      // Since Phase 8C.2.6 the Lenggong aerial is the Perak memory, not Gua Kajang.
      'Plates 02·1 and E·2',
      'Plate 02·2',
      'Plates 03·1 and E·3',
      'Plate 03·2',
      'Plate E·1',
    ]);
    for (const { photo } of colophon.photography.credits) {
      expect(document.getElementById(creditId(photo))).toHaveAttribute('tabindex', '-1');
    }
  });

  it('records the ShareAlike notices for the three ShareAlike photographs', () => {
    render(<Colophon />);
    const notices = colophon.photography.credits.filter(({ photo }) =>
      photo.licence.name.startsWith('CC BY-SA'),
    );
    expect(notices).toHaveLength(3);
    for (const { photo } of notices) {
      expect(document.getElementById(creditId(photo))).toHaveTextContent(
        `This adapted image is licensed under ${photo.licence.name}`,
      );
    }
  });

  it('keeps every id on the page unique', () => {
    const { container } = render(<App />);
    const ids = [...container.querySelectorAll('[id]')].map((element) => element.id);
    expect(ids).toContain('colophon');
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  });
});
