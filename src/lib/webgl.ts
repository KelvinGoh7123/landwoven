/**
 * Cheap WebGL capability check, run before the 3D chunk is downloaded. It creates a
 * throwaway canvas, asks for a context, then releases it. Any failure means "no WebGL",
 * and the site falls back to its static stage (the story itself is plain DOM).
 *
 * three.js r187's WebGLRenderer requires WebGL 2, so a WebGL 1-only browser gets the same
 * static fallback as one without WebGL (supportsWebGL() is false for both).
 */
export function webglVersion(): 0 | 1 | 2 {
  try {
    const canvas = document.createElement('canvas');
    const gl2 = canvas.getContext('webgl2');
    const gl = gl2 ?? canvas.getContext('webgl');
    if (!gl) return 0;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return gl2 ? 2 : 1;
  } catch {
    return 0;
  }
}

/** True only when the 3D stage can actually run (WebGL 2). */
export function supportsWebGL(): boolean {
  return webglVersion() === 2;
}
