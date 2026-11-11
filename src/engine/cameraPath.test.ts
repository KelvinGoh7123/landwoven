import { describe, expect, it } from 'vitest';
import { cameraPoses } from '../content/cameraPath.ts';
import {
  klVisibility,
  penangVisibility,
  perakVisibility,
  sampleCamera,
  thresholdVisibility,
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
      // A jump would be whole world units; the longest blend (the epilogue pull-back)
      // moves well under 0.1 per 0.001 of progress.
      expect(distance(next.position, previous.position)).toBeLessThan(0.1);
      expect(distance(next.target, previous.target)).toBeLessThan(0.1);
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

  it('shows the Penang street from the threshold crossing until the way to Perak', () => {
    expect(penangVisibility(0.5)).toBe(0); // held hero pose
    expect(penangVisibility(1)).toBe(1); // crossing the threshold
    expect(penangVisibility(1.5)).toBe(1); // held Penang pose
    expect(penangVisibility(2.5)).toBe(0); // held Perak pose
    // Reduced motion: shown for the whole Penang section only.
    expect([0.9, 1, 1.99, 2].map((p) => penangVisibility(p, true))).toEqual([0, 1, 1, 0]);
  });

  it('shows the Perak valley after the Penang street and gone before Kuala Lumpur', () => {
    expect(perakVisibility(1.5)).toBe(0); // held Penang pose
    expect(perakVisibility(2.5)).toBe(1); // held Perak pose
    expect(perakVisibility(3.5)).toBe(0); // held Kuala Lumpur pose
    // Never both at full strength: Penang is gone before Perak is fully in.
    for (let p = 1.5; p <= 2.5; p += 0.05) {
      expect(Math.min(penangVisibility(p), perakVisibility(p))).toBeLessThan(0.5);
    }
    expect([1.99, 2, 2.99, 3].map((p) => perakVisibility(p, true))).toEqual([0, 1, 1, 0]);
  });

  it('shows the Kuala Lumpur city after the Perak valley and gone by the epilogue', () => {
    expect(klVisibility(2.5)).toBe(0); // held Perak pose
    expect(klVisibility(3.5)).toBe(1); // held Kuala Lumpur pose
    expect(klVisibility(4.5)).toBe(0); // held epilogue pose
    // Never both at full strength: Perak is mostly gone before the city is fully in.
    for (let p = 2.5; p <= 3.5; p += 0.05) {
      expect(Math.min(perakVisibility(p), klVisibility(p))).toBeLessThan(0.5);
    }
    expect([2.99, 3, 3.99, 4].map((p) => klVisibility(p, true))).toEqual([0, 1, 1, 0]);
  });
});
