/**
 * Procedural surface treatment for the Kuala Lumpur city (Phase 5 Steps 5.2–5.3). One
 * MeshStandardMaterial covers the whole city; the per-vertex `aSurface` and `aFace`
 * attributes (see city.ts) say what each face is and where a fragment lies on it, so
 * the materials read differently without textures, extra meshes or draw calls:
 *
 * - timber walls: board rhythm (horizontal weatherboards or vertical boards), a little
 *   tonal difference board to board, weathering that greys some houses more than others,
 *   recessed dark windows with a lighter frame (louvred shutters on High), the door on the
 *   front wall, and a soft shadow under the eaves;
 * - plastered (modernised) ground floors: a smooth, lighter finish with a darker plinth,
 *   fewer and wider windows, and a door;
 * - roofs: clay-toned tile courses or the ribs of corrugated metal sheet, a darker eave
 *   edge and a lighter line at the ridge, and slight weathering;
 * - posts: a pale footing at their foot; veranda balustrades: balusters;
 * - towers: glazing in bays between floor slabs, as a curtain wall, horizontal concrete
 *   bands or vertical fins, with concrete corner frames, a parapet at each setback and
 *   (on High) slightly varied panes. Ledges, crowns and podiums are concrete.
 *
 * `KL_DETAIL` (1 low, 2 standard, 3 high) adds layers: Low keeps the materials, tones,
 * openings and tower floors; Standard adds boards, roof courses and ribs, mullions and
 * fins, footings and balusters; High adds shutters, pane variation and a faint plaster
 * mottling. Fine patterns fade out by their size on screen (`fwidth`), so they never
 * shimmer when far away or at low pixel density.
 *
 * Light and depth (Step 5.3) are a grade on the city's own lit colour, applied last
 * (see KL_CITY.lighting); the thread keeps the shared scene lights, and nothing is added
 * as lights, passes, shadow maps or post-processing:
 * - a low, warm late-afternoon key: house faces turned to it warm slightly, faces turned
 *   away keep a cool, subdued shade (all tiers);
 * - the towers take a cooler key and a deeper cool shade, so the warm village stands
 *   inside a cooler city (all tiers);
 * - atmospheric perspective: colour eases into a haze from the night background lifted
 *   towards tower glass, by distance, ahead of the far alpha fade, so the far skyline
 *   softens while the village stays clear (all tiers);
 * - the village darkens softly towards the ground under raised floors, and each tower
 *   differs slightly in tone (standard and high);
 * - haze that gathers low between the towers and thins with height (high);
 * - cinematic lighting (Phase 6I.1, stageMaterials.ts cinematicGrade): a warm tungsten
 *   key on the houses, a cool glass key and deeper shade on the towers, distance fog and
 *   a low haze (all tiers), and a faint cool rim (standard and high);
 * - lit windows (Phase 6I.3): a restrained scatter of warm panes on the towers (about one
 *   in nine, never whole floors) and a warm light in some house windows, thinned by haze
 *   (all tiers). Which windows are lit depends only on their position, so the pattern is
 *   fixed.
 *
 * Everything depends only on the geometry and the camera: the same frame for the same
 * scroll position in either direction. No noise lookups are used by the grade. The one
 * exception is environmental motion (environmentalMotion.ts, `uMotion`): the city's
 * awakening plays once and then settles on exactly this frame, and the river highlight
 * follows the reading phase, so it too is the same either way.
 */
import { Color, type WebGLProgramParametersWithUniforms } from 'three';
import { ENVIRONMENTAL_MOTION } from '../environmentalMotion.ts';
import { KL_ATMOSPHERE } from '../../content/atmosphere.ts';
import { KL_CITY } from '../../content/kualaLumpur.ts';
import type { ToneMix } from '../../content/perak.ts';
import { colors, type ColorToken } from '../../styles/tokens.ts';
import { cinematicGrade } from '../stageMaterials.ts';
import { ROLE, SURFACE } from './city.ts';

const S = KL_CITY.surface;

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
const L = KL_CITY.lighting;
const keyLength = Math.hypot(...L.key);

const vertexHead = /* glsl */ `#include <common>
attribute vec4 aSurface;
attribute vec2 aFace;
varying vec4 vKlSurface;
varying vec2 vKlFace;
varying vec3 vKlWorld;`;

const vertexBody = /* glsl */ `#include <project_vertex>
vKlSurface = aSurface;
vKlFace = aFace;
vKlWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`;

