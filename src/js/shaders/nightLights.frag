import noise from 'glsl-noise/classic/3d'

varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vLocalPosition;

uniform sampler2D heightMap;
uniform float waterLevel;
uniform float seed;
uniform float civilization;
uniform vec3 sunDirection;

void main() {
  float height = texture2D(heightMap, vUv).r;
  float land = smoothstep(waterLevel + 0.015, waterLevel + 0.06, height);

  vec3 surfacePoint = vLocalPosition * 0.01;
  float cityClusters = noise(surfacePoint + vec3(seed * 0.017));
  float cityDetail = noise(surfacePoint * 5.0 + vec3(seed * 0.031 + 19.7));
  float settlements = smoothstep(0.05, 0.38, cityClusters)
                    * smoothstep(0.08, 0.48, cityDetail);

  float daylight = smoothstep(-0.12, 0.08, dot(normalize(vWorldNormal), normalize(sunDirection)));
  float night = 1.0 - daylight;
  // Civilizations are a seed-derived planetary trait, not a universal layer.
  float brightness = land * settlements * night * civilization;

  if (brightness < 0.025) discard;

  vec3 warmLight = vec3(1.0, 0.52, 0.18);
  gl_FragColor = vec4(warmLight * brightness, brightness * 0.9);
}
