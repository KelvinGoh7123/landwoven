import { ShaderLib, type WebGLProgramParametersWithUniforms } from 'three';
import { describe, expect, it } from 'vitest';
import { KL_CITY } from '../../content/kualaLumpur.ts';
import { withCitySurfaces } from './cityMaterial.ts';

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
    expect(fragmentShader).toContain('KL_HAZE');
    // The grade runs once, after lighting and before the output.
    const grade = fragmentShader.indexOf('outgoingLight = mix(outgoingLight, KL_HAZE');
    expect(grade).toBeGreaterThan(fragmentShader.indexOf('vec3 outgoingLight'));
    expect(grade).toBeLessThan(fragmentShader.indexOf('#include <opaque_fragment>'));
    expect(fragmentShader.match(/KL_HAZE, clamp/g)).toHaveLength(1);
  });

  it('reaches full haze before the far fade begins, so the skyline softens before it dissolves', () => {
    const [, hazeFull] = KL_CITY.lighting.hazeRange;
    const [farFadeStart] = KL_CITY.depth.far;
    expect(hazeFull).toBeLessThanOrEqual(farFadeStart);
    // The village (its far edge) stays mostly clear of the haze.
    expect(KL_CITY.lighting.hazeRange[0]).toBeGreaterThan(5);
  });
});
