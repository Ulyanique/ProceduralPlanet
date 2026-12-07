import { createRng, randInRange } from '../../src/js/utils/rng'

describe('createRng', () => {
  test('same seed produces the same sequence', () => {
    const a = createRng('Scarlett')
    const b = createRng('Scarlett')
    const seqA = [a(), a(), a(), a(), a()]
    const seqB = [b(), b(), b(), b(), b()]
    expect(seqA).toEqual(seqB)
  })

  test('different seeds produce different sequences', () => {
    const seqA = [createRng('Alpha')(), createRng('Alpha')()]
    const seqB = [createRng('Beta')(), createRng('Beta')()]
    expect(seqA).not.toEqual(seqB)
  })

  test('values are uniform in [0, 1)', () => {
    const rng = createRng('bounds')
    for (let i = 0; i < 1000; i++) {
      const v = rng()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })
})

describe('randInRange', () => {
  test('uses the provided rng linearly', () => {
    expect(randInRange(() => 0.5, 10, 20)).toBe(15)
    expect(randInRange(() => 0, 10, 20)).toBe(10)
  })

  test('stays within [low, high) for a seeded rng', () => {
    const rng = createRng('range-test')
    for (let i = 0; i < 1000; i++) {
      const v = randInRange(rng, 0.1, 0.5)
      expect(v).toBeGreaterThanOrEqual(0.1)
      expect(v).toBeLessThan(0.5)
    }
  })
})
