/**
 * Phase 7B: Penang's travelling camera. The stations' order and anchors, the reduced
 * motion stills, and that the camera never passes through a shophouse while the street
 * is shown (the volumes come from the street's own layout, content/penang.ts).
 */
import { describe, expect, it } from 'vitest';
import { cameraPoses, type CameraPose, type Vec3 } from '../content/cameraPath.ts';
import { PENANG_STREET } from '../content/penang.ts';
import { journeyKeyframes, milestoneKey, parseMilestoneKey } from './cameraJourney.ts';
import { posesForComposition, sampleCamera } from './cameraPath.ts';

const penang = cameraPoses[1] as CameraPose;
const stations = penang.stations ?? [];

/** Each row's whole building volume (masses, eaves and roofs), with a small margin. */
const volumes = PENANG_STREET.rows.map((row) => {
  const length = row.units.reduce((sum, unit) => sum + unit.width, 0);
  const tallest = Math.max(...row.units.map((u) => u.storeys));
  const top =
    PENANG_STREET.groundY +
    PENANG_STREET.groundStorey +
    (tallest - 1) * PENANG_STREET.upperStorey +
    PENANG_STREET.roof.rise +
    0.25; // parapets and gables
  const eave = PENANG_STREET.roof.eave + 0.05;
  const back = row.frontX - row.facing * PENANG_STREET.depth;
  const front = row.frontX + row.facing * eave;
  return {
    x: [Math.min(back, front), Math.max(back, front)],
    y: [PENANG_STREET.groundY - 1, top],
    z: [row.startZ - length - 0.1, row.startZ + 0.1],
  };
});
/** Horizontal distance from the nearest row the point is below the top of (∞ if none). */
const clearance = ([x, y, z]: Vec3) =>
  Math.min(
    ...volumes.map((v) => {
      if (y >= v.y[1]!) return Infinity;
      const dx = Math.max(v.x[0]! - x, 0, x - v.x[1]!);
      const dz = Math.max(v.z[0]! - z, 0, z - v.z[1]!);
      return Math.hypot(dx, dz);
    }),
  );
/**
 * Milestone layouts: the fallback, those measured at 1024, 1440 and 1920 and with 200% text
 * (Phase 7B verification), and stations held early or later than measured.
 */
const layouts = [
  {},
  { 'penang-passage@0.7': 1.6, 'penang-features-heading': 1.696 },
  { 'penang-passage@0.7': 1.63, 'penang-features-heading': 1.732 },
  { 'penang-passage@0.7': 1.65, 'penang-features-heading': 1.75 },
  { 'penang-passage@0.7': 1.55, 'penang-features-heading': 1.621 },
  { 'penang-passage@0.7': 1.53, 'penang-features-heading': 1.6 },
  { 'penang-passage@0.7': 1.68, 'penang-features-heading': 1.78 },
];
/** The journey without Penang's stations (Phase 7A compatibility; Kuala Lumpur's kept). */
const withoutStations = (poses: readonly CameraPose[]) =>
  poses.map((pose) => {
    if (pose.section !== 'penang') return pose;
    const plain = { ...pose };
    delete plain.stations;
    return plain;
  });

const inside = ([x, y, z]: Vec3) =>
  volumes.some(
    (v) => x > v.x[0]! && x < v.x[1]! && y > v.y[0]! && y < v.y[1]! && z > v.z[0]! && z < v.z[1]!,
  );

