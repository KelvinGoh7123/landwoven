import { Color, ShaderLib, Vector4, type WebGLProgramParametersWithUniforms } from 'three';
import { describe, expect, it } from 'vitest';
import {
  KL_ATMOSPHERE,
  PENANG_ATMOSPHERE,
  PERAK_ATMOSPHERE,
  SCENE_LIGHTS,
  type ChapterAtmosphere,
} from '../content/atmosphere.ts';
import { KL_CITY } from '../content/kualaLumpur.ts';
import { PENANG_STREET } from '../content/penang.ts';
import { PERAK_LANDSCAPE } from '../content/perak.ts';
import { colors } from '../styles/tokens.ts';
import { withCitySurfaces } from './kuala-lumpur/cityMaterial.ts';
import { streetSurfaces } from './penang/streetMaterial.ts';
import { withLandscapeSurfaces } from './perak/landscapeMaterial.ts';
import {
  blendLights,
  cinematicGrade,
  createOpacityUniform,
  lightTint,
  toneColor,
} from './stageMaterials.ts';

const CHAPTERS: readonly ChapterAtmosphere[] = [PENANG_ATMOSPHERE, PERAK_ATMOSPHERE, KL_ATMOSPHERE];
const RIGS = CHAPTERS.map(({ rig }) => rig);
const close = (a: Color, b: Color) => {
  expect(a.r).toBeCloseTo(b.r, 5);
  expect(a.g).toBeCloseTo(b.g, 5);
  expect(a.b).toBeCloseTo(b.b, 5);
};
const lightness = (colour: Color) => colour.getHSL({ h: 0, s: 0, l: 0 }).l;

describe('blendLights', () => {
  it('falls back to the original scene lights whenever no chapter world is visible', () => {
    // The hero, the threshold, the 6H thread-only moments and the epilogue.
    const lights = blendLights(RIGS, [0, 0, 0]);
    close(lights.ambient, new Color(0.7, 0.7, 0.7));
    close(lights.direct, new Color(1.4, 1.4, 1.4));
    expect(lights.position).toEqual([3, 6, 4]);
    expect(SCENE_LIGHTS.ambientIntensity).toBe(0.7);
    expect(SCENE_LIGHTS.directIntensity).toBe(1.4);
  });

  it('uses exactly the rig of a chapter while that world is fully visible', () => {
    CHAPTERS.forEach(({ rig }, index) => {
      const weights = [0, 0, 0];
      weights[index] = 1;
      const lights = blendLights(RIGS, weights);
      close(lights.ambient, lightTint(rig.ambient).multiplyScalar(rig.ambientIntensity));
      close(lights.direct, lightTint(rig.direct).multiplyScalar(rig.directIntensity));
      lights.position.forEach((value, axis) => expect(value).toBeCloseTo(rig.position[axis] ?? 0));
    });
  });

  it('cross-fades continuously with visibility and never exceeds one full rig', () => {
    const none = blendLights(RIGS, [0, 0, 0]);
    const half = blendLights(RIGS, [0.5, 0, 0]);
    const full = blendLights(RIGS, [1, 0, 0]);
    expect(half.direct.r).toBeCloseTo((none.direct.r + full.direct.r) / 2, 5);
    expect(half.position[0]).toBeCloseTo((none.position[0] + full.position[0]) / 2, 5);
    // Overlapping or out-of-range visibilities are capped at one full rig.
    close(blendLights(RIGS, [1, 1, 2]).direct, full.direct);
  });
});

describe('colour helpers', () => {
  it('eases a light tint from white and keeps the hue of the token', () => {
    close(lightTint({ token: 'pg-ochre', amount: 0 }), new Color(1, 1, 1));
    const ochre = lightTint({ token: 'pg-ochre', amount: 1 });
    expect(Math.max(ochre.r, ochre.g, ochre.b)).toBeCloseTo(1);
    expect(ochre.r).toBeGreaterThan(ochre.b);
  });

  it('mixes tones from design tokens only', () => {
    close(toneColor({ token: 'kl-night' }), new Color(colors['kl-night']));
    const expected = new Color(colors['pk-jade'])
      .lerp(new Color(colors['pk-cave']), 0.5)
      .multiplyScalar(2);
    close(toneColor({ token: 'pk-jade', toward: 'pk-cave', amount: 0.5, gain: 2 }), expected);
  });
});

describe('cinematicGrade', () => {
  const inputs = { world: 'p', normal: 'n', height: 'h', selected: '0.0' };

  it('keeps the rim behind the CINEMATIC_RIM define (standard and high tiers only)', () => {
    const glsl = cinematicGrade(PENANG_ATMOSPHERE.grade, inputs);
    const guard = glsl.indexOf('#if defined(CINEMATIC_RIM) && CINEMATIC_RIM >= 1');
    expect(guard).toBeGreaterThan(-1);
    expect(glsl.indexOf('cineRim')).toBeGreaterThan(guard);
    expect(glsl.lastIndexOf('cineRim')).toBeLessThan(glsl.indexOf('#endif'));
  });

  it('reads no textures and no time, so a frame depends only on the scroll position', () => {
    const glsl = cinematicGrade(KL_ATMOSPHERE.grade, inputs);
    expect(glsl).not.toMatch(/texture|time/i);
    expect(glsl).toContain('outgoingLight *= mix(cineFill, cineKey, cineLit)');
  });
});

