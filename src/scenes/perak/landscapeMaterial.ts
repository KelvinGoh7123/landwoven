/**
 * Procedural surface treatment for the Perak valley (Phase 4 Step 4.2). One
 * MeshStandardMaterial covers the whole landscape; a per-vertex `aSurface` attribute
 * (kind, value) selects how its colour is modulated, so the geological families read
 * differently without textures, extra meshes or draw calls:
 *
 * - ridge (the granite ranges and foothills under forest): broad canopy tones, a
 *   gentle hue breakup, darker steep and recessed slopes;
 * - tower (the limestone massifs; the surface kind keeps its Phase 4 name): grey mineral
 *   variation, darker recessed pockets, a ragged line where the forest gives way to bare
 *   rock, broken bedding seams (Phase 7D), dark water staining (Phase 8C.2) and darker
 *   faces turned downwards; on Standard and High also vertical erosion runnels. (High's
 *   fine pitting was removed in Phase 8C.2: the massifs put rock on far more pixels.)
 * - river: its pale centre (a sheen) and darker banks come from the vertex colours (see
 *   landscape.ts); on Standard and High a slow tonal change along its course.
 *
 * Atmosphere (Step 4.3) is a grade on the landscape's own lit colour (the thread keeps the
 * shared scene lights), with no extra lights, passes or shadow maps:
 * - a low key raking across the valley: faces turned to it warm, faces turned away fall
 *   into cool forest shade, so limestone walls, runnels and ridge contours separate by
 *   orientation (all tiers);
 * - atmospheric perspective: colour eases into a misty grey-jade haze with distance,
 *   ahead of the alpha fade, so far ridges step back in paler layers rather than vanish;
 *   the river is only partly hazed (all tiers);
 * - cooler, darker low ground on the valley floor (standard and high);
 * - haze that settles low in the valley and thins over high crests (high);
 * - cinematic lighting (Phase 6I.1, stageMaterials.ts cinematicGrade): a warm key over a
 *   deep jade fill, a stronger key on the bare limestone, a light green mist in the
 *   valley and a gentle jade fog (all tiers), and a faint rim (standard and high).
 *
 * `PERAK_DETAIL` (1 low, 2 standard, 3 high) adds layers; every tier shows the same
 * forms. Fine patterns fade out by their size on screen (`fwidth`), so they never
 * shimmer when far away or at low pixel density. Everything depends only on world
 * position and the camera, identical scrolling either way. The one exception is the mist
 * opening (environmentalMotion.ts, `uMotion`), which plays once and then settles on
 * exactly this frame.
 */
import { Color, type WebGLProgramParametersWithUniforms } from 'three';
import { ENVIRONMENTAL_MOTION } from '../environmentalMotion.ts';
import { PERAK_ATMOSPHERE } from '../../content/atmosphere.ts';
import { PERAK_LANDSCAPE, type ToneMix } from '../../content/perak.ts';
import { colors, type ColorToken } from '../../styles/tokens.ts';
import { cinematicGrade } from '../stageMaterials.ts';

/** Surface kinds, stored in the first component of `aSurface`. */
export const SURFACE = { ridge: 0, tower: 1, river: 2, floor: 3 } as const;
export type SurfaceKind = (typeof SURFACE)[keyof typeof SURFACE];

const S = PERAK_LANDSCAPE.surface;
const A = PERAK_LANDSCAPE.lighting;
const keyLength = Math.hypot(...A.key);

const glsl = (value: number) => value.toFixed(4);
const vec3 = ({ r, g, b }: Color) => `vec3(${glsl(r)}, ${glsl(g)}, ${glsl(b)})`;
const mixTone = ({ base, toward, amount }: ToneMix) =>
  new Color(colors[base]).lerp(new Color(colors[toward]), amount);
/** A hue-only tint from a token: its colour scaled to a peak of 1, eased towards white. */
const tint = (token: ColorToken, amount: number) => {
  const c = new Color(colors[token]);
  const peak = Math.max(c.r, c.g, c.b) || 1;
  return new Color(1, 1, 1).lerp(new Color(c.r / peak, c.g / peak, c.b / peak), amount);
};

