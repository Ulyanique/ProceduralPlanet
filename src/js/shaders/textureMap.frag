varying vec2 vUv;

uniform int index;
uniform float resolution;
uniform float waterLevel;
uniform sampler2D biomeMap;
uniform sampler2D heightMap;
uniform sampler2D moistureMap;

vec3 getSphericalCoord(int face, float x, float y, float width) {
  width *= 0.5;
  x -= width;
  y -= width;

  vec3 coord = vec3(0.0);
  if (face == 0) { coord = vec3(width, -y, -x); }
  else if (face == 1) { coord = vec3(-width, -y, x); }
  else if (face == 2) { coord = vec3(x, width, y); }
  else if (face == 3) { coord = vec3(x, -width, -y); }
  else if (face == 4) { coord = vec3(x, -y, width); }
  else if (face == 5) { coord = vec3(-x, -y, -width); }

  return normalize(coord);
}

void main() {
  float x = vUv.x;
  float y = vUv.y;

  float height = texture2D(heightMap, vec2(x, y)).r;
  float moisture = texture2D(moistureMap, vec2(x, y)).r;

  vec3 spherePoint = getSphericalCoord(index, x * resolution, (1.0 - y) * resolution, resolution);
  float latitude = abs(spherePoint.y);

  // Approximate dry subtropical belts: global circulation lowers rainfall
  // around 25-40 degrees latitude, while temperate and equatorial regions
  // retain the moisture from the seeded moisture map.
  float subtropicalDryness = smoothstep(0.24, 0.42, latitude)
    * (1.0 - smoothstep(0.52, 0.72, latitude));
  float climateMoisture = mix(moisture, moisture * 0.48, subtropicalDryness);
  vec4 color = texture2D(biomeMap, vec2(climateMoisture, height));

  // Add broad, climate-like polar ice without changing the seed's terrain.
  float polarCoverage = smoothstep(0.76, 0.96, latitude);
  float land = smoothstep(waterLevel - 0.01, waterLevel + 0.03, height);
  vec3 oceanIce = vec3(0.72, 0.84, 0.88);
  vec3 landSnow = vec3(0.91, 0.94, 0.91);
  vec3 polarColor = mix(oceanIce, landSnow, land);
  color.rgb = mix(color.rgb, polarColor, polarCoverage * 0.9);

  gl_FragColor = color;
}
