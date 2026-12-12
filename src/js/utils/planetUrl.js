import { updateQueryString } from 'js/utils/url'

export const DEFAULT_DOMAIN_WARP = 0.1
export const MAX_DOMAIN_WARP = 0.25

/** Parse and clamp the optional `warp` URL parameter. */
export function domainWarpFromParam(value) {
  if (value === null || value === undefined || String(value).trim() === '') {
    return DEFAULT_DOMAIN_WARP
  }

  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return DEFAULT_DOMAIN_WARP
  return Math.max(0, Math.min(MAX_DOMAIN_WARP, parsed))
}

/** Preserve the seed and terrain-warp setting in a shareable planet URL. */
export function updatePlanetUrl(seed, domainWarp, url) {
  // Query values must be encoded before composing the URL. Apart from preserving
  // seeds containing reserved characters, this prevents markup from being
  // interpreted when the seed is later rendered in the UI.
  const encodedSeed = seed === null || seed === undefined
    ? seed
    : encodeURIComponent(String(seed))
  const seedUrl = updateQueryString('seed', encodedSeed, url)
  const warp = domainWarpFromParam(domainWarp).toFixed(2)
  return updateQueryString('warp', warp, seedUrl)
}
