import { describe, expect, it } from 'vitest';
import {
  cameraPoses,
  FRAMING,
  portraitCameraPoses,
  THRESHOLD,
  threadPoint,
} from '../content/cameraPath.ts';
import {
  frameForAspect,
  klVisibility,
  penangVisibility,
  perakVisibility,
  portraitFactor,
  posesForComposition,
  sampleCamera,
  thresholdVisibility,
  viewportComposition,
} from './cameraPath.ts';

const distance = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(...a.map((value, index) => value - (b[index] ?? 0)));

describe('sampleCamera', () => {
  it('has one pose per story section, in order', () => {
    expect(cameraPoses.map((pose) => pose.section)).toEqual([
      'hero',
      'penang',
      'perak',
      'kuala-lumpur',
      'epilogue',
    ]);
  });

  it('holds each pose exactly at the middle of its section', () => {
    cameraPoses.forEach((pose, index) => {
      const sample = sampleCamera(index + 0.5, cameraPoses);
      expect(sample.position).toEqual(pose.position);
      expect(sample.target).toEqual(pose.target);
    });
  });

  it('moves continuously across the whole journey (no jumps at section boundaries)', () => {
    let previous = sampleCamera(0, cameraPoses);
    for (let progress = 0.001; progress <= cameraPoses.length; progress += 0.001) {
      const next = sampleCamera(progress, cameraPoses);
      // A jump would be whole world units. The fastest blend is Kuala Lumpur's exit
      // (Phase 7C), which climbs from the skyline reveal to the departure in about a third
      // of a section: about 0.13 per 0.001 of progress before the layout is measured.
      expect(distance(next.position, previous.position)).toBeLessThan(0.15);
      expect(distance(next.target, previous.target)).toBeLessThan(0.15);
      previous = next;
    }
  });

  it('is deterministic and clamps out-of-range progress to the end poses', () => {
    expect(sampleCamera(2.37, cameraPoses)).toEqual(sampleCamera(2.37, cameraPoses));
    expect(sampleCamera(-3, cameraPoses).position).toEqual(cameraPoses[0]?.position);
    expect(sampleCamera(Number.NaN, cameraPoses).position).toEqual(cameraPoses[0]?.position);
    expect(sampleCamera(99, cameraPoses).position).toEqual(cameraPoses.at(-1)?.position);
  });

  it('uses the current section pose, with no blending, for reduced motion', () => {
    const inPerak = [2.01, 2.5, 2.99].map((p) => sampleCamera(p, cameraPoses, { discrete: true }));
    for (const sample of inPerak) {
      expect(sample.position).toEqual(cameraPoses[2]?.position);
      expect(sample.key).toBe('pose-2');
    }
    expect(sampleCamera(3, cameraPoses, { discrete: true }).key).toBe('pose-3');
  });

  it('passes through the hero → Penang threshold exactly at the section boundary', () => {
    const via = cameraPoses[0]?.via;
    expect(via).toBeDefined();
    const sample = sampleCamera(1, cameraPoses);
    expect(distance(sample.position, via?.position ?? [])).toBeLessThan(1e-9);
    expect(distance(sample.target, via?.target ?? [])).toBeLessThan(1e-9);
  });

  it('shows the threshold arcade only between the hero and Penang poses', () => {
    expect(thresholdVisibility(0.5)).toBe(0); // held hero pose
    expect(thresholdVisibility(1.5)).toBe(0); // held Penang pose
    expect(thresholdVisibility(1)).toBe(1); // crossing the threshold
    expect(thresholdVisibility(1, true)).toBe(0); // reduced motion: poses only
  });

  it('passes through the Kuala Lumpur departure waypoint at the epilogue boundary', () => {
    const via = cameraPoses[3]?.via;
    expect(via).toBeDefined();
    const sample = sampleCamera(4, cameraPoses);
    expect(distance(sample.position, via?.position ?? [])).toBeLessThan(1e-9);
    expect(distance(sample.target, via?.target ?? [])).toBeLessThan(1e-9);
  });

  it('turns gently as it leaves Kuala Lumpur for the epilogue', () => {
    // Degrees the view turns per 0.01 of progress, between the two held poses.
    const direction = (p: number, options = {}) => {
      const { position, target } = sampleCamera(p, cameraPoses, options);
      const d = target.map((value, index) => value - (position[index] ?? 0));
      const length = Math.hypot(...d);
      return d.map((value) => value / length);
    };
    const steepest = (from: number, options = {}) => {
      let most = 0;
      for (let p = from; p < 4.5; p += 0.01) {
        const [a, b] = [direction(p, options), direction(p + 0.01, options)];
        const dot = a.reduce((sum, value, index) => sum + value * (b[index] ?? 0), 0);
        most = Math.max(most, (Math.acos(Math.min(1, dot)) * 180) / Math.PI);
      }
      return most;
    };
    // The original flight (no travel: the low tier): without the waypoint it reached
    // about 2.2° per 0.01 just after the held pose.
    expect(steepest(3.5, { travel: false })).toBeLessThan(1);
    // Phase 7C: from the skyline reveal (its fallback milestone) the exit turns from the
    // skyline towards the departure, at about 2° per 0.01 (about 43° a screen at 1440).
    expect(steepest(3.71)).toBeLessThan(2.5);
  });
});

