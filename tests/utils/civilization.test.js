import { civilizationLevel } from '../../src/js/utils/civilization'

describe('civilizationLevel', () => {
  test('is repeatable and independent from the terrain RNG', () => {
    expect(civilizationLevel('Ikmiboda Di Dosc')).toBe(0)
    expect(civilizationLevel('Ikmiboda Di Dosc')).toBe(0)
  })

  test('never assigns city lights to worlds without potentially habitable surface conditions', () => {
    const gasGiant = {
      id: 'gas-giant', solidSurface: false, temperatureK: 150, atmosphericPressureBar: 3,
      surfaceLiquidWaterPossible: false
    }
    const hotDesert = {
      id: 'desert', solidSurface: true, temperatureK: 390, atmosphericPressureBar: 1,
      surfaceLiquidWaterPossible: false
    }
    expect(civilizationLevel('eligible-seed', gasGiant)).toBe(0)
    expect(civilizationLevel('eligible-seed', hotDesert)).toBe(0)
  })

  test('allows a seeded settlement level only when basic surface-habitability checks pass', () => {
    const temperateWorld = {
      id: 'terrestrial', solidSurface: true, temperatureK: 288, atmosphericPressureBar: 1,
      surfaceLiquidWaterPossible: true,
      atmosphere: [{name: 'O₂', percent: 21}]
    }
    expect(civilizationLevel('habitable-7', temperateWorld)).toBe(0.85)
  })

  test('rejects otherwise temperate oxygenated worlds if surface pressure cannot sustain liquid water', () => {
    const dryWorld = {
      id: 'terrestrial', solidSurface: true, temperatureK: 288, atmosphericPressureBar: 1,
      surfaceLiquidWaterPossible: false,
      atmosphere: [{name: 'O₂', percent: 21}]
    }
    expect(civilizationLevel('habitable-7', dryWorld)).toBe(0)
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
