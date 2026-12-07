import { createPlanetaryProfile } from '../../src/js/utils/planetaryPhysics'

describe('createPlanetaryProfile', () => {
  test('returns reproducible physical properties for a seed', () => {
    expect(createPlanetaryProfile('Ikmiboda Di Dosc')).toEqual(createPlanetaryProfile('Ikmiboda Di Dosc'))
  })

  test('derives mass and gravity consistently from radius and bulk density', () => {
    const profile = createPlanetaryProfile('physics-check')
    const densityEarth = profile.massEarth / Math.pow(profile.radiusEarth, 3)
    expect(profile.gravityG).toBeCloseTo(profile.massEarth / Math.pow(profile.radiusEarth, 2), 12)
    expect(densityEarth).toBeGreaterThan(0)
  })

  test('derives atmospheric scale height from temperature, composition and gravity', () => {
    const profile = createPlanetaryProfile('scale-height-check')
    const expected = 8.314462618 * profile.temperatureK
      / (profile.meanMolarMassKgPerMol * profile.surfaceGravityMetersPerSecondSquared) / 1000
    expect(profile.scaleHeightKm).toBeCloseTo(expected, 10)
    expect(profile.scaleHeightKm).toBeGreaterThan(0)
  })

  test('estimates equilibrium temperature from luminosity, orbit and albedo', () => {
    const profile = createPlanetaryProfile('climate-check')
    const expected = 278.5
      * Math.pow(profile.stellarLuminositySolar, 0.25)
      / Math.sqrt(profile.orbitalDistanceAU)
      * Math.pow(1 - profile.bondAlbedo, 0.25)
    expect(profile.equilibriumTemperatureK).toBeCloseTo(expected, 10)
    expect(profile.temperatureK).toBeGreaterThan(0)
  })

  test('seed sampling eventually produces every supported planet class', () => {
    const types = new Set()
    for (let i = 0; i < 1000; i++) types.add(createPlanetaryProfile(`class-${i}`).id)
    expect(types).toEqual(new Set([
      'terrestrial', 'ocean', 'desert', 'ice', 'volcanic', 'gas-giant', 'ice-giant'
    ]))
  })

  test('atmospheric mixtures are normalized to 100 percent', () => {
    const profile = createPlanetaryProfile('atmosphere-check')
    expect(profile.atmosphere.reduce((sum, gas) => sum + gas.percent, 0)).toBe(100)
  })
})