/** Section and camera progress together, as on desktop before the layout is measured. */
const at = (p: number) => ({ camera: p, section: p });

describe('threadPoint', () => {
  it('keeps the thread’s meander (its constants are now shared with the thread shader)', () => {
    for (const z of [8, 0, -1, -10, -22, -34, -48]) {
      const [x, y] = threadPoint(z);
      expect(x).toBeCloseTo(Math.sin(z * 0.21 + 0.4) * 1.5 + Math.sin(z * 0.53) * 0.35, 12);
      expect(y).toBeCloseTo(-1.6 + Math.sin(z * 0.17 + 1.1) * 0.35, 12);
    }
  });
});

describe('scene visibility', () => {
  it('keeps the desktop threshold entrance, and ends it early on portrait screens', () => {
    expect(thresholdVisibility(1.1, false, 0)).toBe(1);
    expect(thresholdVisibility(1.1, false, 1)).toBe(0);
    expect(thresholdVisibility(0.85, false, 1)).toBe(1);
  });

  it('enters later on desktop, after the opening handover, and is unchanged from 0.9 (6I.2)', () => {
    const [start, end] = THRESHOLD.visible.desktopIn;
    // Not before the handover has let go (about 0.45 of a screen: progress 0.66–0.72).
    expect(thresholdVisibility(0.7, false, 0)).toBe(0);
    expect(start).toBeGreaterThanOrEqual(0.7);
    // Whole by 0.9, which every desktop reaches by 0.75 of a screen: the journey from there
    // on is unchanged.
    expect(end).toBeLessThanOrEqual(0.9);
    for (const p of [0.9, 0.95, 1, 1.1]) expect(thresholdVisibility(p, false, 0)).toBe(1);
    // Portrait screens keep their own entrance exactly.
    expect(thresholdVisibility(0.7, false, 1)).toBeCloseTo(0.5);
    expect(THRESHOLD.visible.in).toEqual([0.55, 0.85]);
  });

  it('shows the Penang street from the threshold crossing until the way to Perak', () => {
    expect(penangVisibility(at(0.5))).toBe(0); // held hero pose
    expect(penangVisibility(at(1))).toBe(1); // crossing the threshold
    expect(penangVisibility(at(1.5))).toBe(1); // held Penang pose
    expect(penangVisibility(at(2))).toBe(0); // gone by the Perak palette
    // Reduced motion: shown for the whole Penang section only.
    expect([0.9, 1, 1.99, 2].map((p) => penangVisibility(at(p), true))).toEqual([0, 1, 1, 0]);
  });

  it('shows the Perak valley from its palette until the way to Kuala Lumpur', () => {
    expect(perakVisibility(at(1.99))).toBe(0); // not before the Perak palette
    expect(perakVisibility(at(2.5))).toBe(1); // held Perak pose
    expect(perakVisibility(at(3))).toBe(0); // gone by the Kuala Lumpur palette
    expect([1.99, 2, 2.99, 3].map((p) => perakVisibility(at(p), true))).toEqual([0, 1, 1, 0]);
  });

  it('shows the Kuala Lumpur city from its palette until the epilogue', () => {
    expect(klVisibility(at(2.99))).toBe(0); // not before the Kuala Lumpur palette
    expect(klVisibility(at(3.5))).toBe(1); // held Kuala Lumpur pose
    expect(klVisibility(at(4.5))).toBe(0); // held epilogue pose
    expect([2.99, 3, 3.99, 4].map((p) => klVisibility(at(p), true))).toEqual([0, 1, 1, 0]);
  });

  it('never shows two chapter worlds at once', () => {
    for (let p = 1; p <= 4; p += 0.005) {
      expect(Math.min(penangVisibility(at(p)), perakVisibility(at(p)))).toBe(0);
      expect(Math.min(perakVisibility(at(p)), klVisibility(at(p)))).toBe(0);
    }
  });
});