describe('chapter materials', () => {
  const standard = () =>
    ({
      uniforms: {},
      vertexShader: ShaderLib.standard.vertexShader,
      fragmentShader: ShaderLib.standard.fragmentShader,
    }) as unknown as WebGLProgramParametersWithUniforms;
  const build = {
    penang: () => {
      const shader = standard();
      const fade = { value: new Vector4(0.8, 2.6, 20, 32) };
      streetSurfaces(fade, createOpacityUniform(1), createOpacityUniform(-1))(shader);
      return shader.fragmentShader;
    },
    perak: () => {
      const shader = standard();
      withLandscapeSurfaces(shader);
      return shader.fragmentShader;
    },
    kl: () => {
      const shader = standard();
      withCitySurfaces(shader);
      return shader.fragmentShader;
    },
  };

  it.each(Object.entries(build))(
    '%s applies the cinematic grade once, after its own grade and before the output',
    (_, fragmentFor) => {
      const fragment = fragmentFor();
      // The grade's key-to-fill line (Kuala Lumpur leaves out the grade's fog since Phase
      // 8C.3D: its haze goes towards its sky instead, cityMaterial.test.ts).
      expect(fragment.match(/float cineFacing/g)).toHaveLength(1);
      const grade = fragment.indexOf('float cineFacing');
      expect(grade).toBeGreaterThan(fragment.indexOf('vec3 outgoingLight'));
      expect(grade).toBeLessThan(fragment.indexOf('#include <opaque_fragment>'));
    },
  );

  it('gives the limestone (Perak) and the towers (Kuala Lumpur) their own key and fill', () => {
    expect(build.perak()).toMatch(/cineKey = mix\([^;]+, pkBare\)/);
    expect(build.kl()).toMatch(/cineKey = mix\([^;]+, klTower \? 1\.0 : 0\.0\)/);
  });
});

describe('chapter atmospheres (Phase 6I.1; Natural Light & Air, Phase 8C.1)', () => {
  it('settles every environment solid: the soft silhouettes are retired', () => {
    expect(PENANG_STREET.opacity).toBe(1);
    expect(PERAK_LANDSCAPE.opacity).toBe(1);
    expect(KL_CITY.opacity).toBe(1);
  });

  it('lights the environments with the environment palette, not the editorial one', () => {
    for (const { grade, rig } of CHAPTERS) {
      for (const tone of [grade.keyMain, grade.keySelected, rig.direct]) {
        if (tone.token.startsWith('env-')) continue;
        // Kuala Lumpur keeps its tungsten and glass keys: the warm village in a cool city.
        expect(tone.token).toMatch(/^kl-/);
      }
    }
    expect(PENANG_ATMOSPHERE.grade.keyMain.token).toBe('env-pg-sun');
    expect(PENANG_ATMOSPHERE.grade.fillMain.token).not.toBe('pg-indigo');
  });

  it('gives each chapter a sky whose upper colour is its editorial colour', () => {
    expect(PENANG_ATMOSPHERE.sky.zenith.token).toBe('pg-indigo');
    expect(PERAK_ATMOSPHERE.sky.zenith.token).toBe('pk-cave');
    expect(KL_ATMOSPHERE.sky.zenith.token).toBe('kl-night');
  });

  it('fades distance into the horizon air, never into the page colour', () => {
    for (const { grade, sky } of CHAPTERS) {
      expect(grade.fog).toEqual(sky.horizon);
      expect(sky.horizon.token).toMatch(/^env-/);
    }
  });

  it('keeps Perak’s haze darker than its limestone, so rock never turns pale against it', () => {
    const air = toneColor(PERAK_ATMOSPHERE.sky.horizon);
    expect(lightness(air)).toBeLessThan(lightness(new Color(colors['env-limestone'])));
    expect(PERAK_ATMOSPHERE.grade.fogAmount).toBeLessThanOrEqual(0.45);
    expect(PERAK_ATMOSPHERE.grade.keySelected.gain ?? 1).toBeGreaterThan(
      PERAK_ATMOSPHERE.grade.keyMain.gain ?? 1,
    );
  });

  it('keeps the Kuala Lumpur houses warm and the skyline cool', () => {
    const warm = lightTint(KL_ATMOSPHERE.grade.keyMain);
    const cool = lightTint(KL_ATMOSPHERE.grade.keySelected);
    expect(warm.r).toBeGreaterThan(warm.b);
    expect(cool.b).toBeGreaterThan(cool.r);
    // The warm house key leads the tower key.
    expect(KL_ATMOSPHERE.grade.keyMain.gain ?? 1).toBeGreaterThan(
      KL_ATMOSPHERE.grade.keySelected.gain ?? 1,
    );
  });

  it('keeps every sky’s glow and vignette restrained', () => {
    for (const { sky } of CHAPTERS) {
      expect(sky.glow.gain ?? 1).toBeLessThanOrEqual(0.35);
      expect(sky.vignette).toBeLessThanOrEqual(0.2);
    }
  });
});
