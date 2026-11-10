/**
 * Cheap WebGL capability check, run before the 3D chunk is downloaded. It creates a
 * throwaway canvas, asks for a context, then releases it. Any failure means "no WebGL",
 * and the site falls back to its static stage (the story itself is plain DOM).
 */
export function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}