describe("Penang's camera stations", () => {
  it('follow the arrival in story order, each anchored to a stable element id', () => {
    expect(
      stations.map((s) => (s.milestone === 'middle' ? 'middle' : milestoneKey(s.milestone))),
    ).toEqual(['penang-passage@0.7', 'penang-features-heading']);
    const keyframes = journeyKeyframes(cameraPoses).filter((k) => k.section === 1);
    expect(keyframes.map((k) => k.primary)).toEqual([true, false, false]);
    for (let i = 1; i < keyframes.length; i += 1) {
      expect(keyframes[i]!.at).toBeGreaterThan(keyframes[i - 1]!.at);
    }
    expect(parseMilestoneKey('penang-features@0.7')).toEqual({
      element: 'penang-features',
      offset: 0.7,
    });
    expect(parseMilestoneKey('penang-passage')).toEqual({ element: 'penang-passage', offset: 0 });
  });

  it('never put the camera inside a shophouse, on desktop or phones, at any milestone layout', () => {
    // The volumes do catch a camera inside the far or near row.
    expect(inside([-2.6, -1.5, -12])).toBe(true);
    expect(inside([0.4, -1.5, -13])).toBe(true);
    expect(inside([-1.1, -1.5, -12])).toBe(false); // over the road
    // From the arrival to Perak's pose, for every layout below.
    for (const factor of [0, 0.5, 1]) {
      const poses = posesForComposition(factor);
      for (const milestones of layouts) {
        for (let p = 1.5; p <= 2.5; p += 0.0025) {
          const { position } = sampleCamera(p, poses, { milestones });
          expect([factor, p, inside(position)]).toEqual([factor, p, false]);
          // Nor brushes past one: at least 0.3 units away below the roofline.
          expect(clearance(position)).toBeGreaterThan(0.3);
        }
      }
    }
  });

  it('under reduced motion, cut to the heritage detail only from its milestone, never travel', () => {
    const milestones = { 'penang-features-heading': 1.7 };
    const options = { discrete: true, stills: true, milestones };
    const primary = sampleCamera(1.4, cameraPoses, { discrete: true });
    expect(sampleCamera(1.2, cameraPoses, options)).toEqual(primary);
    expect(sampleCamera(1.69, cameraPoses, options)).toEqual(primary);
    const still = sampleCamera(1.7, cameraPoses, options);
    expect(still.position).toEqual(stations[1]!.position);
    expect(sampleCamera(1.99, cameraPoses, options)).toEqual(still);
    // The passage and the drift are never shown as stills.
    expect(stations.filter((s) => s.still)).toEqual([stations[1]]);
    // Without stills (phones, the low tier) reduced motion keeps the primary viewpoint.
    expect(sampleCamera(1.8, cameraPoses, { discrete: true, milestones })).toEqual(primary);
  });
});

describe("Penang's exit rejoins the original flight to Perak", () => {
  it("is exactly main's camera from Perak's start, on desktop and phones, at any layout", () => {
    for (const factor of [0, 0.5, 1]) {
      const poses = posesForComposition(factor);
      const plain = withoutStations(poses);
      for (const milestones of layouts) {
        for (let p = 2; p <= 4.5; p += 0.01) {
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

  it('leaves the detail (C) at rest and meets the original flight without a jump or a kink', () => {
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
        const c = milestones['penang-features-heading'] as number;
        expect(speed(poses, c + h, milestones)).toBeLessThan(0.5);
        // Velocity at the boundary matches the original flight's (no kink).
        expect(speed(poses, 2 - 2 * h, milestones)).toBeCloseTo(speed(plain, 2, {}), 0);
        // No jump anywhere in the exit: small steps of progress, small steps of camera.
        let previous = sampleCamera(c, poses, { milestones }).position;
        for (let p = c; p <= 2.05; p += 0.001) {
          const { position } = sampleCamera(p, poses, { milestones });
          const step = Math.hypot(...position.map((v, i) => v - (previous[i] as number)));
          expect(step).toBeLessThan(0.1);
          previous = position;
        }
      }
    }
  });

  it('is opt-in: only the rejoining station carries it, and without travel nothing changes', () => {
    expect(stations.filter((s) => s.rejoin)).toEqual([stations[1]]);
    const keyframes = journeyKeyframes(cameraPoses).filter((k) => k.section === 1);
    expect(keyframes.filter((k) => k.rejoin).map((k) => k.point)).toEqual([stations[1]]);
    expect(journeyKeyframes(cameraPoses, { travel: false }).some((k) => k.rejoin)).toBe(false);
    for (let p = 0.5; p <= 4.5; p += 0.01) {
      // Without travel, no chapter's stations are used (Kuala Lumpur's included).
      const none = cameraPoses.map((pose) => {
        const plain = { ...pose };
        delete plain.stations;
        return plain;
      });
      expect(sampleCamera(p, cameraPoses, { travel: false })).toEqual(sampleCamera(p, none));
    }
  });
});
