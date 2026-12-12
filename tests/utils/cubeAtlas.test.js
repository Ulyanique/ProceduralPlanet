import { createCubeAtlas, CUBE_ATLAS_FACE_LAYOUT } from '../../src/js/utils/cubeAtlas'

function pixelAt(atlas, x, y) {
  const offset = (y * atlas.width + x) * 4
  return Array.from(atlas.data.slice(offset, offset + 4))
}

describe('createCubeAtlas', () => {
  test('places the six faces in a standard 4x3 cross', () => {
    const faces = Array.from({ length: 6 }, (_, face) =>
      new Uint8Array([face + 1, 20, 30, 255])
    )
    const atlas = createCubeAtlas(faces, 1)

    expect(atlas.width).toBe(4)
    expect(atlas.height).toBe(3)
    for (const { face, column, row } of CUBE_ATLAS_FACE_LAYOUT) {
      expect(pixelAt(atlas, column, row)).toEqual([face + 1, 20, 30, 255])
    }
  })

  test('vertically flips each bottom-up WebGL face for canvas output', () => {
    const faces = Array.from({ length: 6 }, (_, face) => {
      const pixels = new Uint8Array(2 * 2 * 4)
      for (let y = 0; y < 2; y++) {
        for (let x = 0; x < 2; x++) {
          const offset = (y * 2 + x) * 4
          pixels[offset] = face + 1
          pixels[offset + 1] = (y + 1) * 40
          pixels[offset + 2] = x * 40
          pixels[offset + 3] = 255
        }
      }
      return pixels
    })
    const atlas = createCubeAtlas(faces, 2)
    const positiveX = CUBE_ATLAS_FACE_LAYOUT[0]

    expect(pixelAt(atlas, positiveX.column * 2, positiveX.row * 2)).toEqual([1, 80, 0, 255])
    expect(pixelAt(atlas, positiveX.column * 2, positiveX.row * 2 + 1)).toEqual([1, 40, 0, 255])
  })

  test('leaves unused cross cells transparent', () => {
    const faces = Array.from({ length: 6 }, () => new Uint8Array([1, 2, 3, 255]))
    const atlas = createCubeAtlas(faces, 1)

    expect(pixelAt(atlas, 0, 0)).toEqual([0, 0, 0, 0])
    expect(pixelAt(atlas, 3, 0)).toEqual([0, 0, 0, 0])
    expect(pixelAt(atlas, 0, 2)).toEqual([0, 0, 0, 0])
    expect(pixelAt(atlas, 3, 2)).toEqual([0, 0, 0, 0])
  })

  test('rejects invalid face size and face buffers', () => {
    expect(() => createCubeAtlas([], 0)).toThrow(RangeError)
    expect(() => createCubeAtlas([], 1)).toThrow(RangeError)
    expect(() => createCubeAtlas(Array(6).fill([0, 0, 0, 255]), 1)).toThrow(RangeError)
    expect(() => createCubeAtlas(Array(6).fill(new Uint8Array(3)), 1)).toThrow(RangeError)
  })
})
