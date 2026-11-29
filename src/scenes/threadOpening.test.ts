/**
 * The signature opening on the 3D Stage (Phase 6I.2): the handover from the hero's SVG
 * thread, the one-time draw-on and glint, and the frame driver's limits.
 */
import { PerspectiveCamera, Vector3, type WebGLProgramParametersWithUniforms } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  plyAmplitude,
  PLY_STROKE_PX,
  VIEW_H,
  VIEW_W,
  weavePoint,
} from '../components/story/firstThread.ts';
import { BRAID, THREAD_WEAVE, threadPoint } from '../content/cameraPath.ts';
import { OPENING_STAGE } from '../content/opening.ts';
import {
  createThreadOpeningUniforms,
  DRAWN,
  findJoinDepth,
  FREE,
  handoverAt,
  HIDDEN,
  measureJoin,
  OPENING_END,
  openingFrame,
  shouldDrawOn,
  startOpeningDriver,
  withThreadOpening,
} from './threadOpening.ts';

const { handover, draw, glint } = OPENING_STAGE;

describe('handoverAt', () => {
  it('holds the join with the thread whole at the top of the page', () => {
    expect(handoverAt(0)).toEqual({ hold: 1, show: 1, far: 1 });
  });

  it('shortens the thread as the hero scrolls up, clear of the chapter rail', () => {
    const far = (s: number) => handoverAt(s).far;
    expect(far(0.1)).toBeLessThan(1);
    expect(far(0.2)).toBeLessThan(far(0.1));
    expect(far(OPENING_STAGE.shorten.over)).toBeCloseTo(1 - OPENING_STAGE.shorten.by);
  });

  it('lets go only while the thread is unseen, so it never jumps or separates', () => {
    for (let s = 0; s <= 1; s += 0.01) {
      const { hold, show } = handoverAt(s);
      // While the join changes at all, the thread is not shown.
      if (hold > 0 && hold < 1) expect(show).toBe(0);
    }
    expect(handoverAt(handover.out[1]).show).toBe(0);
    expect(handoverAt(handover.release[1]).hold).toBe(0);
    expect(handoverAt(handover.in[0]).show).toBe(0);
  });

  it('is exactly as before Phase 6I.2 once the hero has scrolled away (from 0.7 of a screen)', () => {
    for (const s of [handover.in[1], 0.75, 1, 3]) expect(handoverAt(s)).toEqual(FREE);
    expect(handover.in[1]).toBeLessThanOrEqual(0.7);
  });

  it('changes continuously wherever the thread is seen (no snapping), in both directions', () => {
    let last = handoverAt(0);
    for (let s = 0.005; s <= 1; s += 0.005) {
      const next = handoverAt(s);
      expect(Math.abs(next.show - last.show)).toBeLessThan(0.1);
      expect(Math.abs(next.hold - last.hold)).toBeLessThan(0.2);
      // The length returns to full only while the thread is unseen.
      if (next.show > 0 || last.show > 0) expect(Math.abs(next.far - last.far)).toBeLessThan(0.05);
      last = next;
    }
  });
});

describe('openingFrame', () => {
  const joinZ = -0.5;

  it('shows nothing of the 3D thread before the draw begins', () => {
    expect(openingFrame(0, joinZ).front).toBe(HIDDEN);
    expect(openingFrame(draw.start - 1, joinZ).front).toBe(HIDDEN);
  });

  it('draws on from just short of the join into depth, then whole', () => {
    const start = openingFrame(draw.start, joinZ).front;
    expect(start).toBeGreaterThan(joinZ);
    const mid = openingFrame((draw.start + draw.end) / 2, joinZ).front;
    expect(mid).toBeLessThan(start);
    expect(mid).toBeGreaterThan(draw.to);
    expect(openingFrame(draw.end, joinZ).front).toBe(DRAWN);
  });

  it('runs one restrained glint from the join, once', () => {
    expect(openingFrame(glint.start, joinZ).glintGain).toBe(0);
    expect(openingFrame(glint.end, joinZ).glintGain).toBe(0);
    const peak = openingFrame((glint.start + glint.end) / 2, joinZ);
    expect(peak.glintGain).toBeCloseTo(glint.gain);
    expect(openingFrame(glint.start + 1, joinZ).glintZ).toBeCloseTo(joinZ, 1);
    expect(openingFrame(glint.end + 1000, joinZ).glintGain).toBe(0);
    // It begins as the SVG glint reaches the join, in that glint's last stretch
    // (layout.css: 1750ms + 700ms, eased; the join is ~0.9 of the braid's length).
    expect(glint.start).toBeGreaterThanOrEqual(1750 + 0.6 * 700);
    expect(glint.start).toBeLessThanOrEqual(1750 + 700);
  });

  it('draws on as the SVG braid reaches the join, not before (Phase 8D.1B)', () => {
    // layout.css: the plies draw out of the knot from 1230-1250ms over 480ms (ease-out),
    // reaching the join (anchor.t 0.93) in about the last third of their draw.
    expect(draw.start).toBeGreaterThanOrEqual(1230 + 480 * 0.6);
    expect(draw.start).toBeLessThanOrEqual(1250 + 480);
    expect(OPENING_END).toBe(glint.end);
  });
});

