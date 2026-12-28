/**
 * Can this browser draw the television, and on a real graphics chip? Without one it would crawl, so
 * those visitors get a flat test card instead.
 */
export const has3d = (() => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
})();
