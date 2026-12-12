import {
  canSupportSurfaceLiquidWater,
  createPlanetaryProfile,
  saturationVaporPressureBar
} from '../../src/js/utils/planetaryPhysics'

describe('surface liquid-water pressure check', () => {
  test('estimates water saturation pressure across representative temperatures', () => {
    expect(saturationVaporPressureBar(293.15)).toBeCloseTo(0.0233, 3)
    expect(saturationVaporPressureBar(373.15)).toBeCloseTo(1.019, 2)
    expect(saturationVaporPressureBar(473.15)).toBeCloseTo(15.52, 1)
  })

  test('requires pressure above saturation and temperature below the critical point', () => {
    expect(canSupportSurfaceLiquidWater(293.15, 0.02)).toBe(false)
    expect(canSupportSurfaceLiquidWater(293.15, 0.03)).toBe(true)
    expect(canSupportSurfaceLiquidWater(400, 1)).toBe(false)
    expect(canSupportSurfaceLiquidWater(400, 60)).toBe(true)
    expect(canSupportSurfaceLiquidWater(273.15, 1)).toBe(false)
    expect(canSupportSurfaceLiquidWater(647.096, 1000)).toBe(false)
    expect(canSupportSurfaceLiquidWater(300, Infinity)).toBe(false)
  })
})

describe('createPlanetaryProfile', () => {
  test('returns reproducible physical properties for a seed', () => {
    expect(createPlanetaryProfile('Ikmiboda Di Dosc')).toEqual(createPlanetaryProfile('Ikmiboda Di Dosc'))
  })

  test('uses a consistent main-sequence star and Kepler orbital period', () => {
    const profile = createPlanetaryProfile('stellar-orbit-check')
    const star = profile.star
    const expectedLuminosity = star.massSolar < 0.43
      ? 0.23 * Math.pow(star.massSolar, 2.3)
      : Math.pow(star.massSolar, star.massSolar <= 1 ? 4 : 3.5)
    expect(star.luminositySolar).toBeCloseTo(expectedLuminosity, 12)
    expect(star.effectiveTemperatureK).toBeCloseTo(
      5772 * Math.pow(star.luminositySolar / Math.pow(star.radiusSolar, 2), 0.25),
      10
    )
    expect(star.ageGyr).toBeGreaterThan(0)
    expect(star.ageGyr).toBeLessThan(star.mainSequenceLifetimeGyr)
    expect(Math.pow(profile.orbitalPeriodYears, 2)).toBeCloseTo(
      Math.pow(profile.orbitalDistanceAU, 3) / star.massSolar,
      10
    )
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
      * Math.pow(1 - profile.orbitalEccentricity * profile.orbitalEccentricity, -0.125)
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

  test('chemical abundance changes greenhouse opacity within one planet class', () => {
    const profiles = []
    for (let i = 0; i < 500; i++) {
      const profile = createPlanetaryProfile(`chemistry-class-${i}`)
      if (profile.id === 'terrestrial') profiles.push(profile)
    }
    const first = profiles[0]
    const varied = profiles.find(profile =>
      JSON.stringify(profile.atmosphere) !== JSON.stringify(first.atmosphere)
      && profile.greenhouseOpticalDepth !== first.greenhouseOpticalDepth
    )
    expect(varied).toBeDefined()
  })

  test('atmospheric mixtures are seed-variable, repeatable and normalized', () => {
    const profile = createPlanetaryProfile('atmosphere-check')
    const sameSeed = createPlanetaryProfile('atmosphere-check')
    const otherSeed = createPlanetaryProfile('different-atmosphere-check')
    const total = profile.atmosphere.reduce((sum, gas) => sum + gas.percent, 0)

    expect(profile.atmosphere).toEqual(sameSeed.atmosphere)
    expect(profile.atmosphere).not.toEqual(otherSeed.atmosphere)
    expect(total).toBeCloseTo(100, 10)
    expect(profile.atmosphere.every(gas => gas.percent >= 0)).toBe(true)
  })
})
