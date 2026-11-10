import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ChapterRail } from './ChapterRail.tsx';

function railLinks() {
  return within(screen.getByRole('navigation', { name: 'Chapters' })).getAllByRole('link');
}

describe('ChapterRail', () => {
  it('is a "Chapters" navigation with an ordered list of the three chapters', () => {
    render(<ChapterRail activeChapter={null} />);
    const nav = screen.getByRole('navigation', { name: 'Chapters' });
    const list = within(nav).getByRole('list');
    expect(list.tagName).toBe('OL');
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    expect(railLinks().map((l) => [l.textContent, l.getAttribute('href')])).toEqual([
      ['Chapter 01 Penang', '#penang'],
      ['Chapter 02 Perak', '#perak'],
      ['Chapter 03 Kuala Lumpur', '#kuala-lumpur'],
    ]);
  });

  it('marks exactly one chapter with aria-current="step"', () => {
    const { rerender } = render(<ChapterRail activeChapter="penang" />);
    const current = () => railLinks().filter((l) => l.getAttribute('aria-current') === 'step');
    expect(current().map((l) => l.textContent)).toEqual(['Chapter 01 Penang']);

    rerender(<ChapterRail activeChapter="kuala-lumpur" />);
    expect(current().map((l) => l.textContent)).toEqual(['Chapter 03 Kuala Lumpur']);

    rerender(<ChapterRail activeChapter={null} />);
    expect(current()).toHaveLength(0);
  });

  it('is a single Tab stop that lands on the active chapter', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">before</button>
        <ChapterRail activeChapter="perak" />
        <button type="button">after</button>
      </>,
    );
    await user.click(screen.getByRole('button', { name: 'before' }));
    await user.tab();
    expect(screen.getByRole('link', { name: 'Chapter 02 Perak' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'after' })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole('link', { name: 'Chapter 02 Perak' })).toHaveFocus();
  });

  it('starts at the first chapter when none is active', async () => {
    const user = userEvent.setup();
    render(<ChapterRail activeChapter={null} />);
    await user.tab();
    expect(screen.getByRole('link', { name: 'Chapter 01 Penang' })).toHaveFocus();
  });

  it('moves focus with arrow keys (wrapping) and Home/End', async () => {
    const user = userEvent.setup();
    render(<ChapterRail activeChapter={null} />);
    const [penang, perak, kl] = railLinks();
    await user.tab();
    expect(penang).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(perak).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(kl).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(penang).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(kl).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(perak).toHaveFocus();
    await user.keyboard('{Home}');
    expect(penang).toHaveFocus();
    await user.keyboard('{End}');
    expect(kl).toHaveFocus();
  });

  it('keeps the arrowed-to chapter as the Tab stop while focus is inside the rail', async () => {
    const user = userEvent.setup();
    render(<ChapterRail activeChapter={null} />);
    await user.tab();
    await user.keyboard('{End}');
    const tabbable = railLinks().filter((l) => l.tabIndex === 0);
    expect(tabbable.map((l) => l.textContent)).toEqual(['Chapter 03 Kuala Lumpur']);
  });
});
