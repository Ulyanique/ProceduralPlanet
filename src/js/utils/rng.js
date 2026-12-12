import seedrandom from 'seedrandom'

/**
 * Create a deterministic PRNG from a string seed.
 * Same seed => same sequence, which is what makes a planet reproducible.
 */
export function createRng(seed) {
  return seedrandom(seed)
}

/**
 * Uniformly pick a number in [low, high) using the provided rng function.
 */
export function randInRange(rng, low, high) {
  return low + rng() * (high - low)
}
