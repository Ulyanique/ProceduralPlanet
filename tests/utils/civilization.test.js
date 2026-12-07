import { civilizationLevel } from '../../src/js/utils/civilization'

describe('civilizationLevel', () => {
  test('is repeatable and independent from the terrain RNG', () => {
    expect(civilizationLevel('Ikmiboda Di Dosc')).toBe(0)
    expect(civilizationLevel('Ikmiboda Di Dosc')).toBe(0)
  })

  test('maps seeds to a small set of plausible settlement levels', () => {
    const levels = new Set()
    for (let i = 0; i < 500; i++) levels.add(civilizationLevel(`world-${i}`))
    expect(levels).toEqual(new Set([0, 0.22, 0.5, 0.85]))
  })

  test('most generated worlds have no city lights', () => {
    let emptyWorlds = 0
    const sampleSize = 1000
    for (let i = 0; i < sampleSize; i++) {
      if (civilizationLevel(`world-${i}`) === 0) emptyWorlds++
    }
    expect(emptyWorlds / sampleSize).toBeGreaterThan(0.6)
    expect(emptyWorlds / sampleSize).toBeLessThan(0.7)
  })
})