const fragmentHead = () => /* glsl */ `#include <common>
#define KL_OPENING ${vec3(mixTone(KL_CITY.tones.opening))}
#define KL_CONCRETE ${vec3(mixTone(KL_CITY.tones.concrete))}
#define KL_WEATHERED ${vec3(mixTone(KL_CITY.tones.weathered))}
#define KL_GROUND ${glsl(KL_CITY.groundY)}
uniform vec4 uMotion;
#define KL_KEY vec3(${L.key.map((v) => glsl(v / keyLength)).join(', ')})
#define KL_VILLAGE_WARM ${vec3(tint('kl-tungsten', L.villageWarm).multiplyScalar(L.villageKeyGain))}
#define KL_VILLAGE_COOL ${vec3(tint('kl-glass', L.villageCool).multiplyScalar(L.villageShadeGain))}
#define KL_TOWER_KEY ${vec3(tint('kl-glass', L.towerKey).multiplyScalar(L.towerKeyGain))}
#define KL_TOWER_SHADE ${vec3(tint('kl-glass', L.towerShade).multiplyScalar(L.towerShadeGain))}
#define KL_HAZE ${vec3(mixTone(L.haze))}
#define KL_LIT ${vec3(new Color(colors['kl-tungsten']))}
varying vec4 vKlSurface;
varying vec2 vKlFace;
varying vec3 vKlWorld;
// How brightly this fragment is a lit window (set in the colour pass, used in the grade).
float klLit = 0.0;
float klHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float klNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(klHash(i), klHash(i + vec2(1, 0)), f.x),
             mix(klHash(i + vec2(0, 1)), klHash(i + vec2(1, 1)), f.x), f.y);
}
// 1 while a pattern with this period spans several pixels, easing to 0 before it can
// alias (footprint: world units per pixel).
float klDetail(float period, float footprint) {
  return 1.0 - smoothstep(0.12, 0.3, footprint / period);
}
// A thin line every 'period' along x (1 on the line), faded by its size on screen.
float klLines(float x, float period, float width, float footprint) {
  float d = abs(fract(x / period + 0.5) - 0.5) * period;
  return (1.0 - smoothstep(width * 0.5, width * 0.5 + footprint, d)) * klDetail(period, footprint);
}
// Inside a rectangle of half-sizes 'h' around 'c' (soft by one pixel).
float klBox(vec2 p, vec2 c, vec2 h, float footprint) {
  vec2 d = abs(p - c) - h;
  return 1.0 - smoothstep(-footprint, footprint, max(d.x, d.y));
}`;

