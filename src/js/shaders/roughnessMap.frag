varying vec2 vUv;
uniform sampler2D heightMap;
uniform float waterLevel;

void main() {
  float height = texture2D(heightMap, vUv).r;
  float land = smoothstep(waterLevel - 0.005, waterLevel + 0.02, height);

  // Water is smoother than terrain, with a soft transition at shorelines.
  float roughness = mix(0.22, 0.92, land);
  gl_FragColor = vec4(vec3(roughness), 1.0);
}
