import { normalScaleForResolution } from '../../src/js/utils/normalScale'

describe('normalScaleForResolution', () => {
  test('maps every supported resolution', () => {
    expect(normalScaleForResolution(256)).toBe(0.25)
    expect(normalScaleForResolution(512)).toBe(0.5)
    expect(normalScaleForResolution(1024)).toBe(1.0)
    expect(normalScaleForResolution(2048)).toBe(1.5)
    expect(normalScaleForResolution(4096)).toBe(3.0)
  })

  test('returns undefined for unsupported resolutions', () => {
    expect(normalScaleForResolution(333)).toBeUndefined()
    expect(normalScaleForResolution(8192)).toBeUndefined()
    expect(normalScaleForResolution(undefined)).toBeUndefined()
  })
})
