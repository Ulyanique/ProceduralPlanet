import * as THREE from 'three'
import { toCanvasColor, mix, randomTintedColor, randomWaterColor } from '../../src/js/utils/color'

/** Return an rng that cycles through the given values. */
function seq(values) {
  let i = 0
  return () => values[i++ % values.length]
}

const baseColor = () => new THREE.Color().setHSL(0.5, 0.4, 0.4)
const tintOpts = { colorAngle: 0.3, satRange: 0.2, lightRange: 0.2 }

function expectRgb8(color) {
  expect(color).toHaveProperty('r')
  expect(color).toHaveProperty('g')
  expect(color).toHaveProperty('b')
  for (const channel of ['r', 'g', 'b']) {
    expect(Number.isInteger(color[channel])).toBe(true)
    expect(color[channel]).toBeGreaterThanOrEqual(0)
    expect(color[channel]).toBeLessThanOrEqual(255)
  }
}

describe('toCanvasColor', () => {
  test('formats 0..1 floats as integer rgba', () => {
    expect(toCanvasColor({ r: 1, g: 0.5, b: 0 })).toBe('rgba(255, 128, 0, 1.0)')
  })

  test('rounds to nearest integer', () => {
    expect(toCanvasColor({ r: 0.002, g: 0.999, b: 0.5 })).toBe('rgba(1, 255, 128, 1.0)')
  })
})

describe('mix', () => {
  test('interpolates linearly', () => {
    expect(mix(0, 10, 0.25)).toBe(2.5)
    expect(mix(5, 5, 0.9)).toBe(5)
    expect(mix(0, 1, 0)).toBe(0)
    expect(mix(0, 1, 1)).toBe(1)
  })
})

describe('randomTintedColor', () => {
  test('is deterministic for the same rng sequence', () => {
    const a = randomTintedColor(seq([0.7, 0.5, 0.5, 0.5]), baseColor(), tintOpts)
    const b = randomTintedColor(seq([0.7, 0.5, 0.5, 0.5]), baseColor(), tintOpts)
    expect(a).toEqual(b)
  })

  test('does not mutate the base color', () => {
    const base = baseColor()
    const before = base.getHSL()
    randomTintedColor(seq([0.7, 0.5, 0.5, 0.5]), base, tintOpts)
    expect(base.getHSL()).toEqual(before)
  })

  test('always returns 8-bit integer channels', () => {
    const values = []
    for (let i = 0; i < 100; i++) values.push((i * 0.137) % 1)
    const rng = seq(values)
    for (let i = 0; i < 100; i++) {
      expectRgb8(randomTintedColor(rng, baseColor(), tintOpts))
    }
  })

  test('clamps negative lightness instead of producing invalid HSL', () => {
    const darkBase = new THREE.Color().setHSL(0.5, 0.4, 0.05)
    const color = randomTintedColor(seq([0.1, 0.5, 0.5, 0.0]), darkBase, tintOpts)
    expectRgb8(color)
  })
})

describe('randomWaterColor', () => {
  test('is deterministic for the same rng sequence', () => {
    const opts = { colorAngle: 0.3 }
    const a = randomWaterColor(seq([0.7, 0.5, 0.9, 0.9]), baseColor(), opts)
    const b = randomWaterColor(seq([0.7, 0.5, 0.9, 0.9]), baseColor(), opts)
    expect(a).toEqual(b)
  })

  test('always returns 8-bit integer channels', () => {
    const values = []
    for (let i = 0; i < 100; i++) values.push((i * 0.173) % 1)
    const rng = seq(values)
    const opts = { colorAngle: 0.3 }
    for (let i = 0; i < 100; i++) {
      expectRgb8(randomWaterColor(rng, baseColor(), opts))
    }
  })
})
