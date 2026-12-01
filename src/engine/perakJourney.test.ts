/**
 * Phase 7D (proof of concept): Perak's geological-scale viewpoint, station B. Its anchor
 * and order, the unchanged arrival, the camera's clearance from the actual landscape
 * (massifs, ranges and valley floor, built as in the scene), the gold thread and the
 * Perak knot in frame, reduced motion keeping the arrival, and the exit rejoining the
 * original flight to Kuala Lumpur.
 */
import {
  BufferGeometry,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Raycaster,
  Vector3,
} from 'three';
import { afterAll, describe, expect, it } from 'vitest';
import {
  cameraPoses,
  KNOT_DEPTHS,
  threadPoint,
  type CameraPose,
  type Vec3,
} from '../content/cameraPath.ts';
import { PERAK_LANDSCAPE } from '../content/perak.ts';
import { buildLandscape } from '../scenes/perak/landscape.ts';
import { SURFACE } from '../scenes/perak/landscapeMaterial.ts';
import { QUALITY } from './quality.ts';
import { journeyKeyframes, milestoneKey } from './cameraJourney.ts';
import { frameForAspect, posesForComposition, sampleCamera } from './cameraPath.ts';

const perak = cameraPoses[2] as CameraPose;
const stations = perak.stations ?? [];
const B = 'perak-passage@0.75';

/**
 * Milestone layouts: the fallback, those measured at 1920, 1440, 1280, 1024, 768 × 1024,
 * 390 and 320, at 1440 and 390 with 200% text (Phase 7D.1B, with the landscape reveal),
 * and a station held a little earlier or later.
 */
const layouts: Readonly<Record<string, number>>[] = [
  {},
  { [B]: 2.6576 },
  { [B]: 2.648 },
  { [B]: 2.6457 },
  { [B]: 2.6425 },
  { [B]: 2.6261 },
  { [B]: 2.6169 },
  { [B]: 2.5993 },
  { [B]: 2.6103 },
  { [B]: 2.5628 },
  { [B]: 2.55 },
  { [B]: 2.8 },
];

/** The journey without any chapter's stations: main's camera (Phase 7A compatibility). */
const withoutStations = (poses: readonly CameraPose[]) =>
  poses.map((pose) => {
    const plain = { ...pose };
    delete plain.stations;
    return plain;
  });

// The landscape as the scene builds it (the standard tier; every tier has the same forms).
const { geometry } = buildLandscape(QUALITY.standard.perak);
const landscape = new Mesh(geometry as BufferGeometry, new MeshBasicMaterial());
landscape.updateMatrixWorld();
const vertices = geometry.getAttribute('position');
const raycaster = new Raycaster();
const down = new Vector3(0, -1, 0);
afterAll(() => geometry.dispose());

/** Height of the camera above whatever surface lies directly beneath it. */
const heightAbove = ([x, y, z]: Vec3) => {
  raycaster.set(new Vector3(x, y + 50, z), down);
  const hit = raycaster.intersectObject(landscape)[0];
  return y - (hit ? hit.point.y : PERAK_LANDSCAPE.groundY);
};
/** Distance from the camera to the nearest point of the landscape's surface (vertices). */
const nearest = ([x, y, z]: Vec3) => {
  let best = Infinity;
  for (let i = 0; i < vertices.count; i += 1) {
    const d = Math.hypot(vertices.getX(i) - x, vertices.getY(i) - y, vertices.getZ(i) - z);
    if (d < best) best = d;
  }
  return best;
};
/**
 * Horizontal distance from the camera to the nearest point of any limestone massif (its
 * vertices, as built, including the forested apron and the relief).
 */
const surfaceKind = geometry.getAttribute('aSurface');
const massifClearance = ([x, , z]: Vec3) => {
  let best = Infinity;
  for (let i = 0; i < vertices.count; i += 1) {
    if (surfaceKind.getX(i) !== SURFACE.tower) continue;
    best = Math.min(best, Math.hypot(vertices.getX(i) - x, vertices.getZ(i) - z));
  }
  return best;
};
const massifs = PERAK_LANDSCAPE.massifs;

