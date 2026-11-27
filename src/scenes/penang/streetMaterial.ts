/**
 * Procedural surface treatment for the Penang street. One MeshStandardMaterial covers
 * every building part; a per-instance `aSurface` attribute selects how its colour is
 * modulated, so materials read differently without textures or extra draw calls:
 *
 * - plaster: soft lime-wash mottling and a darker, damp plinth near the ground;
 * - louvre: horizontal slats on timber shutters;
 * - boards: vertical boarding on timber doors;
 * - tile: V-tile ribs running down terracotta roofs, with gentle weathering;
 * - floor: a clay tile grid on the five-foot way, each tile slightly different;
 * - stone: granite kerbs and thresholds, speckled, in jointed lengths;
 * - vent: a louvred transom over a shop door, with lamplight showing between its slats;
 * - grille (Phase 8C.4): glazed ceramic ventilation grilles, a fine grid of dark openings.
 *
 * Phase 8C.4 adds a patterned tile runner along the middle of the five-foot way's floor
 * (close range only), after the encaustic floors of the approved photograph.
 *
 * Phase 7B.1 adds close-range character where the camera now goes: rain streaks under
 * the plaster's projections, timber grain and leaf-to-leaf variation on shutters, tile
 * courses on the roofs and recessed shade on everything set back in a reveal.
 *
 * Fine patterns fade out with distance from the camera, so they never shimmer when small
 * on screen.
 *
 * Dusk lighting (Step 3.3) is a grade on the street's own lit colour, so the thread and
 * the arcade keep the shared scene lights. No extra lights, passes or shadow maps:
 * - a low warm key from the street end: amber on the surfaces facing it, cool indigo on
 *   those turned away (all tiers);
 * - the five-foot way: cool shade deepening towards the recessed shopfronts, and contact
 *   shading at the base of walls (all tiers);
 * - a restrained warm spill from the shopfronts onto the walkway floor and soffit
 *   (standard and high);
 * - a faint warm edge on roof slopes and gables facing the key (high);
 * - aerial depth: colour eases towards the dusk sky with distance, inside the existing
 *   depth-fade window, so distant façades soften before they dissolve (all tiers);
 * - heritage features (Step 3.4): the feature chosen in the DOM panel is gently lifted,
 *   decorative only;
 * - cinematic lighting (Phase 6I.1, stageMaterials.ts cinematicGrade): an ochre key over
 *   an indigo fill, fog and a low ground haze (all tiers), and a faint rim (standard
 *   and high).
 * Everything depends only on geometry and the camera, so it is identical scrolling
 * forwards or backwards; the light passage (environmentalMotion.ts, `uMotion`) follows
 * the reading phase, so it is too.
 */
import { Color, type WebGLProgramParametersWithUniforms } from 'three';
import { ENVIRONMENTAL_MOTION } from '../environmentalMotion.ts';
import { PENANG_ATMOSPHERE } from '../../content/atmosphere.ts';
import { PENANG_STREET } from '../../content/penang.ts';
import { colors, type ColorToken } from '../../styles/tokens.ts';
import {
  cinematicGrade,
  withFade,
  type FadeUniform,
  type OpacityUniform,
} from '../stageMaterials.ts';

export { SURFACE, type Surface } from './streetSurface.ts';

const vertexHead = /* glsl */ `#include <common>
attribute float aSurface;
varying float vSurface;
varying vec3 vStreetWorld;
varying vec3 vStreetNormal;`;

const vertexBody = /* glsl */ `#include <project_vertex>
vSurface = aSurface;
vec4 streetWorld = vec4(transformed, 1.0);
vec3 streetNormal = objectNormal;
#ifdef USE_INSTANCING
  streetWorld = instanceMatrix * streetWorld;
  // Instances are scaled, never rotated: undo the scale for a true world normal.
  mat3 streetScale = mat3(instanceMatrix);
  streetNormal /= vec3(dot(streetScale[0], streetScale[0]), dot(streetScale[1], streetScale[1]),
    dot(streetScale[2], streetScale[2]));
  streetNormal = streetScale * streetNormal;
#endif
vStreetWorld = (modelMatrix * streetWorld).xyz;
vStreetNormal = normalize(mat3(modelMatrix) * streetNormal);`;