describe('chapter handover (measured layout)', () => {
  // Sections: hero, Penang, Perak, Kuala Lumpur, epilogue; a 844px screen under a 65px
  // header, so each chapter arrives 357px after its palette changes.
  const viewport = 844;
  const tops = [0, 1000, 4000, 7000, 10000];
  const layout = {
    tops,
    arrivals: tops.map((top, index) =>
      index > 0 && index < 4 ? top - 65 + viewport / 2 : Number.NaN,
    ),
    viewport,
  };
  const state = (line: number, composition: number) => ({
    // Camera progress mid-flight; the handovers follow the reading line.
    camera: 2,
    section: 2,
    line,
    layout,
    composition,
  });

  for (const composition of [0, 0.5, 1]) {
    it(`hands Penang over to Perak through the thread alone (composition ${composition})`, () => {
      // Penang has gone, and Perak not yet begun, just before the palette changes.
      expect(penangVisibility(state(3999, composition))).toBe(0);
      expect(perakVisibility(state(3999, composition))).toBe(0);
      // Penang is whole a screen and a bit before the change.
      expect(penangVisibility(state(4000 - 1.1 * viewport, composition))).toBe(1);
      for (let line = 2500; line <= 5500; line += 1) {
        const [pg, pk] = [
          penangVisibility(state(line, composition)),
          perakVisibility(state(line, composition)),
        ];
        expect(Math.min(pg, pk)).toBe(0);
        // Continuous: no step larger than a smooth fade over a few hundred pixels.
        expect(Math.abs(perakVisibility(state(line + 1, composition)) - pk)).toBeLessThan(0.01);
        expect(Math.abs(penangVisibility(state(line + 1, composition)) - pg)).toBeLessThan(0.01);
      }
    });
  }

  it('brings each world in whole by its arrival on portrait screens', () => {
    expect(perakVisibility(state(4000 + 357, 1))).toBe(1);
    expect(perakVisibility(state(4000 + 200, 1))).toBeGreaterThan(0);
    expect(perakVisibility(state(4000 + 200, 1))).toBeLessThan(1);
  });

  it('brings each world in over part of a screen on desktop', () => {
    expect(perakVisibility(state(4000 + 0.65 * viewport, 0))).toBe(1);
    expect(perakVisibility(state(4000 + 357, 0))).toBeGreaterThan(0.5);
  });

  it('keeps a short thread-only moment, longer on portrait screens', () => {
    const empty = (composition: number) => {
      let pixels = 0;
      for (let line = 3000; line <= 5000; line += 1) {
        const s = state(line, composition);
        if (Math.max(penangVisibility(s), perakVisibility(s)) < 0.05) pixels += 1;
      }
      return pixels / viewport;
    };
    expect(empty(0)).toBeGreaterThan(0.2);
    expect(empty(0)).toBeLessThan(0.4);
    expect(empty(1)).toBeGreaterThan(empty(0));
    expect(empty(1)).toBeLessThan(0.6);
  });
});

describe('portrait establishing compositions', () => {
  it('leaves every screen that is not portrait with exactly the desktop poses', () => {
    for (const aspect of [1, 1.2, 4 / 3, 16 / 10, 16 / 9, 2.2]) {
      expect(portraitFactor(aspect)).toBe(0);
      expect(posesForComposition(portraitFactor(aspect))).toBe(cameraPoses);
    }
  });

  it('leaves the desktop framing exactly as it was', () => {
    const smoothstep = (t: number) => t * t * (3 - 2 * t);
    const { portrait, landscape } = FRAMING;
    for (const aspect of [1, 4 / 3, 16 / 10, 16 / 9]) {
      const t = smoothstep(
        Math.min(1, Math.max(0, (aspect - portrait.aspect) / (landscape.aspect - portrait.aspect))),
      );
      const expected = portrait.shiftY * (1 - t) + landscape.shiftY * t;
      expect(frameForAspect(aspect).shiftY).toBe(expected);
      expect(frameForAspect(aspect, 0).shiftY).toBe(expected);
    }
  });

  it('uses the portrait orbits for the chapters only, on portrait screens', () => {
    expect(portraitFactor(390 / 844)).toBe(1);
    const poses = posesForComposition(portraitFactor(390 / 844));
    expect(poses.map((pose) => pose.section)).toEqual(cameraPoses.map((pose) => pose.section));
    for (const [index, pose] of poses.entries()) {
      const chapter = ['penang', 'perak', 'kuala-lumpur'].includes(pose.section);
      const expected = chapter ? portraitCameraPoses[index]! : cameraPoses[index]!;
      expect(pose.position).toEqual(expected.position);
      expect(pose.target).toEqual(expected.target);
      expect(pose.via).toBe(cameraPoses[index]!.via);
    }
  });

  it('keeps the desktop camera at 64rem and wider, even on a portrait screen', () => {
    const media = (narrow: boolean) =>
      ({
        innerWidth: narrow ? 768 : 1024,
        innerHeight: 1366,
        matchMedia: () => ({ matches: narrow }),
      }) as unknown as Window;
    expect(viewportComposition(media(false))).toBe(0);
    expect(viewportComposition(media(true))).toBe(1);
  });

  it('blends towards the portrait orbits without a jump as the screen turns portrait', () => {
    let previous = portraitFactor(1);
    for (let aspect = 1; aspect >= 0.7; aspect -= 0.005) {
      const factor = portraitFactor(aspect);
      expect(factor).toBeGreaterThanOrEqual(previous);
      expect(factor - previous).toBeLessThan(0.05);
      previous = factor;
    }
    expect(previous).toBe(1);
  });
});