const fragmentBody = () => /* glsl */ `#include <color_fragment>
{
  int klKind = int(vKlSurface.x + 0.5);
  float klVariant = vKlSurface.y;
  float s = vKlSurface.z;
  float v = vKlSurface.w;
  float span = vKlFace.x;
  int role = int(vKlFace.y + 0.5);
  vec3 P = vKlWorld;
  float fp = max(length(fwidth(P)), 1e-4);
  float height = P.y - KL_GROUND;
  // Tower concrete stays in shadow near the street, so podiums and lower floors never
  // outshine the village in front of them.
  float klStructure = 0.55 * smoothstep(0.2, 2.2, height);

  if (klKind == ${SURFACE.boardsHorizontal} || klKind == ${SURFACE.boardsVertical}) {
    // Timber: weathering greys and darkens it house by house.
    vec3 timber = mix(diffuseColor.rgb, KL_WEATHERED, klVariant * 0.45);
    bool vertical = klKind == ${SURFACE.boardsVertical};
    float period = vertical ? ${glsl(S.boardVertical)} : ${glsl(S.boardHorizontal)};
    float along = vertical ? s : height;
#if KL_DETAIL >= 2
    // Board joints, and a slight tonal difference from board to board.
    timber *= 1.0 - 0.28 * klLines(along, period, period * 0.16, fp);
    timber *= mix(1.0, 0.94 + 0.12 * klHash(vec2(floor(along / period), klVariant * 7.0)),
      klDetail(period, fp));
#endif
    // Openings on walls that carry them, kept clear of the corners.
    if (role == ${ROLE.windows} || role == ${ROLE.door}) {
      float spacing = ${glsl(S.windowSpacing)};
      float halfWidth = ${glsl(S.windowHalf)};
      float band0 = ${glsl(S.windowBand[0])};
      float band1 = ${glsl(S.windowBand[1])};
      // Windows on a grid centred on the wall (an odd count keeps one at the centre).
      float cell = (fract(s / spacing + 0.5) - 0.5) * spacing;
      float inWall = step(abs(s) + halfWidth + 0.03, span);
      float window = klBox(vec2(cell, v), vec2(0.0, (band0 + band1) * 0.5),
        vec2(halfWidth, (band1 - band0) * 0.5), fp) * inWall;
      float frame = klBox(vec2(cell, v), vec2(0.0, (band0 + band1) * 0.5),
        vec2(halfWidth + 0.01, (band1 - band0) * 0.5 + 0.04), fp) * inWall;
      if (role == ${ROLE.door}) {
        // The door replaces the centre window.
        float centre = step(abs(s), spacing * 0.5);
        float door = klBox(vec2(s, v), vec2(0.0, ${glsl(S.doorTop)} * 0.5),
          vec2(${glsl(S.doorHalf)}, ${glsl(S.doorTop)} * 0.5), fp);
        float doorFrame = klBox(vec2(s, v), vec2(0.0, ${glsl(S.doorTop)} * 0.5),
          vec2(${glsl(S.doorHalf)} + 0.01, ${glsl(S.doorTop)} * 0.5 + 0.04), fp);
        window = mix(window, door, centre);
        frame = mix(frame, doorFrame, centre);
      }
#if KL_DETAIL >= 2
      timber = mix(timber, diffuseColor.rgb * 1.18, clamp(frame - window, 0.0, 1.0));
#endif
      vec3 opening = KL_OPENING;
#if KL_DETAIL >= 3
      // Louvred shutters: faint slats across the opening.
      opening *= 1.0 + 0.6 * klLines(height, 0.02, 0.006, fp);
#endif
      timber = mix(timber, opening, window);
      // Some windows have a warm light behind them.
      float lit = step(1.0 - ${glsl(S.litHouseWindows)},
        klHash(vec2(floor(s / spacing + 0.5), klVariant * 11.0 + span * 7.0)));
      klLit = window * 0.55 * lit;
    }
    // A soft shadow under the eaves.
    timber *= mix(1.0, 0.78, smoothstep(0.8, 1.0, v) * step(0.5, float(role)));
    diffuseColor.rgb = timber;
  } else if (klKind == ${SURFACE.plaster}) {
    // Plaster: smooth and lighter, with a darker plinth and wider, fewer windows.
    vec3 plaster = diffuseColor.rgb * (1.04 - klVariant * 0.08);
#if KL_DETAIL >= 3
    plaster *= mix(1.0, 0.95 + 0.1 * klNoise(vec2(s, height) * 9.0), klDetail(0.11, fp));
#endif
    plaster *= mix(0.78, 1.0, smoothstep(0.1, 0.14, v));
    float period = ${glsl(S.plasterWindowSpacing)};
    float halfWidth = ${glsl(S.plasterWindowHalf)};
    float band0 = ${glsl(S.plasterWindowBand[0])};
    float band1 = ${glsl(S.plasterWindowBand[1])};
    float cell = (fract(s / period + 0.5) - 0.5) * period;
    float inWall = step(abs(s) + halfWidth + 0.04, span);
    float window = klBox(vec2(cell, v), vec2(0.0, (band0 + band1) * 0.5),
      vec2(halfWidth, (band1 - band0) * 0.5), fp) * inWall;
    if (role == ${ROLE.door}) {
      float centre = step(abs(s), period * 0.5);
      float door = klBox(vec2(s, v), vec2(0.0, 0.4), vec2(${glsl(S.doorHalf)} * 1.2, 0.4), fp);
      window = mix(window, door, centre);
    }
    vec3 glazing = KL_OPENING;
#if KL_DETAIL >= 2
    // A slim mullion in each window.
    glazing = mix(glazing, plaster, klLines(cell, 1.0, 0.01, fp));
#endif
    diffuseColor.rgb = mix(plaster, glazing, window * step(0.5, float(role)));
  } else if (klKind == ${SURFACE.tile} || klKind == ${SURFACE.sheet}) {
    // Roofs: a darker eave edge, a lighter ridge line and slight weathering.
    vec3 roof = diffuseColor.rgb * (1.0 - klVariant * 0.1);
#if KL_DETAIL >= 2
    if (klKind == ${SURFACE.tile}) {
      // Tile courses parallel to the eave.
      roof *= 1.0 - 0.22 * klLines(height, ${glsl(S.tileCourse)}, ${glsl(S.tileCourse * 0.22)}, fp);
    } else {
      // Ribs of corrugated sheet running down the slope, and soft streaks of wear.
      roof *= 1.0 + 0.16 * klLines(s, ${glsl(S.corrugation)}, ${glsl(S.corrugation * 0.3)}, fp);
      roof *= mix(1.0, 0.9 + 0.12 * klNoise(vec2(s * 6.0, v * 1.5) + klVariant * 5.0),
        klDetail(0.17, fp));
    }
#endif
    roof *= mix(0.8, 1.0, smoothstep(0.0, 0.08, v));
    roof *= mix(1.0, 1.16, smoothstep(0.93, 0.99, v));
    diffuseColor.rgb = roof;
  } else if (klKind == ${SURFACE.timber}) {
#if KL_DETAIL >= 2
    // Posts stand on pale footings.
    if (role == ${ROLE.footing}) {
      diffuseColor.rgb = mix(diffuseColor.rgb, KL_CONCRETE, (1.0 - smoothstep(0.1, 0.13, v)) * 0.8);
    }
#endif
  } else if (klKind == ${SURFACE.rail}) {
#if KL_DETAIL >= 2
    // Balusters below a solid top rail.
    float gap = klLines(s, ${glsl(S.baluster)}, ${glsl(S.baluster * 0.45)}, fp) * (1.0 - step(0.72, v));
    diffuseColor.rgb = mix(diffuseColor.rgb, KL_OPENING, gap * 0.85);
#endif
  } else if (klKind == ${SURFACE.glass}) {
    // Towers: glazing between floor slabs, in the façade's own rhythm.
    float bay = vKlFace.y;
    float floorY = height / ${glsl(S.floor)};
    float slab = 0.0;
    float frame = 0.0;
    vec3 glass = diffuseColor.rgb;
    if (klVariant < 0.5) {
      // Curtain wall: thin floor lines, fine mullions.
      slab = klLines(height, ${glsl(S.floor)}, ${glsl(S.floor * 0.12)}, fp);
#if KL_DETAIL >= 2
      frame = 0.6 * klLines(s, bay, bay * 0.08, fp);
#endif
    } else if (klVariant < 1.5) {
      // Horizontal concrete bands between glazed floors.
      slab = klLines(height, ${glsl(S.floor)}, ${glsl(S.floor * 0.42)}, fp);
#if KL_DETAIL >= 2
      frame = 0.5 * klLines(s, bay, bay * 0.1, fp);
#endif
    } else {
      // Vertical concrete fins between narrow glazed bays, faint floor lines.
      slab = 0.5 * klLines(height, ${glsl(S.floor)}, ${glsl(S.floor * 0.08)}, fp);
#if KL_DETAIL >= 2
      frame = klLines(s, bay, bay * 0.3, fp);
#endif
    }
#if KL_DETAIL >= 3
    // Panes differ a little in tone.
    vec2 pane = vec2(floor(s / bay + 0.5), floor(floorY)) + klVariant * 13.0 + vKlFace.y * 31.0;
    glass *= mix(1.0, 0.9 + 0.18 * klHash(pane), klDetail(bay, fp));
#endif
    // Concrete frames at the corners, and a parapet at each setback.
    frame = max(frame, 1.0 - smoothstep(0.022, 0.022 + fp, span - abs(s)));
    slab = max(slab, smoothstep(0.985, 0.995, v));
    vec3 structure = mix(diffuseColor.rgb, KL_CONCRETE, klStructure);
    float structural = clamp(max(slab, frame), 0.0, 1.0);
    diffuseColor.rgb = mix(glass * 0.92, structure, structural);
    {
      // A scatter of lit panes: one cell per bay and floor, inset from its frame, so a lit
      // window never reads as a whole lit floor.
      vec2 cellId = vec2(floor(s / bay + 0.5), floor(floorY)) + vec2(klVariant * 13.0, vKlFace.y * 71.0);
      vec2 inCell = vec2(fract(s / bay + 0.5), fract(floorY));
      float pane = step(0.22, inCell.x) * step(inCell.x, 0.78) * step(0.3, inCell.y) * step(inCell.y, 0.78);
      float on = step(1.0 - ${glsl(S.litPanes)}, klHash(cellId)) * pane * (1.0 - structural);
      // City awakening (environmentalMotion.ts): during the moment the lit panes come on
      // one by one; skipped once settled.
      if (uMotion.w < 0.999) on *= step(klHash(cellId + 7.7), uMotion.w * 1.02);
      klLit = on * (0.5 + 0.5 * klHash(cellId + 3.1)) * klDetail(bay, fp * 0.5);
    }
  } else if (klKind == ${SURFACE.concrete}) {
    diffuseColor.rgb = mix(diffuseColor.rgb, KL_CONCRETE, klStructure);
  }
}`;

