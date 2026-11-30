import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useChromeMetrics } from './useChromeMetrics.ts';

function Probe() {
  useChromeMetrics();
  return (
    <>
      <header className="site-header">
        <div className="site-header__inner" data-h="64" />
      </header>
      <nav className="chapter-rail">
        <ol className="chapter-rail__list" data-h="0" />
      </nav>
      <nav className="chapter-index">
        <div className="chapter-index__bar" data-h="54.336" />
      </nav>
    </>
  );
}

const rootVar = (name: string) => document.documentElement.style.getPropertyValue(name);

describe('useChromeMetrics', () => {
  let observed: Element[] = [];
  let notify: () => void = () => {};

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    observed = [];
  });

  function stub() {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      return { height: Number(this.dataset.h ?? 0) } as DOMRect;
    });
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          notify = callback;
        }
        observe(el: Element) {
          observed.push(el);
        }
        disconnect() {}
      },
    );
  }

  it('writes the rendered heights of the header row and the shown bottom row', () => {
    stub();
    const { unmount } = render(<Probe />);
    expect(rootVar('--header-h')).toBe('64px');
    // The rail is not rendered (0 high); the compact control is.
    expect(rootVar('--rail-bar-h')).toBe('54.34px');
    expect(observed.map((el) => el.className)).toEqual([
      'site-header__inner',
      'chapter-rail__list',
      'chapter-index__bar',
    ]);
    unmount();
    expect(rootVar('--header-h')).toBe('');
    expect(rootVar('--rail-bar-h')).toBe('');
  });

  it('re-measures when a row changes size (text size, mode, orientation)', () => {
    stub();
    const { container } = render(<Probe />);
    container.querySelector<HTMLElement>('.site-header__inner')!.dataset.h = '88';
    container.querySelector<HTMLElement>('.chapter-index__bar')!.dataset.h = '0';
    container.querySelector<HTMLElement>('.chapter-rail__list')!.dataset.h = '64';
    act(() => notify());
    expect(rootVar('--header-h')).toBe('88px');
    expect(rootVar('--rail-bar-h')).toBe('64px');
  });

  it('leaves the stylesheet estimates when nothing is rendered', () => {
    render(<Probe />); // jsdom: every box is 0 high
    expect(rootVar('--header-h')).toBe('');
    expect(rootVar('--rail-bar-h')).toBe('');
  });
});