const fragmentHead = /* glsl */ `#include <common>
varying float vSurface;
varying vec3 vStreetWorld;
varying vec3 vStreetNormal;
float streetHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float streetNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(streetHash(i), streetHash(i + vec3(1, 0, 0)), f.x),
        mix(streetHash(i + vec3(0, 1, 0)), streetHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(streetHash(i + vec3(0, 0, 1)), streetHash(i + vec3(1, 0, 1)), f.x),
        mix(streetHash(i + vec3(0, 1, 1)), streetHash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
// 1 on a thin line at every multiple of period, 0 elsewhere.
float streetLine(float value, float period, float width) {
  return smoothstep(0.5 - width, 0.5, abs(fract(value / period) - 0.5));
}`;

const fragmentBody = /* glsl */ `#include <color_fragment>
{
  vec3 p = vStreetWorld;
  float detail = 1.0 - smoothstep(5.5, 10.0, length(vViewPosition));
  float height = p.y - STREET_GROUND;
  float shade = 1.0;
  if (vSurface < 0.5) {
    // Lime-wash plaster: broad, soft mottling, a damp plinth and faint rain streaks
    // (long in y, narrow across the wall).
    shade *= 0.93 + 0.11 * streetNoise(p * 7.0) + 0.05 * detail * (streetNoise(p * 31.0) - 0.5);
    shade *= mix(0.78, 1.0, smoothstep(0.02, 0.32, height));
    float streak = streetNoise(vec3(p.x * 38.0, p.y * 2.2, p.z * 38.0));
    shade *= 1.0 - 0.09 * detail * smoothstep(0.55, 0.9, streak);
  } else if (vSurface < 1.5) {
    // Louvred timber shutters, set back in their reveals: darker, with grain and each
    // leaf a slightly different weathered tone.
    shade *= 1.0 - 0.34 * detail * streetLine(p.y, 0.026, 0.16);
    shade *= 0.86 + 0.16 * streetHash(floor(p * vec3(9.0, 3.0, 9.0)) + 3.0);
    shade *= 0.95 + 0.07 * detail * streetNoise(p * vec3(70.0, 6.0, 70.0));
  } else if (vSurface < 2.5) {
    // Timber boarded doors and joists, with grain along the boards.
    shade *= 1.0 - 0.24 * detail * streetLine(p.z, 0.04, 0.08);
    shade *= 0.92 + 0.12 * streetNoise(p * vec3(40.0, 5.0, 12.0));
  } else if (vSurface < 3.5) {
    // V-tile ribs down the roof slope, courses across it, and uneven weathering.
    float rib = 0.5 + 0.5 * cos(p.z * 6.2831853 / 0.06);
    shade *= mix(1.0, 0.84 + 0.16 * rib, detail);
    shade *= 1.0 - 0.16 * detail * streetLine(p.y, 0.032, 0.12);
    shade *= 0.9 + 0.16 * streetNoise(p * vec3(3.0, 3.0, 1.2));
  } else if (vSurface < 4.5) {
    // Clay floor tiles, each a little different, with darker joints.
    float grid = max(streetLine(p.x, 0.07, 0.07), streetLine(p.z, 0.07, 0.07));
    shade *= 1.0 - 0.24 * detail * grid;
    shade *= 0.86 + 0.24 * streetHash(vec3(floor(p.xz / 0.07), 7.0));
    // A patterned runner down the middle of the walkway (Phase 8C.4): a darker diamond in
    // each tile, close range only.
    float runner = step(abs(streetAcross(p) + STREET_WALKWAY * 0.5), 0.09);
    vec2 cell = fract(p.xz / 0.07) - 0.5;
    float diamond = 1.0 - smoothstep(0.18, 0.24, abs(cell.x) + abs(cell.y));
    shade *= 1.0 - runner * detail * (0.06 + 0.22 * diamond);
  } else if (vSurface > 6.5) {
    // Glazed ceramic grille (Phase 8C.4): a fine grid of dark openings; from a distance
    // an even, darker glaze, so it never shimmers.
    vec2 cell = fract(vec2(p.y, p.z + p.x) / 0.014);
    float hole = step(0.28, cell.x) * step(cell.x, 0.72) * step(0.28, cell.y) * step(cell.y, 0.72);
    shade *= mix(0.72, mix(1.04, 0.32, hole), detail);
  } else if (vSurface > 5.5) {
    // Transom vent: dark slats (the lamplight between them is added after lighting).
    shade *= 0.55;
  } else {
    // Granite: speckle and joints between lengths.
    shade *= 0.9 + 0.14 * streetNoise(p * 90.0) * detail + 0.05 * streetNoise(p * 9.0);
    shade *= 1.0 - 0.3 * detail * streetLine(p.z, 0.22, 0.03);
  }
  diffuseColor.rgb *= shade;
}`;