// Light and depth: a grade on the lit colour (see the header).
const lightingBody = () => /* glsl */ `{
  int klKind = int(vKlSurface.x + 0.5);
  bool klTower = klKind >= ${SURFACE.glass};
  float height = vKlWorld.y - KL_GROUND;
  vec3 worldNormal = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
  float lit = smoothstep(-0.25, 0.85, dot(worldNormal, KL_KEY));
  outgoingLight *= klTower ? mix(KL_TOWER_SHADE, KL_TOWER_KEY, lit)
                           : mix(KL_VILLAGE_COOL, KL_VILLAGE_WARM, lit);
#if KL_DETAIL >= 2
  if (klTower) {
    // Each tower a little lighter or darker (seeded by its façade and bay width, which
    // differ from tower to tower).
    outgoingLight *= 1.0 + ${glsl(L.towerSpread)} * (fract((vKlFace.y + vKlSurface.y * 0.37) * 157.3) - 0.5) * 2.0;
  } else {
    // Soft darkening towards the ground, under raised floors and around posts.
    outgoingLight *= mix(${glsl(L.contactShade)}, 1.0, smoothstep(0.0, ${glsl(L.contactHeight)}, height));
  }
#endif
  float haze = smoothstep(${glsl(L.hazeRange[0])}, ${glsl(L.hazeRange[1])}, length(vViewPosition));
#if KL_DETAIL >= 3
  haze *= mix(1.15, 0.85, smoothstep(0.0, 6.0, height));
#endif
  outgoingLight = mix(outgoingLight, KL_HAZE, clamp(haze * ${glsl(L.hazeAmount)}, 0.0, 1.0));
${cinematicGrade(KL_ATMOSPHERE.grade, { world: 'vKlWorld', normal: 'worldNormal', height: 'height', selected: 'klTower ? 1.0 : 0.0' })}
  // Lit windows glow warm, less so through the haze.
  outgoingLight += KL_LIT * klLit * (klTower ? ${glsl(L.litTower)} : ${glsl(L.litHouse)}) * (1.0 - 0.55 * haze);
  if (uMotion.y > 0.5 && klKind == 0 && abs(vKlSurface.y - 8.0) < 0.5) {
    // River highlight (environmentalMotion.ts): the only river animation, one soft warm
    // highlight that glides down the river with the reading phase (river vertices only).
    float mvBand = mix(3.0, -15.0, clamp(uMotion.x, 0.0, 1.0));
    float mvGlint = exp(-pow((vKlWorld.x - mvBand) / 1.5, 2.0));
    outgoingLight += KL_LIT * mvGlint * 0.48 * (0.65 + 0.35 * sin(vKlWorld.x * 7.0 + vKlWorld.z * 13.0));
  }
}
#include <opaque_fragment>`;

