import { getParameterByName, updateQueryString } from '../../src/js/utils/url'

describe('getParameterByName', () => {
  test('reads a parameter value', () => {
    expect(getParameterByName('seed', 'http://x.test/?seed=Alpha')).toBe('Alpha')
  })

  test('decodes URI components and plus signs', () => {
    expect(getParameterByName('seed', 'http://x.test/?seed=Big+Blue%20Planet')).toBe('Big Blue Planet')
  })

  test('returns null when the parameter is absent', () => {
    expect(getParameterByName('seed', 'http://x.test/?other=1')).toBeNull()
  })

  test('returns empty string when present without a value', () => {
    expect(getParameterByName('seed', 'http://x.test/?seed&x=1')).toBe('')
  })

  test('reads a value before the hash', () => {
    expect(getParameterByName('seed', 'http://x.test/?seed=Zed#frag')).toBe('Zed')
  })

  test('reads a value that is the last parameter', () => {
    expect(getParameterByName('seed', 'http://x.test/?foo=1&seed=Last')).toBe('Last')
  })
})

describe('updateQueryString', () => {
  test('adds a parameter to a url without a query', () => {
    expect(updateQueryString('seed', 'A', 'http://x.test/')).toBe('http://x.test/?seed=A')
  })

  test('appends with & when a query already exists', () => {
    expect(updateQueryString('seed', 'A', 'http://x.test/?foo=1')).toBe('http://x.test/?foo=1&seed=A')
  })

  test('replaces an existing parameter', () => {
    expect(updateQueryString('seed', 'B', 'http://x.test/?seed=A')).toBe('http://x.test/?seed=B')
  })

  test('preserves the hash', () => {
    expect(updateQueryString('seed', 'B', 'http://x.test/?seed=A#h')).toBe('http://x.test/?seed=B#h')
    expect(updateQueryString('seed', 'C', 'http://x.test/#h')).toBe('http://x.test/?seed=C#h')
  })

  test('removes a parameter when the value is null', () => {
    expect(updateQueryString('seed', null, 'http://x.test/?seed=A&foo=1')).toBe('http://x.test/?foo=1')
    expect(updateQueryString('seed', null, 'http://x.test/?foo=1&seed=A')).toBe('http://x.test/?foo=1')
    expect(updateQueryString('seed', null, 'http://x.test/?seed=A')).toBe('http://x.test/')
  })

  test('round-trips with getParameterByName', () => {
    const url = updateQueryString('seed', 'Hello World', 'http://x.test/')
    expect(getParameterByName('seed', url)).toBe('Hello World')
  })
})