const vertexHead = /* glsl */ `#include <common>
attribute vec2 aSurface;
varying vec2 vPkSurface;
varying vec3 vPkWorld;`;

const vertexBody = /* glsl */ `#include <project_vertex>
vPkSurface = aSurface;
vPkWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`;

const fragmentHead = () => /* glsl */ `#include <common>
#define PK_ROCK ${vec3(mixTone(PERAK_LANDSCAPE.limestone))}
#define PK_FOREST ${vec3(mixTone(PERAK_LANDSCAPE.forest))}
#define PK_SHADE ${vec3(new Color(colors['pk-cave']))}
#define PK_GREY_TINT ${vec3(tint('pk-tin', S.mineralGrey))}
#define PK_WARM_TINT ${vec3(tint('pk-shaft', S.mineralWarm))}
#define PK_CANOPY_TINT ${vec3(tint('pk-pond', S.canopyHue))}
#define PK_KEY vec3(${A.key.map((v) => glsl(v / keyLength)).join(', ')})
#define PK_WARM_LIGHT ${vec3(tint('pk-shaft', A.warmAmount).multiplyScalar(A.keyGain))}
#define PK_COOL_LIGHT ${vec3(tint('pk-jade', A.coolAmount).multiplyScalar(A.shadeGain))}
#define PK_HAZE ${vec3(mixTone(A.haze))}
uniform vec4 uMotion;
#define PK_GROUND ${glsl(PERAK_LANDSCAPE.groundY)}
varying vec2 vPkSurface;
varying vec3 vPkWorld;
float pkHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float pkNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(pkHash(i), pkHash(i + vec3(1, 0, 0)), f.x),
        mix(pkHash(i + vec3(0, 1, 0)), pkHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(pkHash(i + vec3(0, 0, 1)), pkHash(i + vec3(1, 0, 1)), f.x),
        mix(pkHash(i + vec3(0, 1, 1)), pkHash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
// 1 while a pattern of this frequency spans several pixels, easing to 0 before it can
// alias (footprint: world units per pixel).
float pkDetail(float frequency, float footprint) {
  return 1.0 - smoothstep(0.12, 0.3, footprint * frequency);
}
// Forest canopy: broad tonal patches and a gentle hue breakup (all tiers), then crowns.
// Evaluated only on the surfaces that show forest (ranges and towers; Phase 7D), so the
// valley floor and the river, which cover much of the screen, skip its noise.
vec3 pkCanopy(vec3 p, float footprint) {
  float canopy = mix(1.0 - ${glsl(S.canopyBroad)}, 1.0 + ${glsl(S.canopyBroad)}, pkNoise(p * 0.45 + 1.3));
#if PERAK_DETAIL >= 2
  canopy *= mix(1.0, 0.86 + 0.28 * pkNoise(p * 3.0 + 4.1), pkDetail(3.0, footprint));
#endif
#if PERAK_DETAIL >= 3
  canopy *= mix(1.0, 0.94 + 0.12 * pkNoise(p * 9.0 + 2.7), pkDetail(9.0, footprint));
#endif
  return canopy * mix(vec3(1.0), PK_CANOPY_TINT, pkNoise(p * 0.22 + 8.5));
}`;