/** onBeforeCompile part for the city's colour pass (combine with the fade). */
export function withCitySurfaces(shader: WebGLProgramParametersWithUniforms) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', vertexHead)
    .replace('#include <project_vertex>', vertexBody);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', fragmentHead())
    .replace('#include <color_fragment>', fragmentBody())
    .replace('#include <opaque_fragment>', lightingBody());
}

/**
 * City awakening (environmentalMotion.ts): the palms stir once during the moment, in both
 * passes so the depth pre-pass matches; skipped when the pulse is 0. Weight in aSurface.z
 * (0 at the crown, 1 at the tip), each palm's phase (a fraction of a turn) in aSurface.w.
 * `declareSurface`: the depth material has no aSurface attribute of its own.
 */
export function withPalmStir(declareSurface: boolean) {
  return (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uMotion = ENVIRONMENTAL_MOTION.uniforms.kl;
    shader.vertexShader = shader.vertexShader
      .replace(
        'void main() {',
        `${declareSurface ? 'attribute vec4 aSurface;\n' : ''}uniform vec4 uMotion;\nvoid main() {`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
  if (uMotion.z > 0.0005 && aSurface.x < 0.5 && abs(aSurface.y - 7.0) < 0.5) {
    float mvPh = uMotion.w * 14.0 + aSurface.w * 6.2831853;
    float mvAmp = uMotion.z * aSurface.z;
    transformed.x += mvAmp * 0.07 * sin(mvPh);
    transformed.z += mvAmp * 0.045 * sin(mvPh * 0.73 + 1.3);
    transformed.y -= mvAmp * 0.012 * (0.5 + 0.5 * sin(mvPh * 1.1));
  }`,
      );
  };
}
