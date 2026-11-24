import { describe, expect, it } from 'vitest';
import {
  cameraPoses,
  FADE,
  type CameraPose,
  type CameraWaypoint,
  type FadeWindow,
  type Vec3,
} from '../content/cameraPath.ts';
import {
  EDGE_MARGIN,
  journeyKeyframes,
  milestoneAt,
  milestoneElements,
  segmentAt,
} from './cameraJourney.ts';
import { posesForComposition, sampleCamera } from './cameraPath.ts';

/**
 * The camera sampler exactly as it was before Phase 7A (main at 28d25ba), kept as the
 * reference the compatibility journey must reproduce bit for bit.
 */
function referenceSample(progress: number, poses: readonly CameraPose[], discrete = false) {
  const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
  const smoothstep = (t: number) => t * t * (3 - 2 * t);
  const blend = <T extends readonly number[]>(a: T, b: T, t: number, via?: T): T =>
    a.map((start, i) => {
      const end = b[i] as number;
      if (!via) return lerp(start, end, t);
      const control = 2 * (via[i] as number) - (start + end) / 2;
      const u = 1 - t;
      if (t === 0) return start;
      if (t === 1) return end;
      return u * u * start + 2 * u * t * control + t * t * end;
    }) as unknown as T;
  const fadeFor = (point: CameraWaypoint): FadeWindow => {
    if (point.fade) return point.fade;
    const d = Math.hypot(
      point.position[0] - point.target[0],
      point.position[1] - point.target[1],
      point.position[2] - point.target[2],
    );
    return [d * FADE.near[0], d * FADE.near[1], d * FADE.far[0], d * FADE.far[1]];
  };
  const ordered = ([a, b, c, d]: FadeWindow): FadeWindow => {
    const nearEnd = Math.max(b, a + 0.01);
    const farStart = Math.max(c, nearEnd);
    return [a, nearEnd, farStart, Math.max(d, farStart + 0.01)];
  };
  const held = (pose: CameraPose, key: string) => ({
    position: pose.position,
    target: pose.target,
    fade: fadeFor(pose),
    key,
  });
  const count = poses.length;
  const p = Number.isFinite(progress) ? progress : 0;
  if (discrete) {
    const index = Math.min(count - 1, Math.max(0, Math.floor(p)));
    return held(poses[index] as CameraPose, `pose-${index}`);
  }
  const x = Math.min(count - 1, Math.max(0, p - 0.5));
  const index = Math.min(count - 2, Math.floor(x));
  if (count === 1 || index < 0) return held(poses[0] as CameraPose, 'pose-0');
  const from = poses[index] as CameraPose;
  const to = poses[index + 1] as CameraPose;
  const t = smoothstep(x - index);
  const via = from.via;
  return {
    position: blend(from.position, to.position, t, via?.position),
    target: blend(from.target, to.target, t, via?.target),
    fade: ordered(blend(fadeFor(from), fadeFor(to), t, via && fadeFor(via))),
    key: `blend-${index}-${t.toFixed(4)}`,
  };
}

/** Progress from before the hero to past the epilogue, finely, plus every boundary and middle. */
const grid = (() => {
  const values: number[] = [-1, Number.NaN, Number.POSITIVE_INFINITY, 6, 99];
  for (let i = -500; i <= 5500; i += 1) values.push(i / 1000);
  for (let k = 0; k <= 5; k += 1) values.push(k, k + 0.5, k - 1e-9, k + 1e-9);
  return values;
})();

/** The journey without Phase 7B's Penang stations: the approved pre-7B camera. */
const withoutStations = (poses: readonly CameraPose[]): CameraPose[] =>
  poses.map((pose) => {
    const plain = { ...pose };
    delete plain.stations;
    return plain;
  });

