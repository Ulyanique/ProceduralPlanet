/**
 * Normal-map strength has to grow with the texture resolution so the
 * visual intensity stays roughly constant. Returns undefined for
 * unsupported resolutions (caller keeps its current value).
 */
const NORMAL_SCALE_BY_RESOLUTION = {
  256: 0.25,
  512: 0.5,
  1024: 1.0,
  2048: 1.5,
  4096: 3.0
}

export function normalScaleForResolution(resolution) {
  return NORMAL_SCALE_BY_RESOLUTION[resolution]
}
