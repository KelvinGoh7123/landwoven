/**
 * Phase 7C: Kuala Lumpur's travelling camera. The stations' order and anchors, the gold
 * thread in frame at both new viewpoints, the camera's distance from the kampung and the
 * towers (from the city's own layout, content/kualaLumpur.ts), the reduced-motion still,
 * and the exit rejoining the original flight to the epilogue.
 */
import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { cameraPoses, threadPoint, type CameraPose, type Vec3 } from '../content/cameraPath.ts';
import { KL_CITY } from '../content/kualaLumpur.ts';
import { buildCity } from '../scenes/kuala-lumpur/city.ts';
import { QUALITY, QUALITY_TIERS } from './quality.ts';
import { journeyKeyframes, milestoneKey } from './cameraJourney.ts';
import { frameForAspect, posesForComposition, sampleCamera } from './cameraPath.ts';

const kl = cameraPoses[3] as CameraPose;
const stations = kl.stations ?? [];
const B = 'kuala-lumpur-passage@0.7';
const C = 'kuala-lumpur-features-heading';

/**
 * Milestone layouts: the fallback, those measured at 1440, 1024, 1920, 390 and 320, at
 * 1440 and 390 with 200% text (Phase 7C verification), and stations held earlier or later.
 */
const layouts: Readonly<Record<string, number>>[] = [
  {},
  { [B]: 3.6567, [C]: 3.7219 },
  { [B]: 3.625, [C]: 3.6898 },
  { [B]: 3.6746, [C]: 3.7412 },
  { [B]: 3.5553, [C]: 3.589 },
  { [B]: 3.5439, [C]: 3.5721 },
  { [B]: 3.5369, [C]: 3.5899 },
  { [B]: 3.5224, [C]: 3.5424 },
  { [B]: 3.62, [C]: 3.76 },
];

const G = KL_CITY.groundY;
/** Every house, tower, palm and tree as a vertical cylinder, with a small margin. */
const volumes = [
  ...KL_CITY.houses.map((h) => ({
    kind: 'house',
    x: h.x,
    z: h.z,
    r: Math.hypot(h.width, h.length) / 2 + 0.15,
    top: G + h.raise + h.wall + h.roofHeight + 0.05,
  })),
  ...KL_CITY.towers.map((t) => ({
    kind: 'tower',
    x: t.x,
    z: t.z,
    r: Math.hypot(t.width, t.depth) / 2 + 0.1,
    top: G + t.height,
  })),
  ...KL_CITY.palms.map((p) => ({ kind: 'palm', x: p.x, z: p.z, r: 0.7, top: G + p.height + 0.15 })),
  ...KL_CITY.trees.map((t) => ({
    kind: 'tree',
    x: t.x,
    z: t.z,
    r: t.radius + 0.05,
    top: G + t.height + 0.2,
  })),
];
/** Distance from the camera to the nearest volume of a kind. */
const clearance = ([x, y, z]: Vec3, kind: string) =>
  Math.min(
    ...volumes
      .filter((v) => v.kind === kind)
      .map((v) =>
        Math.hypot(Math.max(0, Math.hypot(x - v.x, z - v.z) - v.r), Math.max(0, y - v.top)),
      ),
  );

/** The journey without any chapter's stations: main's camera (Phase 7A compatibility). */
const withoutStations = (poses: readonly CameraPose[]) =>
  poses.map((pose) => {
    const plain = { ...pose };
    delete plain.stations;
    return plain;
  });