describe('compatibility journey (one station per chapter)', () => {
  it('puts one primary keyframe at the middle of every section, with the existing waypoints', () => {
    const keyframes = journeyKeyframes(cameraPoses, { travel: false });
    expect(keyframes.map((k) => [k.at, k.section, k.primary])).toEqual([
      [0, 0, true],
      [1, 1, true],
      [2, 2, true],
      [3, 3, true],
      [4, 4, true],
    ]);
    expect(keyframes.map((k) => k.via)).toEqual(cameraPoses.map((pose) => pose.via));
    const plain = journeyKeyframes(withoutStations(cameraPoses));
    expect(plain.map((k) => [k.at, k.section, k.primary, k.via])).toEqual(
      keyframes.map((k) => [k.at, k.section, k.primary, k.via]),
    );
  });

  it('reproduces the pre-Phase-7A camera exactly, on desktop and every portrait blend', () => {
    for (const factor of [0, 0.25, 0.6, 1]) {
      const poses = posesForComposition(factor);
      const plain = withoutStations(poses);
      for (const p of grid) {
        expect(sampleCamera(p, plain)).toEqual(referenceSample(p, plain));
        // Without travel (low tier) and under reduced motion, Penang's stations are ignored.
        expect(sampleCamera(p, poses, { travel: false })).toEqual(referenceSample(p, plain));
        expect(sampleCamera(p, poses, { discrete: true })).toEqual(referenceSample(p, plain, true));
      }
    }
  });

  it('ignores measured milestones no station refers to', () => {
    const milestones = { 'penang-beat-1': 1.7 };
    const plain = withoutStations(cameraPoses);
    for (const p of [0.2, 1.3, 1.75, 2.5, 3.9]) {
      expect(sampleCamera(p, plain, { milestones })).toEqual(referenceSample(p, plain));
    }
  });

  it('changes only Penang, Perak after its arrival and Kuala Lumpur when travelling (Phases 7B–7D)', () => {
    const plain = withoutStations(cameraPoses);
    // Up to Penang's arrival, from Perak's start to its arrival (its middle), from Kuala
    // Lumpur's start to its arrival, and from the epilogue's start on, the journey is the
    // approved one.
    const approved = (g: number) =>
      g <= 1.5 || (g >= 2 && g <= 2.5) || (g >= 3 && g <= 3.5) || g >= 4;
    for (const p of grid.filter(approved)) {
      // Same pose and fade; only the internal segment key counts Penang's extra keyframes.
      const unkeyed = ({ position, target, fade }: ReturnType<typeof sampleCamera>) => ({
        position,
        target,
        fade,
      });
      expect([p, unkeyed(sampleCamera(p, cameraPoses))]).toEqual([
        p,
        unkeyed(referenceSample(p, plain)),
      ]);
    }
    expect(milestoneElements(cameraPoses)).toEqual([
      'penang-passage@0.7',
      'penang-features-heading',
      'perak-passage@0.75',
      'kuala-lumpur-passage@0.7',
      'kuala-lumpur-features-heading',
    ]);
  });
});

// A small synthetic journey: three sections, the middle one with stations.
const at = (x: number): Vec3 => [x, 0, 0];
const point = (x: number): CameraWaypoint => ({
  position: at(x),
  target: at(x - 5),
  fade: [1, 2, 3, 4],
});
const journey = (
  stations: CameraPose['stations'],
  extra: Partial<CameraPose> = {},
): CameraPose[] => [
  { section: 'a', ...point(0) },
  { section: 'b', ...point(10), ...extra, ...(stations ? { stations } : {}) },
  { section: 'c', ...point(20) },
];
const station = (x: number, element: string, fallback: number) => ({
  ...point(x),
  milestone: { element, fallback },
});

describe('milestones', () => {
  it('places "middle" at exactly k, a measured element at its progress, else its fallback', () => {
    expect(milestoneAt(undefined, 3)).toBe(3);
    expect(milestoneAt('middle', 3)).toBe(3);
    expect(milestoneAt({ element: 'x', fallback: 0.8 }, 1, { x: 1.25 })).toBe(0.75);
    expect(milestoneAt({ element: 'x', fallback: 0.8 }, 1)).toBeCloseTo(1.3, 12);
    expect(milestoneAt({ element: 'x', fallback: 0.8 }, 1, { x: Number.NaN })).toBeCloseTo(1.3, 12);
  });

  it('rejects a milestone outside its own section or on its edge', () => {
    expect(milestoneAt({ element: 'x', fallback: 0.5 }, 1, { x: 2.4 })).toBeNaN();
    expect(milestoneAt({ element: 'x', fallback: 0.5 }, 1, { x: 0.9 })).toBeNaN();
    expect(milestoneAt({ element: 'x', fallback: 0.5 }, 1, { x: 1 + EDGE_MARGIN / 2 })).toBeNaN();
    expect(milestoneAt({ element: 'x', fallback: 0 }, 1)).toBeNaN();
  });

  it('lists the element ids stations refer to, once each', () => {
    const poses = journey([station(12, 'beat-2', 0.7), station(14, 'beat-2', 0.9)], {
      milestone: { element: 'beat-1', fallback: 0.3 },
    });
    expect(milestoneElements(poses)).toEqual(['beat-1', 'beat-2']);
  });
});

