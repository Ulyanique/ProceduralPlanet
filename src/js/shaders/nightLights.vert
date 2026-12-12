varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vLocalPosition;

void main() {
  vUv = uv;

  // Use local coordinates for the city pattern so it rotates with the planet.
  vLocalPosition = position;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);

  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
