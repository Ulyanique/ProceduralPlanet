// Standard 4x3 cubemap cross layout, using the shader's face order:
// +X, -X, +Y, -Y, +Z, -Z.
export const CUBE_ATLAS_FACE_LAYOUT = [
  { face: 0, column: 2, row: 1 },
  { face: 1, column: 0, row: 1 },
  { face: 2, column: 1, row: 0 },
  { face: 3, column: 1, row: 2 },
  { face: 4, column: 1, row: 1 },
  { face: 5, column: 3, row: 1 }
]

/**
 * Pack six bottom-up RGBA face buffers into a top-down, transparent 4x3 PNG
 * atlas. Each face is vertically flipped while copying to match canvas pixels.
 */
export function createCubeAtlas(faces, faceSize) {
  if (!Number.isInteger(faceSize) || faceSize <= 0) {
    throw new RangeError('faceSize must be a positive integer')
  }
  if (!Array.isArray(faces) || faces.length !== 6) {
    throw new RangeError('exactly six cube faces are required')
  }

  const expectedLength = faceSize * faceSize * 4
  if (faces.some(face => !face || typeof face.subarray !== 'function' || face.length !== expectedLength)) {
    throw new RangeError('each cube face must be an RGBA buffer of faceSize square')
  }

  const width = faceSize * 4
  const height = faceSize * 3
  const data = new Uint8ClampedArray(width * height * 4)

  for (const { face, column, row } of CUBE_ATLAS_FACE_LAYOUT) {
    const source = faces[face]
    for (let y = 0; y < faceSize; y++) {
      const sourceRow = faceSize - 1 - y
      const sourceOffset = sourceRow * faceSize * 4
      const targetOffset = ((row * faceSize + y) * width + column * faceSize) * 4
      data.set(source.subarray(sourceOffset, sourceOffset + faceSize * 4), targetOffset)
    }
  }

  return { width, height, data }
}
