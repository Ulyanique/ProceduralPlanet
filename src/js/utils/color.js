import { randInRange } from './rng'

/**
 * Pure color helpers used by the Biome palette generator.
 * All functions take an explicit `rng` so they are deterministic in tests.
 */

/**
 * Format a THREE.Color-like object ({r, g, b} in 0..1) as a CSS rgba() string.
 */
export function toCanvasColor(c) {
  return 'rgba(' + Math.round(c.r * 255) + ', ' + Math.round(c.g * 255) + ', ' + Math.round(c.b * 255) + ', 1.0)'
}

/**
 * Linear interpolation between two numbers.
 */
export function mix(v1, v2, amount) {
  const dist = v2 - v1
  return v1 + (dist * amount)
}

/**
 * Shared hue-offset selection: with equal probability keep the hue,
 * shift it by +colorAngle or by -colorAngle (plus small jitter).
 */
function hueOffset(rng, colorAngle) {
  const range = 0.1
  const n = rng()
  if (n < 0.33) return 0.0 + randInRange(rng, -range, range)
  if (n < 0.66) return colorAngle + randInRange(rng, -range, range)
  return -colorAngle + randInRange(rng, -range, range)
}

/**
 * Derive a random tinted color (0..255 integers) around a base color.
 * `opts` = { colorAngle, satRange, lightRange }
 */
export function randomTintedColor(rng, baseColor, opts) {
  const hOffset = hueOffset(rng, opts.colorAngle)
  const sOffset = randInRange(rng, -opts.satRange, opts.satRange)
  const lOffset = randInRange(rng, -opts.lightRange, opts.lightRange)

  const c = baseColor.getHSL()
  c.h += hOffset
  c.s += sOffset
  c.l += lOffset
  if (c.l < 0) {
    c.l = Math.abs(c.l) * 0.3
  }

  const newColor = baseColor.clone()
  newColor.setHSL(c.h, c.s, c.l)
  return {
    r: Math.round(newColor.r * 255),
    g: Math.round(newColor.g * 255),
    b: Math.round(newColor.b * 255)
  }
}

/**
 * Derive a random water color (0..255 integers): hue follows the base
 * palette, saturation/lightness are re-rolled into a darker range.
 * `opts` = { colorAngle }
 */
export function randomWaterColor(rng, baseColor, opts) {
  const hOffset = hueOffset(rng, opts.colorAngle)

  const newColor = baseColor.clone()
  const c = newColor.getHSL()
  c.h += hOffset
  c.s = randInRange(rng, 0.0, 0.6)
  c.l = randInRange(rng, 0.1, 0.4)
  newColor.setHSL(c.h, c.s, c.l)

  return {
    r: Math.round(newColor.r * 255),
    g: Math.round(newColor.g * 255),
    b: Math.round(newColor.b * 255)
  }
}
