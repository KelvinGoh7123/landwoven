/**
 * The signature opening on the 3D Stage, "Living Thread" (Phase 6I.2): the hero's SVG
 * thread handed over to the 3D thread at one joining point, the 3D thread drawing on from
 * it, and one travelling glint. The values are in content/opening.ts; DESIGN_SYSTEM.md §10.
 *
 * Everything here is either pure (timing, the handover's release and the search for the
 * joining depth, all unit-tested) or applied imperatively by StageCanvas: uniforms that
 * the thread's shaders read, and a lens shift on the camera. Nothing animates by itself;
 * the frame driver (`startOpeningDriver`) runs only between the draw's first and the
 * glint's last frame, once, and then the Stage is back to rendering on demand.
 */
import { Vector3, type PerspectiveCamera, type WebGLProgramParametersWithUniforms } from 'three';
import {
  PLY_STROKE_PX,
  plyAmplitude,
  VIEW_H,
  VIEW_W,
  weavePoint,
} from '../components/story/firstThread.ts';
import { BRAID, THREAD_WEAVE, threadPoint } from '../content/cameraPath.ts';
import { OPENING_STAGE } from '../content/opening.ts';

export type Uniform = { value: number };
const uniform = (value: number): Uniform => ({ value });

/** Shared by every thread mesh: what the opening needs from the camera rig and the driver. */
export interface ThreadOpeningUniforms {
  /** Depth of the joining point; towards the camera from it, the 3D thread is not drawn. */
  joinZ: Uniform;
  /** 1 while the join holds (the SVG thread is in view), 0 once the hero has scrolled away. */
  join: Uniform;
  /** The thread's opacity during the handover (1 otherwise). */
  show: Uniform;
  /** The draw-on front: the thread is drawn from the join to this depth. */
  front: Uniform;
  glintZ: Uniform;
  glintGain: Uniform;
}

/** A front beyond everything: the thread drawn whole. */
export const DRAWN = -1e4;
/** A front nearer than everything: nothing drawn yet. */
export const HIDDEN = 1e4;
/** The draw-on front's soft edge (world units). */
const EDGE = 0.7;

