/**
 * Pure URL query-string helpers.
 * Extracted from Planet.js so they can be unit tested without a DOM.
 */

function resolveUrl(url) {
  if (url) return url;
  if (typeof window !== 'undefined' && window.location) return window.location.href;
  return '';
}

/**
 * Read a query parameter from a URL.
 * Returns null when the parameter is absent, '' when it has no value.
 */
export function getParameterByName(name, url) {
  const target = resolveUrl(url);
  const escaped = name.replace(/[[\]]/g, '\\$&');
  const regex = new RegExp('[?&]' + escaped + '(=([^&#]*)|&|#|$)');
  const results = regex.exec(target);
  if (!results) return null;
  if (!results[2]) return '';
  return decodeURIComponent(results[2].replace(/\+/g, ' '));
}

/**
 * Add, replace or remove a query parameter while preserving hash.
 * Returns the updated URL string.
 */
export function updateQueryString(key, value, url) {
  let target = resolveUrl(url);
  const re = new RegExp('([?&])' + key + '=.*?(&|#|$)(.*)', 'gi');
  let hash;

  if (re.test(target)) {
    if (typeof value !== 'undefined' && value !== null) {
      return target.replace(re, '$1' + key + '=' + value + '$2$3');
    }
    hash = target.split('#');
    target = hash[0].replace(re, '$1$3').replace(/(&|\?)$/, '');
    if (typeof hash[1] !== 'undefined' && hash[1] !== null) {
      target += '#' + hash[1];
    }
    return target;
  }

  if (typeof value !== 'undefined' && value !== null) {
    const separator = target.indexOf('?') !== -1 ? '&' : '?';
    hash = target.split('#');
    target = hash[0] + separator + key + '=' + value;
    if (typeof hash[1] !== 'undefined' && hash[1] !== null) {
      target += '#' + hash[1];
    }
    return target;
  }

  return target;
}
