import { ShaderLib, type WebGLProgramParametersWithUniforms } from 'three';
import { describe, expect, it } from 'vitest';
import { KL_ATMOSPHERE, PENANG_ATMOSPHERE, PERAK_ATMOSPHERE } from '../../content/atmosphere.ts';
import { KL_CITY } from '../../content/kualaLumpur.ts';
import { QUALITY, QUALITY_TIERS } from '../../engine/quality.ts';
import { cinematicGrade, SKY_UNIFORMS } from '../stageMaterials.ts';
import { buildCity } from './city.ts';
import { withCitySurfaces } from './cityMaterial.ts';
import { SURFACE } from './cityBuilder.ts';

describe('withCitySurfaces', () => {
  const patch = () => {
    const shader = {
      uniforms: {},
      vertexShader: ShaderLib.standard.vertexShader,
      fragmentShader: ShaderLib.standard.fragmentShader,
    } as unknown as WebGLProgramParametersWithUniforms;
    withCitySurfaces(shader);
    return shader;
  };

  it('injects its surfaces and its light-and-depth grade into the standard shader', () => {
    const { vertexShader, fragmentShader } = patch();
    // Every injection point exists in this three.js version, so nothing is silently skipped.
    expect(vertexShader).toContain('attribute vec4 aSurface;');
    expect(vertexShader).toContain('vKlWorld =');
    expect(fragmentShader).toContain('int klKind');
    // The haze (Phase 8C.3D: towards the sky along the view ray) runs once, after
    // lighting and before the output.
    const haze = fragmentShader.indexOf('outgoingLight = mix(outgoingLight, klAir');
    expect(haze).toBeGreaterThan(fragmentShader.indexOf('vec3 outgoingLight'));
    expect(haze).toBeLessThan(fragmentShader.indexOf('#include <opaque_fragment>'));
    expect(fragmentShader.match(/mix\(outgoingLight, klAir/g)).toHaveLength(1);
  });

  it('hazes into the shared sky, after the nightfall, with the fog folded in (Phase 8C.3D)', () => {
    const { fragmentShader, uniforms } = patch();
    // The same uniform objects the backdrop blends, so the city meets the sky behind it.
    for (const [name, uniform] of Object.entries(SKY_UNIFORMS)) {
      expect((uniforms as Record<string, unknown>)[name]).toBe(uniform);
    }
    expect(fragmentShader).toContain('vec3 klAir = landwovenSky(klView);');
    // The sky already carries the nightfall, so the haze is mixed after the city dims.
    expect(fragmentShader.indexOf('KL_NIGHT, uMotion.w')).toBeLessThan(
      fragmentShader.indexOf('mix(outgoingLight, klAir'),
    );
    // Kuala Lumpur's separate constant fog is gone; Penang and Perak keep theirs.
    expect(KL_ATMOSPHERE.grade.fogAmount).toBe(0);
    expect(fragmentShader).not.toContain('cineFog');
    for (const { grade } of [PENANG_ATMOSPHERE, PERAK_ATMOSPHERE]) {
      expect(grade.fogAmount).toBeGreaterThan(0);
      const glsl = cinematicGrade(grade, { world: 'w', normal: 'n', height: 'h', selected: '0.0' });
      expect(glsl).toContain('float cineFog = smoothstep(');
      expect(glsl).toContain('clamp(cineFog, 0.0, 1.0)');
    }
  });

  it('reaches full haze before the far fade begins, so the skyline softens before it dissolves', () => {
    const [, hazeFull] = KL_CITY.lighting.hazeRange;
    const [farFadeStart] = KL_CITY.depth.far;
    expect(hazeFull).toBeLessThanOrEqual(farFadeStart);
    // The village (its far edge) stays mostly clear of the haze.
    expect(KL_CITY.lighting.hazeRange[0]).toBeGreaterThan(5);
  });

  it('keeps the material and nightfall parameters restrained (Phase 8C.3D)', () => {
    const { surface: S, lighting: L, nightfall: N } = KL_CITY;
    const values = [
      S.trim,
      S.tileSaturation,
      S.sheetSheen,
      S.glassTone,
      L.plasterLift,
      L.reflectBase,
      L.reflectGrazing,
      L.riverGlint,
      N.dim,
      N.cool,
    ];
    for (const v of values) expect(Number.isFinite(v)).toBe(true);
    // Roofs keep most of their colour, but less than before; tile and sheet stay distinct.
    expect(S.tileSaturation).toBeGreaterThan(0.5);
    expect(S.tileSaturation).toBeLessThan(1);
    // Sky reflection never approaches a mirror.
    expect(L.reflectBase + L.reflectGrazing).toBeLessThanOrEqual(0.35);
    // Night dims without blacking out, and not every house window is lit.
    expect(N.dim).toBeGreaterThan(0.5);
    expect(N.dim).toBeLessThan(1);
    expect(S.litHouseWindows).toBeLessThan(0.5);
  });

  it('classifies leaves and fronds apart from the ground by height alone, on every tier', () => {
    const above = KL_CITY.surface.foliageAbove;
    for (const tier of QUALITY_TIERS) {
      const { geometry, village, ranges } = buildCity(QUALITY[tier].kualaLumpur);
      const surface = geometry.getAttribute('aSurface');
      const position = geometry.getAttribute('position');
      const index = geometry.index!.array;
      const plainHeights = (from: number, to: number) => {
        const heights: number[] = [];
        for (let i = from; i < to; i += 1) {
          const v = index[i] as number;
          if (surface.getX(v) === SURFACE.plain) heights.push(position.getY(v) - KL_CITY.groundY);
        }
        return heights;
      };
      const firstPart = Math.min(...village.map((p) => p.from));
      // Ground, lanes, banks and river: all below the threshold.
      expect(Math.max(...plainHeights(0, firstPart))).toBeLessThan(above);
      for (const part of village) {
        const heights = plainHeights(part.from, part.to);
        // Houses have no plain surfaces. Plants' leaves and fronds are all above the
        // threshold; only the feet of the banana stalks stand on the ground (their lowest
        // 0.06 takes the ground's light, a known, negligible strip).
        if (part.kind === 'house') expect(heights).toHaveLength(0);
        else {
          const low = heights.filter((h) => h <= above);
          if (part.kind !== 'banana') expect(low).toHaveLength(0);
          for (const h of low) expect(h).toBeCloseTo(0, 5);
        }
      }
      // The skyline draws nothing plain.
      expect(plainHeights(ranges.skyline[0], ranges.skyline[1])).toHaveLength(0);
    }
  });
});