describe('shouldDrawOn', () => {
  const base = { sequence: true, reducedMotion: false, wide: true, scrollY: 0, now: 500 };

  it('plays with the hero sequence on a wide screen at the top of the page', () => {
    expect(shouldDrawOn(base)).toBe(true);
    expect(shouldDrawOn({ ...base, now: OPENING_STAGE.lateStart - 1 })).toBe(true);
  });

  it('shows the thread whole otherwise', () => {
    expect(shouldDrawOn({ ...base, sequence: false })).toBe(false); // deep link, saved Motion
    expect(shouldDrawOn({ ...base, reducedMotion: true })).toBe(false);
    expect(shouldDrawOn({ ...base, wide: false })).toBe(false); // phones: Stage hidden
    expect(shouldDrawOn({ ...base, scrollY: 400 })).toBe(false); // already scrolled
    expect(shouldDrawOn({ ...base, now: OPENING_STAGE.lateStart })).toBe(false); // slow Stage
  });
});

describe('startOpeningDriver', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const fake = () => {
    vi.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
      ],
    });
  };

  it('requests no frames at all when it does not play: the thread is simply whole', () => {
    fake();
    const uniforms = createThreadOpeningUniforms();
    const invalidate = vi.fn();
    startOpeningDriver(uniforms, invalidate, false);
    expect(uniforms.front.value).toBe(DRAWN);
    expect(invalidate).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(10_000);
    expect(invalidate).toHaveBeenCalledTimes(1);
  });

  it('waits on a timer until the draw, renders only until the glint ends, then stops', () => {
    fake();
    const uniforms = createThreadOpeningUniforms();
    const invalidate = vi.fn();
    startOpeningDriver(uniforms, invalidate, true);
    expect(uniforms.front.value).toBe(HIDDEN);
    const atStart = invalidate.mock.calls.length;

    vi.advanceTimersByTime(draw.start - 200);
    expect(invalidate.mock.calls.length).toBe(atStart); // no frames while waiting

    vi.advanceTimersByTime(OPENING_END - draw.start + 400);
    expect(uniforms.front.value).toBe(DRAWN);
    expect(uniforms.glintGain.value).toBe(0);
    const atEnd = invalidate.mock.calls.length;
    expect(atEnd).toBeGreaterThan(atStart + 60); // it did animate

    vi.advanceTimersByTime(5000);
    expect(invalidate.mock.calls.length).toBe(atEnd); // idle: nothing continuous
  });

  it('keeps time with the hero sequence: its clock starts at `origin`, not navigation', () => {
    fake();
    const uniforms = createThreadOpeningUniforms();
    const invalidate = vi.fn();
    const origin = 400;
    startOpeningDriver(uniforms, invalidate, true, origin);
    vi.advanceTimersByTime(draw.start + origin - 50);
    expect(uniforms.front.value).toBe(HIDDEN); // on the navigation clock it would be drawing
    vi.advanceTimersByTime(100);
    expect(uniforms.front.value).not.toBe(HIDDEN);
    vi.advanceTimersByTime(OPENING_END);
    expect(uniforms.front.value).toBe(DRAWN);
  });

  it('leaves the thread whole when cancelled part-way (motion reduced, unmounted)', () => {
    fake();
    const uniforms = createThreadOpeningUniforms();
    const invalidate = vi.fn();
    const cancel = startOpeningDriver(uniforms, invalidate, true);
    vi.advanceTimersByTime(draw.start + 300);
    expect(uniforms.front.value).not.toBe(DRAWN);
    cancel();
    expect(uniforms.front.value).toBe(DRAWN);
    expect(uniforms.glintGain.value).toBe(0);
    const calls = invalidate.mock.calls.length;
    vi.advanceTimersByTime(5000);
    expect(invalidate.mock.calls.length).toBe(calls);
  });
});