const fragmentBody = /* glsl */ `#include <color_fragment>
vec3 pkP = vPkWorld;
float pkKind = vPkSurface.x;
float pkFootprint = length(fwidth(pkP));
// Share of the surface that is forest canopy, and of bare rock (towers only).
float pkForest = pkKind < 0.5 ? 1.0 : 0.0;
float pkBare = 0.0;
{
  if (pkKind < 0.5) {
    diffuseColor.rgb *= pkCanopy(pkP, pkFootprint);
  } else if (pkKind < 1.5) {
    // Limestone tower. A ragged line where the forest gives way to bare rock.
    float exposure = vPkSurface.y;
    float ragged = (pkNoise(pkP * vec3(5.0, 2.5, 5.0)) - 0.5) * 3.6 * exposure * (1.0 - exposure);
    pkBare = smoothstep(0.44, 0.56, exposure + ragged);
    // Vegetation hanging down the walls in vertical streaks (Phase 6I.3), so no cliff
    // reads as one uniform pale face.
    float streak = pkNoise(vec3(pkP.x * 9.0, pkP.y * 0.6, pkP.z * 9.0) + 2.0);
    pkBare *= 1.0 - ${glsl(S.streaks)} * smoothstep(0.52, 0.68, streak);

    pkForest = 1.0 - pkBare;
    // Pale grey to warm mineral variation, and darker recessed pockets.
    float mineral = pkNoise(pkP * 1.1 + 3.7);
    vec3 rock = PK_ROCK * mix(PK_GREY_TINT, PK_WARM_TINT, mineral);
    float pocket = smoothstep(0.5, 0.8, pkNoise(pkP * vec3(2.4, 1.3, 2.4) + 11.0));
    rock = mix(rock, PK_SHADE, pocket * ${glsl(S.pocketDepth)});
    // Shadowed, weathered rock beside the hanging forest streaks (from the same noise): a
    // broad band rising towards each streak (Phase 7D.1B), not a thin line along the
    // noise's contour, which drew wood-grain loops on the cliffs.
    float channel = smoothstep(0.38, 0.52, streak);
    rock = mix(rock, PK_SHADE, channel * ${glsl(S.channels)});
    // Phase 8C.2: dark water staining down the cliffs (the same streak noise, strongest
    // where it peaks), and the rock pulled towards a neutral grey so it never reads as
    // sandstone. No extra noise lookup.
    rock = mix(rock, PK_SHADE * 0.6, smoothstep(0.6, 0.82, streak) * ${glsl(S.stains)});
    rock = mix(rock, vec3(dot(rock, vec3(0.3, 0.4, 0.3))), ${glsl(S.neutral)});
    // Bedding (Phase 7D): shadowed seams between the limestone beds, gently dipping with
    // the broad mineral variation, each bed's seam of its own strength (some barely
    // there) and broken where forest streaks or channels cross them, so they read as
    // layered rock rather than ruled lines. It reuses the values above and one hash (no
    // noise lookup), and replaces the thin fractures (a noise on standard and high).
    float bedLine = (pkP.y - PK_GROUND) * ${glsl(S.strata)} + mineral * 0.9;
    float bed = fract(bedLine);
    float seam = (1.0 - smoothstep(0.0, 0.2, bed))
      * smoothstep(0.2, 0.8, pkHash(vec3(floor(bedLine), floor(pkP.x * 0.7), floor(pkP.z * 0.7))));
    seam *= smoothstep(0.25, 0.45, streak) * (1.0 - channel) * pkDetail(${glsl(S.strata)}, pkFootprint);
    rock = mix(rock, PK_SHADE, seam * ${glsl(S.strataDepth)});
#if PERAK_DETAIL >= 2
    // Vertical erosion runnels (stretched up the walls).
    float runnel = pkNoise(vec3(pkP.x * 8.0, pkP.y * 0.7, pkP.z * 8.0));
    rock *= 1.0 - ${glsl(S.runnels)} * smoothstep(0.5, 0.85, runnel) * pkDetail(8.0, pkFootprint);
#endif
    diffuseColor.rgb = mix(PK_FOREST * pkCanopy(pkP, pkFootprint), rock, pkBare);
  } else if (pkKind > 2.5) {
    // Valley floor (Phase 6I.3): its tones come from the vertex colours; one broad,
    // gentle variation only, because it covers much of the screen.
    pkForest = 0.0;
    diffuseColor.rgb *= 0.95 + 0.1 * pkNoise(vec3(pkP.x * 0.3, 0.0, pkP.z * 0.3) + 7.0);
  } else {
#if PERAK_DETAIL >= 2
    // River: a slow tonal change along its course.
    diffuseColor.rgb *= 0.94 + 0.12 * pkNoise(vec3(pkP.x * 0.8, 0.0, pkP.z * 0.35));
#endif
  }
}`;