const LIGHT = PENANG_STREET.lighting;

/** A token colour as a GLSL vec3 in the linear working space. */
function glslColor(token: ColorToken) {
  const { r, g, b } = new Color(colors[token]);
  return `vec3(${r.toFixed(4)}, ${g.toFixed(4)}, ${b.toFixed(4)})`;
}

const glslFloat = (value: number) => value.toFixed(4);

/**
 * Signed distance across the nearest row, in that row's frame: 0 on the upper façade
 * line, negative into the building (the five-foot way spans 0 to -walkwayDepth).
 */
function rowFrameGlsl() {
  const rows = PENANG_STREET.rows
    .map(
      ({ frontX, facing }) => `
  ui = ${glslFloat(facing)} * (p.x - (${glslFloat(frontX)}));
  d = abs(ui + ${glslFloat(PENANG_STREET.depth / 2)});
  if (d < best) { best = d; u = ui; }`,
    )
    .join('');
  return `float streetAcross(vec3 p) {
  float best = 1e3;
  float u = 1e3;
  float ui;
  float d;${rows}
  return u;
}`;
}

const [kx, ky, kz] = LIGHT.key;
const keyLength = Math.hypot(kx, ky, kz);
const keyGlsl = `vec3(${[kx, ky, kz].map((v) => glslFloat(v / keyLength)).join(', ')})`;

const lightingHead = /* glsl */ `
#define STREET_KEY ${keyGlsl}
#define STREET_WARM ${glslColor(LIGHT.warm)}
#define STREET_COOL ${glslColor(LIGHT.cool)}
#define STREET_SKY ${glslColor(PENANG_STREET.materials.sky)}
uniform float uStreetFeature;
uniform vec4 uMotion;
${rowFrameGlsl()}`;