describe('findJoinDepth', () => {
  // A braid whose screen width falls with distance from a camera at z = 10.
  const width = (z: number) => 100 / (10 - z);

  it('finds the depth whose width matches', () => {
    const z = findJoinDepth(width, 12);
    expect(width(z)).toBeCloseTo(12, 3);
  });

  it('stays within the searched range', () => {
    const [near, far] = OPENING_STAGE.joinRange;
    expect(findJoinDepth(width, 1000)).toBe(near);
    expect(findJoinDepth(width, 0.001)).toBe(far);
  });
});

describe('measureJoin', () => {
  it('lands the 3D thread on the SVG joining point at the SVG braid width', () => {
    const size = { width: 1440, height: 900 };
    const camera = new PerspectiveCamera(36, size.width / size.height, 0.1, 90);
    camera.position.set(6.7, 1.1, 4.3);
    camera.lookAt(...threadPoint(-1));
    const rect = { left: 400, top: 500, width: VIEW_W, height: VIEW_H };
    const artwork = { getBoundingClientRect: () => rect } as unknown as Element;

    const join = measureJoin(camera, size, artwork);
    expect(join).not.toBeNull();
    const { joinZ, dx, dy } = join!;

    // The 3D braid's half-width on screen there equals the SVG braid's.
    camera.updateMatrixWorld();
    const depth = -new Vector3(...threadPoint(joinZ)).applyMatrix4(camera.matrixWorldInverse).z;
    const focal = size.height / (2 * Math.tan((18 * Math.PI) / 180));
    const half = ((BRAID.radius + BRAID.strandRadius) * focal) / depth;
    const t = OPENING_STAGE.anchor.t;
    expect(half).toBeCloseTo(plyAmplitude(t) * (rect.width / VIEW_W) + PLY_STROKE_PX / 2, 1);

    // Shifting the lens by (dx, dy) puts that point on the SVG's joining point.
    camera.setViewOffset(size.width, size.height, -dx, -dy, size.width, size.height);
    const p = new Vector3(...threadPoint(joinZ)).project(camera);
    const [ux, uy] = weavePoint(t);
    expect(((p.x + 1) / 2) * size.width).toBeCloseTo(rect.left + ux, 0);
    expect(((1 - p.y) / 2) * size.height).toBeCloseTo(rect.top + uy, 0);
  });

  it('does nothing while the artwork is not laid out', () => {
    const camera = new PerspectiveCamera(36, 1.6, 0.1, 90);
    const artwork = {
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }),
    } as unknown as Element;
    expect(measureJoin(camera, { width: 1440, height: 900 }, artwork)).toBeNull();
  });
});

describe('withThreadOpening', () => {
  const shader = () =>
    ({
      uniforms: {},
      vertexShader:
        '#include <common>\nvoid main() {\n#include <begin_vertex>\n#include <project_vertex>\n}',
      fragmentShader:
        '#include <common>\nvoid main() {\n#include <color_fragment>\n#include <emissivemap_fragment>\n}',
    }) as unknown as WebGLProgramParametersWithUniforms;

  it('tapers the plies around their own centre line, built from the same weave as threadPoint', () => {
    const s = shader();
    withThreadOpening(createThreadOpeningUniforms(), 0)(s);
    for (const value of Object.values(THREAD_WEAVE))
      expect(s.vertexShader).toContain(String(value));
    expect(s.vertexShader).toContain(String(BRAID.twist));
    expect(s.vertexShader).toContain(String(BRAID.radius));
    expect(s.vertexShader).toContain('transformed = lwPly');
  });

  it('leaves the knots’ geometry alone; everything shares the draw, join and glint uniforms', () => {
    const uniforms = createThreadOpeningUniforms();
    const knot = shader();
    withThreadOpening(uniforms, null)(knot);
    expect(knot.vertexShader).not.toContain('transformed = lwPly');
    expect(knot.uniforms.uLwFront).toBe(uniforms.front);
    expect(knot.uniforms.uLwJoin).toBe(uniforms.join);
    expect(knot.uniforms.uLwShow).toBe(uniforms.show);
    expect(knot.uniforms.uLwGlintGain).toBe(uniforms.glintGain);
    // No textures, no time: nothing in the shader moves by itself.
    expect(knot.fragmentShader).not.toMatch(/texture|uTime/);
  });

  it('is neutral at rest: join let go, shown, drawn whole, no glint', () => {
    const u = createThreadOpeningUniforms();
    expect([u.join.value, u.show.value, u.front.value, u.glintGain.value]).toEqual([
      0,
      1,
      DRAWN,
      0,
    ]);
  });
});
