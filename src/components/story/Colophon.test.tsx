/**
 * The colophon (Phase 6): its headings, the cultural source links, the eight photo credits
 * with their source and licence links and ShareAlike notices, and unique ids on the page.
 */
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../../App.tsx';
import { colophon, creditId } from '../../content/colophon.ts';
import { Colophon } from './Colophon.tsx';

/** A source's link: its title, then the new-tab notice (jsdom drops the space between). */
const sourceLink = (title: string) => (name: string) =>
  name.startsWith(title) && name.endsWith('(opens in a new tab)');

/** The text as a literal pattern (titles contain brackets and dots). */
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const region = () => screen.getByRole('region', { name: 'Sources and Image Credits' });

describe('Colophon', () => {
  it('heads its five sections and three places', () => {
    render(<Colophon />);
    expect(within(region()).getByRole('heading', { level: 3 })).toHaveTextContent(
      'Sources and Image Credits',
    );
    expect(
      within(region())
        .getAllByRole('heading', { level: 4 })
        .map((heading) => heading.textContent),
    ).toEqual([
      'Cultural sources',
      'Documentary photography',
      'Original digital artwork',
      'Design and development',
      'Project information',
    ]);
    expect(
      within(region())
        .getAllByRole('heading', { level: 5 })
        .map((heading) => heading.textContent),
    ).toEqual(['Chapter 01: Penang', 'Chapter 02: Perak', 'Chapter 03: Kuala Lumpur']);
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
    colophon.photography.credits.forEach(({ photo, shown }, index) => {
      const entry = entries[index]!;
      expect(entry).toHaveTextContent(`by ${photo.credit}, ${photo.sourceName}.`);
      expect(entry).toHaveTextContent(photo.changes);
      expect(entry).toHaveTextContent(`Shown in: ${shown}`);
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