const lightingBody = /* glsl */ `{
  vec3 p = vStreetWorld;
  vec3 n = normalize(vStreetNormal);
  float height = p.y - STREET_GROUND;
  vec3 warmTint = STREET_WARM / max(max(STREET_WARM.r, STREET_WARM.g), STREET_WARM.b);
  // Half-strength cool: shade reads as dusk, never as a saturated blue.
  vec3 coolTint = mix(vec3(1.0), STREET_COOL / max(max(STREET_COOL.r, STREET_COOL.g), STREET_COOL.b), 0.5);

  // Low warm key: amber where a surface faces it, cool where it turns away.
  float key = dot(n, STREET_KEY);
  // A low sun: upper storeys and roofs catch it, street level stays in cool dusk.
  float facing = smoothstep(-0.2, 0.9, key) * mix(0.35, 1.0, smoothstep(0.25, 1.7, height));
  outgoingLight *= mix(mix(vec3(1.0), coolTint, ${glslFloat(LIGHT.coolAmount)}),
    mix(vec3(1.0), warmTint, ${glslFloat(LIGHT.warmAmount)}) * ${glslFloat(LIGHT.keyGain)}, facing);

  // Five-foot way: sheltered under the upper floor, darker towards the shopfront.
  float across = streetAcross(p);
  float inside = clamp(-across / STREET_WALKWAY, 0.0, 1.0);
  float covered = 1.0 - smoothstep(STREET_STOREY - 0.01, STREET_STOREY + 0.004, height);
  // Only the walkway itself: not walls deeper in the building, such as an exposed end wall.
  float walkway = covered * step(-STREET_WALKWAY - 0.03, across);
  float recess = walkway * smoothstep(0.05, 0.85, inside);
  outgoingLight *= mix(vec3(1.0), coolTint * ${glslFloat(LIGHT.recess)}, recess);
  // Warm bounce from the lit street onto surfaces facing down at the pillar line, such as
  // the arches' soffits and the beam (Phase 8C.4), so they read as plaster in shade, not
  // as cold blue.
  float bounce = walkway * step(-0.12, across) * smoothstep(0.3, 0.9, -n.y);
  outgoingLight = mix(outgoingLight, outgoingLight * warmTint * 1.3, bounce * 0.55);
  // Contact shading where walls and pillars meet the ground.
  outgoingLight *= mix(${glslFloat(LIGHT.contact)}, 1.0, smoothstep(0.0, 0.12, height));
  // Undersides of projections (eaves, sills, hoods, beams) out in the open fall into
  // shade, so every overhang draws a line of shadow under it (Phase 7B.1).
  outgoingLight *= mix(1.0, ${glslFloat(LIGHT.underside)}, smoothstep(0.4, 0.9, -n.y) * (1.0 - walkway));

#if STREET_LIGHTING >= 1
  // Warm spill from the shopfronts onto the walkway floor and the soffit above it.
  float spill = walkway * smoothstep(0.35, 1.0, inside)
    * max(1.0 - smoothstep(0.0, 0.5, height), step(0.5, -n.y));
  outgoingLight += warmTint * diffuseColor.rgb * spill * ${glslFloat(LIGHT.spill)};
#endif

  // Lamplight from inside the shops, showing between the slats of the door transoms: the
  // dusk street's warm accents at walkway level (Phase 7B.1).
  if (vSurface > 5.5 && vSurface < 6.5) {
    outgoingLight += warmTint * ${glslFloat(LIGHT.lamp)} * (1.0 - streetLine(p.y, 0.017, 0.22));
  }

#if STREET_LIGHTING >= 2
  // Faint warm edge on roof slopes and gables that face the key.
  if (n.y > 0.3) {
    float edge = pow(1.0 - abs(dot(n, normalize(cameraPosition - p))), 3.0);
    outgoingLight += warmTint * outgoingLight * edge * max(key, 0.0) * ${glslFloat(LIGHT.edge)};
  }
#endif

  // Heritage feature highlight (Step 3.4, decorative): the chosen feature warms a little
  // and the rest of the street steps back. uStreetFeature: -1 none, 0 walkway,
  // 1 shutters, 2 plaster and terracotta.
  if (uStreetFeature > -0.5) {
    float picked = uStreetFeature < 0.5 ? walkway
      : uStreetFeature < 1.5 ? step(0.5, vSurface) * step(vSurface, 1.5)
      : max(step(vSurface, 0.5), step(2.5, vSurface) * step(vSurface, 3.5));
    outgoingLight *= mix(vec3(${glslFloat(LIGHT.highlightDim)}),
      vec3(1.0) + warmTint * ${glslFloat(LIGHT.highlightLift)}, picked);
  }

  // Aerial depth: ease towards the dusk sky through the far part of the fade window.
  float viewDistance = length(vViewPosition);
  float haze = smoothstep(uFade.y, mix(uFade.z, uFade.w, 0.5), viewDistance);
  outgoingLight = mix(outgoingLight, STREET_SKY * ${glslFloat(LIGHT.skyLevel)}, haze * ${glslFloat(LIGHT.haze)});
${cinematicGrade(PENANG_ATMOSPHERE.grade, { world: 'p', normal: 'n', height: 'height', selected: '0.0' })}
  if (uMotion.y > 0.5) {
    // Light passage (environmentalMotion.ts): a warm passage of light along the upper
    // façades, following the reading phase (guarded: no work when off).
    float mvBand = mix(-5.0, -21.0, clamp(uMotion.x, 0.0, 1.0));
    float mvFacade = smoothstep(0.3, 0.8, abs(n.x)) * smoothstep(0.35, 1.1, height);
    outgoingLight *= 1.0 + warmTint * (exp(-pow((p.z - mvBand) / 2.4, 2.0)) * mvFacade * 1.15);
  }
}
#include <opaque_fragment>`;

/** onBeforeCompile for the street's colour pass: surfaces, dusk lighting and the fade. */
export function streetSurfaces(
  fade: FadeUniform,
  opacity: OpacityUniform,
  feature: OpacityUniform,
) {
  const applyFade = withFade(fade, opacity);
  const constants = {
    STREET_GROUND: PENANG_STREET.groundY,
    STREET_STOREY: PENANG_STREET.groundStorey,
    STREET_WALKWAY: PENANG_STREET.walkwayDepth,
  };
  return (shader: WebGLProgramParametersWithUniforms) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', vertexHead)
      .replace('#include <project_vertex>', vertexBody);
    let fragment = shader.fragmentShader
      .replace('#include <common>', fragmentHead + lightingHead)
      .replace('#include <color_fragment>', fragmentBody)
      .replace('#include <opaque_fragment>', lightingBody);
    for (const [name, value] of Object.entries(constants)) {
      fragment = fragment.replaceAll(name, glslFloat(value));
    }
    shader.fragmentShader = fragment;
    shader.uniforms.uStreetFeature = feature;
    shader.uniforms.uMotion = ENVIRONMENTAL_MOTION.uniforms.penang;
    applyFade(shader);
  };
}