export function createThreadOpeningUniforms(): ThreadOpeningUniforms {
  return {
    joinZ: uniform(0),
    join: uniform(0),
    show: uniform(1),
    front: uniform(DRAWN),
    glintZ: uniform(0),
    glintGain: uniform(0),
  };
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 3;

/** The handover at `scrolled` screens of scroll (content/opening.ts, `handover`). */
export interface Handover {
  /** How far the join holds: the lens shift onto the SVG thread and the cut (1 → 0). */
  hold: number;
  /** The 3D thread's opacity: 1, fading out, unseen while the join lets go, then back. */
  show: number;
  /** The far-fade scale: shorter while the 3D thread follows the braid upwards. */
  far: number;
}

export function handoverAt(scrolled: number): Handover {
  const { handover, shorten } = OPENING_STAGE;
  const span = ([start, end]: readonly [number, number]) =>
    smooth((scrolled - start) / (end - start));
  const hold = 1 - span(handover.release);
  const show = scrolled < handover.release[1] ? 1 - span(handover.out) : span(handover.in);
  const far = 1 - shorten.by * clamp01(scrolled / shorten.over) * hold;
  return { hold, show, far };
}

/** Narrow screens, or the hero scrolled away: no handover, the Stage as before. */
export const FREE: Handover = { hold: 0, show: 1, far: 1 };

/** The draw-on front and the glint at time `t` (ms from the hero sequence's start). */
export function openingFrame(
  t: number,
  joinZ: number,
): { front: number; glintZ: number; glintGain: number } {
  const { draw, glint, fadeIn } = OPENING_STAGE;
  const drawn = (t - draw.start) / (draw.end - draw.start);
  // It starts just short of the join's fade-in, so nothing shows before the draw begins.
  const from = joinZ + fadeIn / 2 + EDGE;
  const front = drawn < 0 ? HIDDEN : drawn >= 1 ? DRAWN : lerp(from, draw.to, easeOut(drawn));
  const g = (t - glint.start) / (glint.end - glint.start);
  const glintGain = g > 0 && g < 1 ? glint.gain * Math.sin(Math.PI * g) : 0;
  return { front, glintZ: lerp(joinZ, glint.to, smooth(g)), glintGain };
}

/** The opening's last frame (ms): after it nothing moves. */
export const OPENING_END = OPENING_STAGE.glint.end;

/**
 * Whether the 3D side of the opening plays: only with the hero's own sequence (arrival at
 * the opening, motion allowed), on wide screens (the Stage is hidden on narrow heroes),
 * at the top of the page, and with a Stage that arrived in time. Otherwise the thread is
 * simply drawn whole.
 */
export function shouldDrawOn({
  sequence,
  reducedMotion,
  wide,
  scrollY,
  now,
}: {
  sequence: boolean;
  reducedMotion: boolean;
  wide: boolean;
  scrollY: number;
  now: number;
}): boolean {
  return sequence && !reducedMotion && wide && scrollY < 8 && now < OPENING_STAGE.lateStart;
}

/**
 * Runs the draw-on and the glint once: it waits (a timer, no frames) until the draw
 * begins, then requests frames only until the glint ends. Its clock starts with the hero's
 * CSS sequence (`origin`, on the navigation clock; openingSequence.ts), so the 3D thread
 * draws on as the SVG braid reaches the join. A Stage that arrives after the draw should
 * have begun starts it at once. Returns a cancel function, which also leaves the thread
 * drawn whole.
 */
export function startOpeningDriver(
  uniforms: ThreadOpeningUniforms,
  invalidate: () => void,
  play: boolean,
  origin = 0,
): () => void {
  const finish = () => {
    uniforms.front.value = DRAWN;
    uniforms.glintGain.value = 0;
    invalidate();
  };
  if (!play) {
    finish();
    return () => {};
  }
  const { draw } = OPENING_STAGE;
  const shift = Math.max(0, performance.now() - origin - draw.start);
  const at = () => performance.now() - origin - shift;
  const apply = (t: number) => {
    const frame = openingFrame(t, uniforms.joinZ.value);
    uniforms.front.value = frame.front;
    uniforms.glintZ.value = frame.glintZ;
    uniforms.glintGain.value = frame.glintGain;
    invalidate();
  };
  // Hidden until the draw begins.
  apply(draw.start - 1);
  let frame = 0;
  const tick = () => {
    const t = at();
    if (t >= OPENING_END) {
      finish();
      return;
    }
    apply(t);
    frame = requestAnimationFrame(tick);
  };
  const timer = window.setTimeout(tick, Math.max(0, draw.start - at()));
  return () => {
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
    finish();
  };
}

/**
 * The depth where the 3D braid's width on screen matches `target` (px): `width(z)`
 * shrinks with distance, so a bisection over OPENING_STAGE.joinRange finds it. Clamped to
 * the range ends.
 */
export function findJoinDepth(width: (z: number) => number, target: number): number {
  let [near, far] = OPENING_STAGE.joinRange as readonly [number, number];
  if (width(near) <= target) return near;
  if (width(far) >= target) return far;
  for (let i = 0; i < 24; i++) {
    const mid = (near + far) / 2;
    if (width(mid) > target) near = mid;
    else far = mid;
  }
  return (near + far) / 2;
}

const point = new Vector3();

/**
 * Where the 3D thread joins the SVG thread for the camera's current pose and lens: the
 * joining depth (where the 3D braid is as wide on screen as the SVG braid) and how far, in
 * CSS px, that point of the 3D thread must move to land on the SVG braid's joining point.
 * Null when the artwork is not laid out.
 */
export function measureJoin(
  camera: PerspectiveCamera,
  size: { width: number; height: number },
  artwork: Element,
): { joinZ: number; dx: number; dy: number } | null {
  const rect = artwork.getBoundingClientRect();
  if (rect.width === 0 || size.height === 0) return null;
  const { anchor, widthMatch } = OPENING_STAGE;
  const [ux, uy] = weavePoint(anchor.t);
  const ax = rect.left + (ux / VIEW_W) * rect.width;
  const ay = rect.top + (uy / VIEW_H) * rect.height;
  const target = ((plyAmplitude(anchor.t) / VIEW_W) * rect.width + PLY_STROKE_PX / 2) * widthMatch;

  camera.updateMatrixWorld();
  const focal = size.height / (2 * Math.tan(((camera.fov / 2) * Math.PI) / 180));
  const reach = BRAID.radius + BRAID.strandRadius;
  const width = (z: number) => {
    const depth = -point.set(...threadPoint(z)).applyMatrix4(camera.matrixWorldInverse).z;
    return depth > 0 ? (reach * focal) / depth : Number.POSITIVE_INFINITY;
  };
  const joinZ = findJoinDepth(width, target);
  point.set(...threadPoint(joinZ)).project(camera);
  const sx = ((point.x + 1) / 2) * size.width;
  const sy = ((1 - point.y) / 2) * size.height;
  return { joinZ, dx: ax - sx, dy: ay - sy };
}

const f = (n: number) => (Number.isInteger(n) ? `${n}.0` : String(n));
const w = THREAD_WEAVE;

/** The thread's centre line in GLSL (the same weave as threadPoint). */
const GLSL_THREAD = `
vec3 lwThread(float z) {
  return vec3(
    sin(z * ${f(w.x1)} + ${f(w.x1Phase)}) * ${f(w.x1Amp)} + sin(z * ${f(w.x2)}) * ${f(w.x2Amp)},
    ${f(w.y0)} + sin(z * ${f(w.y1)} + ${f(w.y1Phase)}) * ${f(w.y1Amp)},
    z);
}`;

/**
 * The opening's additions to one thread material (applied after withFade):
 * - all: the draw-on front, the fade-in beyond the join, and the glint;
 * - plies (`phase` given): towards the join their tubes taper to the SVG's line weight,
 *   around each ply's own centre line (rebuilt here exactly as StageCanvas builds it).
 * With the join let go and the thread drawn whole, every term is 1 (or 0 for the glint),
 * so the thread renders as before.
 */
export function withThreadOpening(uniforms: ThreadOpeningUniforms, phase: number | null) {
  const { fadeIn, taper, taperLength, joinOpacity, glint } = OPENING_STAGE;
  return (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uLwJoinZ = uniforms.joinZ;
    shader.uniforms.uLwJoin = uniforms.join;
    shader.uniforms.uLwShow = uniforms.show;
    shader.uniforms.uLwFront = uniforms.front;
    shader.uniforms.uLwGlintZ = uniforms.glintZ;
    shader.uniforms.uLwGlintGain = uniforms.glintGain;
    const taperDefs =
      phase === null
        ? ''
        : `${GLSL_THREAD}
uniform float uLwJoinZ;
uniform float uLwJoin;`;
    const taperBody =
      phase === null
        ? ''
        : `
{
  float lwZ = transformed.z;
  vec3 lwC = lwThread(lwZ);
  vec3 lwT = normalize(lwThread(lwZ - 0.01) - lwC);
  vec3 lwSide = normalize(cross(lwT, vec3(0.0, 1.0, 0.0)));
  vec3 lwN = cross(lwSide, lwT);
  float lwA = lwZ * ${f(BRAID.twist)} + ${f(phase)};
  vec3 lwPly = lwC + (lwSide * cos(lwA) + lwN * sin(lwA)) * ${f(BRAID.radius)};
  float lwK = mix(${f(taper)}, 1.0, smoothstep(uLwJoinZ, uLwJoinZ - ${f(taperLength)}, lwZ));
  transformed = lwPly + (transformed - lwPly) * mix(1.0, lwK, uLwJoin);
}`;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>${taperDefs}\nvarying float vLwZ;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>${taperBody}`)
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvLwZ = (modelMatrix * vec4(transformed, 1.0)).z;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uLwJoinZ;
uniform float uLwJoin;
uniform float uLwShow;
uniform float uLwFront;
uniform float uLwGlintZ;
uniform float uLwGlintGain;
varying float vLwZ;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
float lwBeyond = smoothstep(uLwJoinZ, uLwJoinZ - ${f(taperLength)}, vLwZ);
float lwIn = smoothstep(uLwJoinZ + ${f(fadeIn / 2)}, uLwJoinZ - ${f(fadeIn / 2)}, vLwZ);
diffuseColor.a *= uLwShow
  * mix(1.0, lwIn * mix(${f(joinOpacity)}, 1.0, lwBeyond), uLwJoin)
  * smoothstep(uLwFront - ${f(EDGE)}, uLwFront, vLwZ);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
float lwGlint = uLwGlintGain * exp(-pow((vLwZ - uLwGlintZ) / ${f(glint.width)}, 2.0));
totalEmissiveRadiance *= 1.0 + lwGlint;
diffuseColor.rgb *= 1.0 + 0.35 * lwGlint;`,
      );
  };
}
