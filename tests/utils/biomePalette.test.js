import {
  clamp,
  lerp,
  smoothstep,
  hslToRgb,
  hashGrain,
  biomeBaseColor
} from '../../src/js/utils/biomePalette'

const luma = c => 0.299 * c.r + 0.587 * c.g + 0.114 * c.b
const spread = c => Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b)
const isRgb8 = c =>
  [c.r, c.g, c.b].every(v => Number.isInteger(v) && v >= 0 && v <= 255)

describe('math helpers', () => {
  test('clamp', () => {
    expect(clamp(5, 0, 1)).toBe(1)
    expect(clamp(-5, 0, 1)).toBe(0)
    expect(clamp(0.5, 0, 1)).toBe(0.5)
  })

  test('lerp', () => {
    expect(lerp(0, 10, 0.5)).toBe(5)
    expect(lerp(2, 2, 0.9)).toBe(2)
  })

  test('smoothstep is 0 below edge0 and 1 above edge1', () => {
    expect(smoothstep(0.6, 0.85, 0.5)).toBe(0)
    expect(smoothstep(0.6, 0.85, 0.9)).toBe(1)
    const mid = smoothstep(0.6, 0.85, 0.725)
    expect(mid).toBeGreaterThan(0)
    expect(mid).toBeLessThan(1)
  })
})

describe('hslToRgb', () => {
  test('primary hues', () => {
    expect(hslToRgb(0, 1, 0.5)).toEqual({ r: 255, g: 0, b: 0 })
    expect(hslToRgb(1 / 3, 1, 0.5)).toEqual({ r: 0, g: 255, b: 0 })
    expect(hslToRgb(2 / 3, 1, 0.5)).toEqual({ r: 0, g: 0, b: 255 })
  })

  test('grayscale when saturation is 0', () => {
    expect(hslToRgb(0.5, 0, 0)).toEqual({ r: 0, g: 0, b: 0 })
    expect(hslToRgb(0.5, 0, 1)).toEqual({ r: 255, g: 255, b: 255 })
    expect(hslToRgb(0.5, 0, 0.5)).toEqual({ r: 128, g: 128, b: 128 })
  })

  test('clamps out-of-range channels to valid bytes', () => {
    expect(isRgb8(hslToRgb(1.7, 2, -1))).toBe(true)
    expect(isRgb8(hslToRgb(-3, -1, 4))).toBe(true)
  })
})

describe('hashGrain', () => {
  test('deterministic for the same coordinates', () => {
    expect(hashGrain(13, 37)).toBe(hashGrain(13, 37))
  })

  test('stays within [-1, 1]', () => {
    for (let x = 0; x < 32; x++) {
      for (let y = 0; y < 32; y++) {
        const g = hashGrain(x, y)
        expect(g).toBeGreaterThanOrEqual(-1)
        expect(g).toBeLessThanOrEqual(1)
      }
    }
  })

  test('varies across pixels', () => {
    const values = new Set()
    for (let x = 0; x < 16; x++) {
      for (let y = 0; y < 16; y++) values.add(hashGrain(x, y).toFixed(6))
    }
    expect(values.size).toBeGreaterThan(200)
  })
})

describe('biomeBaseColor', () => {
  const W = 0.3 // water level used across the tests

  test('deep ocean is darker than shallow water', () => {
    const deep = biomeBaseColor(0, 0.5, W, 0)
    const shallow = biomeBaseColor(W - 0.01, 0.5, W, 0)
    expect(luma(deep)).toBeLessThan(luma(shallow))
  })

  test('ocean is blue-dominant', () => {
    const c = biomeBaseColor(0.1, 0.5, W, 0)
    expect(c.b).toBeGreaterThan(c.r)
    expect(c.b).toBeGreaterThan(c.g)
  })

  test('beach band is warm sand above the water line', () => {
    const c = biomeBaseColor(W + 0.01, 0.5, W, 0)
    expect(c.r).toBeGreaterThan(c.b)
    expect(c.r).toBeGreaterThan(c.g)
  })

  test('dry land is lighter and yellower than wet forest', () => {
    const desert = biomeBaseColor(0.5, 0.02, W, 0)
    const forest = biomeBaseColor(0.5, 0.95, W, 0)
    expect(luma(desert)).toBeGreaterThan(luma(forest))
    expect(desert.r).toBeGreaterThan(desert.b)
    expect(forest.g).toBeGreaterThan(forest.r)
  })

  test('grassland is more saturated than bare rock', () => {
    const grass = biomeBaseColor(0.5, 0.5, W, 0)
    const rock = biomeBaseColor(0.9, 0.5, W, 0)
    expect(spread(grass)).toBeGreaterThan(spread(rock))
  })

  test('the highest peaks are snow', () => {
    const snow = biomeBaseColor(1.0, 0.5, W, 0)
    expect(Math.min(snow.r, snow.g, snow.b)).toBeGreaterThan(200)
  })

  test('grain brightens the sample', () => {
    const dark = biomeBaseColor(0.5, 0.5, W, -1)
    const bright = biomeBaseColor(0.5, 0.5, W, 1)
    expect(luma(bright)).toBeGreaterThan(luma(dark))
  })

  test('pure without grain', () => {
    expect(biomeBaseColor(0.42, 0.61, W)).toEqual(biomeBaseColor(0.42, 0.61, W))
  })

  test('every grid sample is a valid 8-bit color', () => {
    for (let i = 0; i <= 20; i++) {
      for (let j = 0; j <= 20; j++) {
        const c = biomeBaseColor(i / 20, j / 20, W, hashGrain(i, j))
        expect(isRgb8(c)).toBe(true)
      }
    }
  })

  test('works for extreme water levels', () => {
    for (const w of [0.1, 0.5]) {
      for (let i = 0; i <= 10; i++) {
        expect(isRgb8(biomeBaseColor(i / 10, 0.5, w, 0))).toBe(true)
      }
    }
  })
})