describe("Kuala Lumpur's camera stations", () => {
  it('follow the arrival in story order, each anchored to a stable element id', () => {
    expect(
      stations.map((s) => (s.milestone === 'middle' ? 'middle' : milestoneKey(s.milestone))),
    ).toEqual([B, C]);
    for (const milestones of layouts) {
      const keyframes = journeyKeyframes(cameraPoses, { milestones }).filter(
        (k) => k.section === 3,
      );
      expect(keyframes[0]?.primary).toBe(true);
      for (let i = 1; i < keyframes.length; i += 1) {
        expect(keyframes[i]!.at).toBeGreaterThan(keyframes[i - 1]!.at);
      }
      // The exit (C) is always kept, so the camera always rejoins.
      expect(keyframes.at(-1)?.point).toBe(stations[1]);
      expect(keyframes.at(-1)?.rejoin).toBeDefined();
    }
  });

  it('keep the arrival exactly as approved', () => {
    for (const milestones of layouts) {
      for (const factor of [0, 1]) {
        const poses = posesForComposition(factor);
        const { position, target, fade } = sampleCamera(3.5, poses, { milestones });
        const original = sampleCamera(3.5, withoutStations(poses));
        expect({ position, target, fade }).toEqual({
          position: original.position,
          target: original.target,
          fade: original.fade,
        });
      }
    }
  });

  it('keep clear of the houses, palms, trees and towers, on desktop and phones, at any layout', () => {
    // The volumes do catch a camera at a house or a tower.
    const house = KL_CITY.houses[0]!;
    expect(clearance([house.x, G + 0.5, house.z], 'house')).toBe(0);
    for (const factor of [0, 0.5, 1]) {
      const poses = posesForComposition(factor);
      for (const milestones of layouts) {
        for (let p = 3; p <= 4; p += 0.0025) {
          const { position } = sampleCamera(p, poses, { milestones });
          // The houses' simplified forms read as crude closer than about 2 units.
          expect([factor, p, clearance(position, 'house') > 2.5]).toEqual([factor, p, true]);
          expect(clearance(position, 'tower')).toBeGreaterThan(4);
          expect(clearance(position, 'palm')).toBeGreaterThan(2);
          expect(clearance(position, 'tree')).toBeGreaterThan(2);
          expect(position[1] - G).toBeGreaterThan(1.2);
        }
      }
    }
  });

  it('keep clear of the skyline as built (crowns, masts, podiums, mid-rise, distant)', () => {
    // Phase 8C.3B: the towers' measured extents on every tier, not only their layout.
    const skyline = QUALITY_TIERS.flatMap((tier) => buildCity(QUALITY[tier].kualaLumpur).skyline);
    const nearest = ([x, y, z]: Vec3) =>
      Math.min(
        ...skyline.map((b) =>
          Math.hypot(
            Math.max(0, Math.hypot(x - b.x, z - b.z) - b.radius),
            Math.max(0, y - (G + b.height)),
          ),
        ),
      );
    for (const factor of [0, 0.5, 1]) {
      const poses = posesForComposition(factor);
      for (const milestones of layouts) {
        for (let p = 3; p <= 4; p += 0.0025) {
          const { position } = sampleCamera(p, poses, { milestones });
          expect([factor, p, nearest(position) > 4]).toEqual([factor, p, true]);
        }
      }
    }
  });

  it('keep clear of the village as built (verandas, stairs, wings, canopies, fronds)', () => {
    // Phase 8C.3C: every house's and plant's measured extent on every tier, protruding
    // parts included, with the same thresholds as the layout volumes above (houses 2.5,
    // palms, trees and banana clumps 2).
    const village = QUALITY_TIERS.flatMap((tier) => buildCity(QUALITY[tier].kualaLumpur).village);
    const nearest = ([x, y, z]: Vec3, houses: boolean) =>
      Math.min(
        ...village
          .filter((p) => (p.kind === 'house') === houses)
          .map((p) =>
            Math.hypot(
              Math.max(0, Math.hypot(x - p.x, z - p.z) - p.radius),
              Math.max(0, y - (G + p.height)),
            ),
          ),
      );
    for (const factor of [0, 0.5, 1]) {
      const poses = posesForComposition(factor);
      for (const milestones of layouts) {
        for (let p = 3; p <= 4; p += 0.0025) {
          const { position } = sampleCamera(p, poses, { milestones });
          expect([factor, p, nearest(position, true) > 2.5]).toEqual([factor, p, true]);
          expect([factor, p, nearest(position, false) > 2]).toEqual([factor, p, true]);
        }
      }
    }
  });

  it('keep the gold thread in frame and in focus at both new viewpoints', () => {
    // Desktop (1440 × 900, beside the text column) and a phone (390 × 844, whole width).
    const screens = [
      { width: 1440, height: 900, factor: 0, left: 0.44 },
      { width: 390, height: 844, factor: 1, left: 0.04 },
    ];
    for (const { width, height, factor, left } of screens) {
      const framing = frameForAspect(width / height, factor);
      const camera = new PerspectiveCamera(framing.fov, width / height, 0.1, 200);
      camera.setViewOffset(
        width,
        height,
        -framing.shiftX * width,
        -framing.shiftY * height,
        width,
        height,
      );
      for (const station of stations) {
        const view = factor > 0 && station.portrait ? station.portrait : station;
        const fade = view.fade ?? [0, 0, Infinity, Infinity];
        camera.position.set(...view.position);
        camera.lookAt(...view.target);
        camera.updateMatrixWorld();
        let shown = 0;
        for (let z = -35; z >= -44; z -= 1) {
          const point = new Vector3(...threadPoint(z));
          const d = point.distanceTo(camera.position);
          const s = point.clone().project(camera);
          const [x, y] = [(s.x + 1) / 2, (1 - s.y) / 2];
          if (s.z < 1 && x > left && x < 0.98 && y > 0.1 && y < 0.98 && d > fade[1] && d < fade[2])
            shown += 1;
        }
        expect([width, station.milestone, shown >= 4]).toEqual([width, station.milestone, true]);
      }
    }
  });

  it('under reduced motion, cut to the skyline reveal only from its milestone, never travel', () => {
    const milestones = { [C]: 3.72 };
    const options = { discrete: true, stills: true, milestones };
    const primary = sampleCamera(3.4, cameraPoses, { discrete: true });
    expect(sampleCamera(3.2, cameraPoses, options)).toEqual(primary);
    expect(sampleCamera(3.71, cameraPoses, options)).toEqual(primary);
    const still = sampleCamera(3.72, cameraPoses, options);
    expect(still.position).toEqual(stations[1]!.position);
    expect(sampleCamera(3.99, cameraPoses, options)).toEqual(still);
    // Between two worlds (B) is a flight-only view, never shown as a still.
    expect(stations.filter((s) => s.still)).toEqual([stations[1]]);
    // Without stills (phones, the low tier) reduced motion keeps the primary viewpoint.
    expect(sampleCamera(3.8, cameraPoses, { discrete: true, milestones })).toEqual(primary);
  });
});

