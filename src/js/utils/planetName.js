import randomLorem from 'random-lorem'
import { capitalizeFirstLetter } from './string'

export { capitalizeFirstLetter }

/**
 * Build a random planet name (which doubles as the world seed).
 *
 * @param {function} rng random source in [0, 1); defaults to Math.random
 *                       (name generation itself is intentionally not part
 *                       of the seeded terrain sequence)
 * @param {function} wordGenerator receives {min, max} and returns one word
 * @returns {string} 1-3 capitalized words separated by spaces
 */
export function generatePlanetName(rng = Math.random, wordGenerator = randomLorem) {
  const n = rng()
  let wordCount
  if (n > 0.8) wordCount = 1
  else if (n > 0.4) wordCount = 2
  else wordCount = 3

  let name = ''
  for (let i = 0; i < wordCount; i++) {
    name += capitalizeFirstLetter(wordGenerator({ min: 2, max: 8 }))
    if (i < wordCount - 1) name += ' '
  }
  return name
}