describe('multi-position chapters', () => {
  const poses = journey([station(15, 'beat-3', 0.8)]);
  const milestones = { 'beat-3': 1.75 };

  it('adds each station as a keyframe within its section, in milestone order', () => {
    const keyframes = journeyKeyframes(poses, { milestones });
    expect(keyframes.map((k) => [k.at, k.section, k.primary])).toEqual([
      [0, 0, true],
      [1, 1, true],
      [1.25, 1, false],
      [2, 2, true],
    ]);
  });

  it('holds the primary pose and the station exactly at their milestones', () => {
    expect(sampleCamera(1.5, poses, { milestones }).position).toEqual(at(10));
    expect(sampleCamera(1.75, poses, { milestones }).position).toEqual(at(15));
    expect(sampleCamera(2.5, poses, { milestones }).position).toEqual(at(20));
  });

  it('moves continuously and monotonically between them, with no jump', () => {
    let previous = sampleCamera(0, poses, { milestones }).position[0];
    for (let i = 1; i <= 3000; i += 1) {
      const x = sampleCamera(i / 1000, poses, { milestones }).position[0];
      expect(x).toBeGreaterThanOrEqual(previous);
      expect(x - previous).toBeLessThan(0.1);
      previous = x;
    }
  });

  it('retraces the same path when scrolling back (a pure function of progress)', () => {
    const forward = Array.from({ length: 301 }, (_, i) =>
      sampleCamera(i / 100, poses, { milestones }),
    );
    const backward = Array.from({ length: 301 }, (_, i) =>
      sampleCamera((300 - i) / 100, poses, { milestones }),
    ).reverse();
    expect(backward).toEqual(forward);
  });

  it('uses the fallback before the layout is measured', () => {
    expect(sampleCamera(1.8, poses).position).toEqual(at(15));
  });

  it('holds the primary viewpoint only without travel (low tier) and under reduced motion', () => {
    const plain = journey(undefined);
    for (const p of [0.7, 1.2, 1.6, 1.75, 1.9, 2.3]) {
      expect(sampleCamera(p, poses, { milestones, travel: false })).toEqual(sampleCamera(p, plain));
      expect(sampleCamera(p, poses, { milestones, discrete: true })).toEqual(
        sampleCamera(p, plain, { discrete: true }),
      );
    }
  });

  it('drops invalid stations rather than reversing or jumping', () => {
    const outside = journey([station(15, 'far', 0.8)]);
    expect(journeyKeyframes(outside, { milestones: { far: 2.6 } })).toHaveLength(3);
    // Closer than the minimum gap to the primary pose (held at 1.5): the primary wins.
    const crowded = journey([station(15, 'near', 0.5)]);
    const keyframes = journeyKeyframes(crowded, { milestones: { near: 1.505 } });
    expect(keyframes.map((k) => k.primary)).toEqual([true, true, true]);
  });

  it('never drops a primary pose, even with an invalid milestone', () => {
    const poses2 = journey(undefined, { milestone: { element: 'gone', fallback: 0 } });
    const keyframes = journeyKeyframes(poses2);
    expect(keyframes.map((k) => k.at)).toEqual([0, 1, 2]);
  });

  it("gives the section's departure waypoint to its last keyframe", () => {
    const via = point(30);
    const keyframes = journeyKeyframes(journey([station(15, 'b3', 0.8)], { via }));
    expect(keyframes.map((k) => k.via)).toEqual([undefined, undefined, via, undefined]);
  });

  it('holds the ends before the first and after the last keyframe', () => {
    expect(sampleCamera(-3, poses, { milestones }).position).toEqual(at(0));
    expect(sampleCamera(9, poses, { milestones }).position).toEqual(at(20));
  });

  it('finds the segment for any progress inside the keyframes', () => {
    const keyframes = journeyKeyframes(poses, { milestones });
    expect([0, 0.99, 1, 1.24, 1.25, 1.9, 2].map((x) => segmentAt(keyframes, x))).toEqual([
      0, 0, 1, 1, 2, 2, 2,
    ]);
  });
});