// After the (flat) normal is known: forest darkens on steep and recessed slopes, rock
// on faces turned downwards.
const normalBody = /* glsl */ `#include <normal_fragment_maps>
{
  float upness = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
  diffuseColor.rgb *= mix(1.0, mix(${glsl(S.slopeShade)}, 1.04, smoothstep(0.15, 0.85, upness)), pkForest);
  diffuseColor.rgb *= mix(1.0, mix(${glsl(S.overhangShade)}, 1.0, smoothstep(-0.5, 0.15, upness)), pkBare);
  // Phase 7D.1B: each flat rock face takes its own tone from its orientation (one hash of
  // the quantised world normal, no noise), so a cliff reads as broken, fractured faces
  // rather than one smooth pale sheet. Constant across a face, so it never shimmers.
  vec3 pkFace = floor(normalize((vec4(normal, 0.0) * viewMatrix).xyz) * 4.0 + 0.5);
  diffuseColor.rgb *= mix(1.0, ${glsl(1 - S.faceVariation)} + ${glsl(2 * S.faceVariation)} * pkHash(pkFace + 0.37), pkBare);
}`;

// Atmosphere: a grade on the lit colour (see the header).
const lightingBody = /* glsl */ `{
  vec3 worldNormal = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
  float lit = smoothstep(-0.25, 0.85, dot(worldNormal, PK_KEY));
  outgoingLight *= mix(PK_COOL_LIGHT, PK_WARM_LIGHT, lit);
  float height = pkP.y - PK_GROUND;
#if PERAK_DETAIL >= 2
  outgoingLight *= mix(${glsl(A.valleyShade)}, 1.0, smoothstep(0.0, 1.6, height));
#endif
  float haze = smoothstep(${glsl(A.hazeRange[0])}, ${glsl(A.hazeRange[1])}, length(vViewPosition));
#if PERAK_DETAIL >= 3
  haze *= mix(1.15, 0.8, smoothstep(0.0, 4.0, height));
#endif
  haze *= ${glsl(A.hazeAmount)} * (pkKind > 1.5 && pkKind < 2.5 ? ${glsl(A.riverHaze)} : 1.0);
  outgoingLight = mix(outgoingLight, PK_HAZE, clamp(haze, 0.0, 1.0));
${cinematicGrade(PERAK_ATMOSPHERE.grade, { world: 'pkP', normal: 'worldNormal', height: 'height', selected: 'pkBare' })}
  if (uMotion.w < 0.999) {
    // Mist opening (environmentalMotion.ts): the valley mist starts thicker and opens to
    // reveal the limestone, once; settled (w = 1) it is skipped: exactly the approved frame.
    float mvWave = 0.5 + 0.5 * sin(pkP.x * 0.45 + pkP.z * 0.18 - uMotion.x * 9.0);
    float mvOpen = (1.0 - uMotion.w) * 0.55 * (1.0 - smoothstep(0.0, 3.4, height))
      * smoothstep(4.0, 9.0, length(vViewPosition)) * (0.7 + 0.3 * mvWave);
    outgoingLight = mix(outgoingLight, PK_HAZE, clamp(mvOpen, 0.0, 0.85));
  }
}
#include <opaque_fragment>`;

/** onBeforeCompile part for the landscape's colour pass (combine with the fade). */
export function withLandscapeSurfaces(shader: WebGLProgramParametersWithUniforms) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', vertexHead)
    .replace('#include <project_vertex>', vertexBody);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', fragmentHead())
    .replace('#include <color_fragment>', fragmentBody)
    .replace('#include <normal_fragment_maps>', normalBody)
    .replace('#include <opaque_fragment>', lightingBody);
  shader.uniforms.uMotion = ENVIRONMENTAL_MOTION.uniforms.perak;
}
