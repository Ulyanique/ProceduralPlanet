import { generatePlanetName, capitalizeFirstLetter } from '../../src/js/utils/planetName'

describe('capitalizeFirstLetter', () => {
  test('capitalizes the first letter', () => {
    expect(capitalizeFirstLetter('alpha')).toBe('Alpha')
  })

  test('leaves an already capitalized string unchanged', () => {
    expect(capitalizeFirstLetter('Alpha')).toBe('Alpha')
  })

  test('handles empty string', () => {
    expect(capitalizeFirstLetter('')).toBe('')
  })
})

describe('generatePlanetName', () => {
  const word = w => () => w

  test('produces one word when rng > 0.8', () => {
    expect(generatePlanetName(() => 0.9, word('gamma'))).toBe('Gamma')
  })

  test('produces two words when 0.4 < rng <= 0.8', () => {
    expect(generatePlanetName(() => 0.5, word('beta'))).toBe('Beta Beta')
  })

  test('produces three words when rng <= 0.4', () => {
    expect(generatePlanetName(() => 0.1, word('alpha'))).toBe('Alpha Alpha Alpha')
  })

  test('passes the length hint to the word generator', () => {
    const spy = jest.fn(() => 'x')
    generatePlanetName(() => 0.1, spy)
    expect(spy).toHaveBeenCalledTimes(3)
    expect(spy).toHaveBeenCalledWith({ min: 2, max: 8 })
  })

  test('default generator yields a capitalized 1-3 word name', () => {
    for (let i = 0; i < 25; i++) {
      const name = generatePlanetName()
      expect(name).toMatch(/^[A-Z][A-Za-z]*( [A-Z][A-Za-z]*){0,2}$/)
    }
  })
})