describe("Kuala Lumpur's exit rejoins the original flight to the epilogue", () => {
  it("is exactly main's camera from the epilogue's start, on desktop and phones, at any layout", () => {
    for (const factor of [0, 0.5, 1]) {
      const poses = posesForComposition(factor);
      const plain = withoutStations(poses);
      for (const milestones of layouts) {
        for (let p = 4; p <= 5; p += 0.01) {
          const { position, target, fade } = sampleCamera(p, poses, { milestones });
          const original = sampleCamera(p, plain);
          expect([p, position, target, fade]).toEqual([
            p,
            original.position,
            original.target,
            original.fade,
          ]);
        }
      }
    }
  });

  it('leaves the reveal (C) at rest and climbs without a stall, a jump or a kink', () => {
    const h = 1e-4;
    const speed = (poses: readonly CameraPose[], p: number, milestones: Record<string, number>) => {
      const a = sampleCamera(p - h, poses, { milestones }).position;
      const b = sampleCamera(p + h, poses, { milestones }).position;
      return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / (2 * h);
    };
    for (const factor of [0, 1]) {
      const poses = posesForComposition(factor);
      const plain = withoutStations(poses);
      for (const milestones of layouts.slice(1)) {
        const c = milestones[C] as number;
        expect(speed(poses, c + h, milestones)).toBeLessThan(0.5);
        // Velocity at the boundary matches the original flight's (no kink).
        expect(speed(poses, 4 - 2 * h, milestones)).toBeCloseTo(speed(plain, 4, {}), 0);
        // Once under way it never slows to a near halt before the boundary (the lurch a
        // rejoining station once had when it took the pose's departure waypoint as its own).
        const speeds: number[] = [];
        for (let p = c + 0.01; p <= 3.99; p += 0.002) speeds.push(speed(poses, p, milestones));
        const peak = speeds.indexOf(Math.max(...speeds));
        const later = speeds.slice(peak);
        expect(Math.min(...later)).toBeGreaterThan(0.25 * (speeds[peak] as number));
        // No jump anywhere in the exit: small steps of progress, small steps of camera.
        let previous = sampleCamera(c, poses, { milestones }).position;
        for (let p = c; p <= 4.05; p += 0.001) {
          const { position } = sampleCamera(p, poses, { milestones });
          const step = Math.hypot(...position.map((v, i) => v - (previous[i] as number)));
          // About 0.13 at most at the measured layouts (a jump would be whole world units).
          expect(step).toBeLessThan(0.2);
          previous = position;
        }
      }
    }
  });

  it('keeps its own exit waypoint; the departure waypoint shapes only the original flight', () => {
    const exit = journeyKeyframes(cameraPoses).find((k) => k.point === stations[1]);
    expect(exit?.via).toEqual(stations[1]!.via);
    expect(exit?.rejoin?.via).toEqual(kl.via);
    // Without travel (the low tier) the original departure is unchanged.
    const plain = journeyKeyframes(cameraPoses, { travel: false }).filter((k) => k.section === 3);
    expect(plain.map((k) => k.via)).toEqual([kl.via]);
  });
});
