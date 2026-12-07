import { getParameterByName } from '../../src/js/utils/url'
import {
  DEFAULT_DOMAIN_WARP,
  MAX_DOMAIN_WARP,
  domainWarpFromParam,
  updatePlanetUrl
} from '../../src/js/utils/planetUrl'

describe('domainWarpFromParam', () => {
  test('uses the legacy-compatible default when the parameter is absent', () => {
    expect(domainWarpFromParam(null)).toBe(DEFAULT_DOMAIN_WARP)
    expect(domainWarpFromParam('')).toBe(DEFAULT_DOMAIN_WARP)
  })

  test('parses finite warp values', () => {
    expect(domainWarpFromParam('0.17')).toBe(0.17)
    expect(domainWarpFromParam(0)).toBe(0)
  })

  test('clamps values to the supported UI range', () => {
    expect(domainWarpFromParam('-1')).toBe(0)
    expect(domainWarpFromParam('4')).toBe(MAX_DOMAIN_WARP)
  })

  test('falls back safely for invalid values', () => {
    expect(domainWarpFromParam('not-a-number')).toBe(DEFAULT_DOMAIN_WARP)
    expect(domainWarpFromParam('Infinity')).toBe(DEFAULT_DOMAIN_WARP)
  })
})

describe('updatePlanetUrl', () => {
  test('adds the seed and warp while preserving other parameters and hashes', () => {
    const url = updatePlanetUrl('Blue World', 0.17, 'https://planet.test/?mode=show#surface')
    expect(getParameterByName('seed', url)).toBe('Blue World')
    expect(getParameterByName('warp', url)).toBe('0.17')
    expect(url).toContain('mode=show')
    expect(url.endsWith('#surface')).toBe(true)
  })

  test('replaces prior seed and warp values', () => {
    const url = updatePlanetUrl('New Seed', 0.1, 'https://planet.test/?seed=Old&warp=0.2')
    expect(getParameterByName('seed', url)).toBe('New Seed')
    expect(getParameterByName('warp', url)).toBe('0.10')
  })

  test('serializes warp to the slider precision', () => {
    expect(getParameterByName('warp', updatePlanetUrl('A', 0.126, 'https://planet.test/')))
      .toBe('0.13')
  })

  test('round-trips seeds containing reserved URL and HTML characters safely', () => {
    const seed = 'A & B <script>alert(1)</script> + #world'
    const url = updatePlanetUrl(seed, 0.1, 'https://planet.test/?mode=show')

    expect(getParameterByName('seed', url)).toBe(seed)
    expect(url).not.toContain('<script>')
    expect(url).toContain('mode=show')
  })
})
