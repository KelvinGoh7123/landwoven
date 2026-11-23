import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyCameraTravel, CAMERA_TRAVEL_ATTRIBUTE } from './cameraTravel.ts';

describe('applyCameraTravel (Phase 7B)', () => {
  afterEach(() => {
    document.documentElement.removeAttribute(CAMERA_TRAVEL_ATTRIBUTE);
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  /** A story block whose top moves by `shift` once the passages take their height. */
  function page(top: number, shift: number) {
    document.body.innerHTML = '<main><section><p id="block">text</p></section></main>';
    const block = document.getElementById('block')!;
    vi.spyOn(block, 'getBoundingClientRect').mockImplementation(() => {
      const on = document.documentElement.hasAttribute(CAMERA_TRAVEL_ATTRIBUTE);
      const y = top + (on ? shift : 0);
      return { top: y, bottom: y + 100 } as DOMRect;
    });
    return vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
  }

  it('sets and clears the attribute that gives the passages their height', () => {
    page(50, 0);
    applyCameraTravel(true);
    expect(document.documentElement.hasAttribute(CAMERA_TRAVEL_ATTRIBUTE)).toBe(true);
    applyCameraTravel(false);
    expect(document.documentElement.hasAttribute(CAMERA_TRAVEL_ATTRIBUTE)).toBe(false);
  });

  it("keeps the reader's place when a passage above them changes height", () => {
    const scrollBy = page(120, 720);
    applyCameraTravel(true);
    expect(scrollBy).toHaveBeenCalledWith({ top: 720, behavior: 'instant' });
  });

  it('never anchors to a passage, whose own top stays put while its height changes', () => {
    document.body.innerHTML =
      '<main><section><div class="chapter-passage" id="passage"></div><p id="block">text</p></section></main>';
    const passage = document.getElementById('passage')!;
    const block = document.getElementById('block')!;
    vi.spyOn(passage, 'getBoundingClientRect').mockImplementation(
      () => ({ top: -400, bottom: 320 }) as DOMRect,
    );
    vi.spyOn(block, 'getBoundingClientRect').mockImplementation(() => {
      const on = document.documentElement.hasAttribute(CAMERA_TRAVEL_ATTRIBUTE);
      return { top: on ? 320 : -400, bottom: on ? 420 : -300 } as DOMRect;
    });
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
    document.documentElement.setAttribute(CAMERA_TRAVEL_ATTRIBUTE, '');
    applyCameraTravel(false);
    expect(scrollBy).toHaveBeenCalledWith({ top: -720, behavior: 'instant' });
  });

  it('anchors to the block at the reading line, not to one above a passage', () => {
    document.body.innerHTML =
      '<main><section><p id="plate">plate</p><div class="chapter-passage"></div><p id="features">text</p></section></main>';
    const line = window.innerHeight / 2;
    // The plate's tail is still in view above the passage; the features cross the reading line.
    vi.spyOn(document.getElementById('plate')!, 'getBoundingClientRect').mockImplementation(
      () => ({ top: -600, bottom: line - 200 }) as DOMRect,
    );
    vi.spyOn(document.getElementById('features')!, 'getBoundingClientRect').mockImplementation(
      () => {
        const on = document.documentElement.hasAttribute(CAMERA_TRAVEL_ATTRIBUTE);
        const top = line - 100 + (on ? 720 : 0);
        return { top, bottom: top + 400 } as DOMRect;
      },
    );
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
    applyCameraTravel(true);
    expect(scrollBy).toHaveBeenCalledWith({ top: 720, behavior: 'instant' });
  });

  it('does nothing more when nothing in view moved (or the browser already kept it)', () => {
    const scrollBy = page(120, 0);
    applyCameraTravel(true);
    applyCameraTravel(true);
    expect(scrollBy).not.toHaveBeenCalled();
  });
});