describe("Perak's geological-scale station (Phase 7D)", () => {
  it('follows the arrival, anchored to a stable element id, and always rejoins', () => {
    expect(
      stations.map((s) => (s.milestone === 'middle' ? 'middle' : milestoneKey(s.milestone))),
    ).toEqual([B]);
    for (const milestones of layouts) {
      const keyframes = journeyKeyframes(cameraPoses, { milestones }).filter(
        (k) => k.section === 2,
      );
      expect(keyframes.map((k) => k.primary)).toEqual([true, false]);
      expect(keyframes[1]!.at).toBeGreaterThan(keyframes[0]!.at);
      expect(keyframes[1]?.rejoin).toBeDefined();
    }
    // Not a reduced-motion still: reduced motion keeps the arrival composition.
    expect(stations.some((s) => s.still)).toBe(false);
  });

  it('keeps the arrival (and the flight to it) exactly as approved', () => {
    for (const milestones of layouts) {
      for (const factor of [0, 0.5, 1]) {
        const poses = posesForComposition(factor);
        const plain = withoutStations(poses);
        for (let p = 2; p <= 2.5; p += 0.01) {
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

  it('stays clear of the massifs, the ranges and the valley floor, on desktop and phones', () => {
    for (const factor of [0, 0.5, 1]) {
      const poses = posesForComposition(factor);
      for (const milestones of layouts) {
        for (let p = 2.5; p <= 3; p += 0.005) {
          const { position } = sampleCamera(p, poses, { milestones });
          expect([factor, p, heightAbove(position) > 0.6]).toEqual([factor, p, true]);
          expect([factor, p, nearest(position) > 0.6]).toEqual([factor, p, true]);
          expect([factor, p, massifClearance(position) > 3]).toEqual([factor, p, true]);
        }
      }
    }
  }, 30000);

  it('looks along the valley from under a unit above its floor, massifs above the eye line', () => {
    const [b] = stations;
    expect(b!.position[1] - PERAK_LANDSCAPE.groundY).toBeLessThan(1);
    expect(b!.position[1] - PERAK_LANDSCAPE.groundY).toBeGreaterThan(0.6);
    // Nearly level: it looks through the valley rather than down onto it.
    const [dx, dy, dz] = b!.target.map((v, i) => v - b!.position[i]!);
    expect(Math.abs(dy!) / Math.hypot(dx!, dz!)).toBeLessThan(0.05);
    // Every massif rises well above the eye; the great massif towers over it.
    const above = massifs.filter((m) => PERAK_LANDSCAPE.groundY + m.height > b!.position[1] + 0.3);
    expect(above.length).toBe(massifs.length);
    const tallest = Math.max(...massifs.filter((m) => m.z > -36).map((m) => m.height));
    expect(PERAK_LANDSCAPE.groundY + tallest - b!.position[1]).toBeGreaterThan(3);
  });

  it('keeps the gold thread and the Perak knot in frame and in focus', () => {
    // Wide and compact desktops (beside the text column) and phones (the whole width).
    const screens = [
      { width: 1440, height: 900, factor: 0, left: 0.47 },
      { width: 1024, height: 768, factor: 0, left: 0.5 },
      { width: 390, height: 844, factor: 1, left: 0.04 },
      { width: 320, height: 640, factor: 1, left: 0.04 },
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
      const station = stations[0]!;
      const view = factor > 0 && station.portrait ? station.portrait : station;
      const fade = view.fade ?? [0, 0, Infinity, Infinity];
      camera.position.set(...view.position);
      camera.lookAt(...view.target);
      camera.updateMatrixWorld();
      const inFrame = (p: Vec3) => {
        const d = new Vector3(...p).distanceTo(camera.position);
        const s = new Vector3(...p).project(camera);
        const [x, y] = [(s.x + 1) / 2, (1 - s.y) / 2];
        return (
          s.z < 1 && x > left && x < 0.98 && y > 0.15 && y < 0.95 && d > fade[1] && d < fade[2]
        );
      };
      let shown = 0;
      for (let z = -17; z >= -30; z -= 1) if (inFrame(threadPoint(z))) shown += 1;
      expect([width, shown >= 5]).toEqual([width, true]);
      expect([width, inFrame(threadPoint(KNOT_DEPTHS.perak))]).toEqual([width, true]);
    }
  });

  it('under reduced motion and without camera travel, keeps the arrival composition', () => {
    const milestones = { [B]: 2.64 };
    const primary = sampleCamera(2.5, cameraPoses, { discrete: true });
    for (const p of [2.3, 2.64, 2.9]) {
      expect(sampleCamera(p, cameraPoses, { discrete: true, stills: true, milestones })).toEqual(
        primary,
      );
    }
    const plain = withoutStations(cameraPoses);
    for (let p = 2; p <= 3; p += 0.05) {
      expect(sampleCamera(p, cameraPoses, { travel: false, milestones })).toEqual(
        sampleCamera(p, plain),
      );
    }
  });
});

describe("Perak's exit rejoins the original flight to Kuala Lumpur", () => {
  it("is exactly main's camera from Kuala Lumpur's start, on desktop and phones, at any layout", () => {
    for (const factor of [0, 0.5, 1]) {
      const poses = posesForComposition(factor);
      const plain = withoutStations(poses);
      for (const milestones of layouts) {
        for (let p = 3; p <= 3.5; p += 0.01) {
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

  it('travels to and from B without a jump, and meets the original flight without a kink', () => {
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
        const b = milestones[B] as number;
        expect(speed(poses, b + h, milestones)).toBeLessThan(0.5);
        expect(speed(poses, 3 - 2 * h, milestones)).toBeCloseTo(speed(plain, 3, {}), 0);
        let previous = sampleCamera(2.5, poses, { milestones }).position;
        for (let p = 2.5; p <= 3.05; p += 0.001) {
          const { position } = sampleCamera(p, poses, { milestones });
          const step = Math.hypot(...position.map((v, i) => v - (previous[i] as number)));
          expect([p, step < 0.2]).toEqual([p, true]);
          previous = position;
        }
      }
    }
  });
});
