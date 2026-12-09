import noise from 'glsl-noise/classic/3d'

varying vec2 vUv;

uniform int index;
uniform float resolution;
uniform float waterLevel;
uniform int planetType;
uniform float temperatureK;
uniform float seed;
uniform sampler2D biomeMap;
uniform sampler2D giantTexture;
uniform float giantLongitudeOffset;
uniform int useGiantTexture;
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
  vec3 oceanIce = vec3(0.58, 0.72, 0.8);
  vec3 landSnow = vec3(0.78, 0.84, 0.85);
  vec3 polarColor = mix(oceanIce, landSnow, land);
  color.rgb = mix(color.rgb, polarColor, polarCoverage * 0.9);

  // Approximate globally frozen/warm climates using the modeled mean surface
  // temperature. This is a visual climate proxy, not a local weather solution.
  float frozenClimate = 1.0 - smoothstep(225.0, 275.0, temperatureK);
  vec3 frozenColor = mix(vec3(0.44, 0.57, 0.68), vec3(0.72, 0.79, 0.82), land);
  color.rgb = mix(color.rgb, frozenColor, frozenClimate * 0.72);
  float hotClimate = smoothstep(320.0, 390.0, temperatureK);
  vec3 aridColor = mix(color.rgb, vec3(0.68, 0.43, 0.2), 0.55 * land);
  color.rgb = mix(color.rgb, aridColor, hotClimate);

  if (planetType == 3) {
    // Cold rocky worlds retain relief, but their ice-rich surface is brighter
    // and less saturated than a temperate terrestrial biome map.
    color.rgb = mix(color.rgb, vec3(0.62, 0.76, 0.84), 0.42);
  } else if (planetType == 4) {
    // Dark basaltic terrain with a restrained iron-rich red cast.
    color.rgb = mix(color.rgb, vec3(0.34, 0.12, 0.075), 0.58 * land);
  } else if (planetType == 5 || planetType == 6) {
    // Gas and ice giants have no solid surface: render zonal cloud bands
    // rather than interpreting the procedural height map as continents.
    vec3 seedOffset = vec3(seed * 0.013, seed * 0.021, seed * 0.009);
    float flow = noise(spherePoint * vec3(5.0, 2.0, 5.0) + seedOffset);
    float eddies = noise(spherePoint * vec3(19.0, 7.0, 19.0) - seedOffset * 2.0);
    float jetWarp = flow * 0.72 + eddies * 0.2
                  + sin(spherePoint.x * 13.0 + spherePoint.z * 7.0) * 0.24;
    float bandSignal = sin(spherePoint.y * 72.0 + jetWarp * 7.2
                          + sin(spherePoint.y * 19.0 + flow) * 1.1)
                     + eddies * 0.12;
    float band = smoothstep(-0.25, 0.25, bandSignal);

    if (planetType == 5) {
      // Jupiter-like gas giants have broad, turbulent jets—not dozens of
      // equally spaced stripes. Warp each band with several cloud scales.
      float gasFlow = noise(spherePoint * vec3(3.4, 5.0, 3.4) + seedOffset * 0.8);
      float gasEddies = noise(spherePoint * vec3(12.0, 7.0, 12.0) - seedOffset * 1.4);
      float jetPhase = spherePoint.y * 38.0
        + sin(spherePoint.y * 8.0 + gasFlow * 2.0) * 1.8
        + gasFlow * 4.2 + gasEddies * 2.4;
      float jetSignal = sin(jetPhase) + gasEddies * 0.24;

      vec3 darkBelt = vec3(0.28, 0.16, 0.095);
      vec3 warmZone = vec3(0.62, 0.43, 0.25);
      vec3 paleCloud = vec3(0.76, 0.62, 0.41);
      float belt = smoothstep(-0.72, 0.72, jetSignal);
      color.rgb = mix(darkBelt, warmZone, 0.22 + belt * 0.52);

      // Uneven convective cloud decks break up the bands and provide texture
      // at more than one scale, while keeping the palette atmospheric.
      vec3 gasCloudCoord = spherePoint * vec3(15.0, 6.0, 15.0) + seedOffset;
      float gasWarp = noise(gasCloudCoord + vec3(4.1, 2.3, 7.6));
      float gasClouds = noise(gasCloudCoord + vec3(gasWarp, -gasWarp * 0.5, gasWarp) * 1.7);
      float fineClouds = noise(spherePoint * vec3(58.0, 23.0, 58.0) - seedOffset * 2.0);
      float cloudDeck = gasClouds * 0.58 + fineClouds * 0.3 + jetSignal * 0.12;
      float brightClouds = smoothstep(0.02, 0.46, cloudDeck);
      float cloudShadow = 1.0 - smoothstep(-0.42, -0.04, cloudDeck);
      color.rgb = mix(color.rgb, paleCloud, brightClouds * 0.38);
      color.rgb *= 1.0 - cloudShadow * 0.09;

      // A seed-positioned oval vortex blends into surrounding clouds. Noise
      // distorts its outline and interior; no concentric graphic spiral is drawn.
      vec3 stormCenter = normalize(vec3(sin(seed * 0.11) * 0.48, 0.18, 0.92));
      vec2 stormOffset = spherePoint.xy - stormCenter.xy;
      float stormDistortion = gasEddies * 0.18 + fineClouds * 0.11;
      float stormRadius = length(vec2(stormOffset.x / 0.115, stormOffset.y / 0.062))
                        + stormDistortion;
      float stormInterior = 1.0 - smoothstep(0.42, 1.24, stormRadius);
      float stormCloudField = gasClouds * 0.5 + fineClouds * 0.3 + gasEddies * 0.2;
      float stormCloud = smoothstep(-0.52, 0.32, stormCloudField) * stormInterior;
      vec3 stormColor = mix(vec3(0.39, 0.20, 0.12), vec3(0.59, 0.34, 0.21), abs(gasEddies));
      color.rgb = mix(color.rgb, stormColor, stormCloud * 0.48);
      float stormCloudBank = smoothstep(0.72, 0.96, stormRadius)
        * (1.0 - smoothstep(1.04, 1.36, stormRadius));
      color.rgb = mix(color.rgb, paleCloud, stormCloudBank * 0.16);
    } else {
      // Ice giants such as Uranus and Neptune are not high-contrast striped
      // spheres. Keep zonal jets broad and subdued, then break them up with
      // multi-scale cloud structure and sparse, seed-positioned storm systems.
      float iceFlow = noise(spherePoint * vec3(3.2, 5.0, 3.2) + seedOffset * 0.9);
      float iceEddies = noise(spherePoint * vec3(9.0, 6.0, 9.0) - seedOffset * 1.1);
      float bandPhase = spherePoint.y * 20.0
        + sin(spherePoint.y * 6.0 + iceFlow * 2.4) * 1.6
        + iceFlow * 4.0 + iceEddies * 2.2;
      float jetBands = sin(bandPhase) + iceEddies * 0.28;

      vec3 deepBlue = vec3(0.018, 0.085, 0.30);
      vec3 cyanBlue = vec3(0.13, 0.46, 0.86);
      vec3 cloudTint = vec3(0.48, 0.78, 1.0);
      float bandTint = smoothstep(-0.46, 0.46, jetBands);
      color.rgb = mix(deepBlue, cyanBlue, 0.3 + bandTint * 0.36);

      // High-altitude methane clouds form broad, stretched wisps; keep the
      // detail low-frequency so it reads as weather, not a repeated texture.
      vec3 cloudCoord = spherePoint * vec3(10.0, 4.0, 10.0) + seedOffset * 1.2;
      float cloudWarpX = noise(cloudCoord + vec3(3.7, 1.3, 8.1));
      float cloudWarpY = noise(cloudCoord + vec3(9.2, 4.6, 2.8));
      vec3 warpedCloudCoord = cloudCoord + vec3(cloudWarpX, cloudWarpY, cloudWarpX) * 0.9;
      float cloudShape = noise(warpedCloudCoord);
      float cloudDetail = noise(spherePoint * vec3(24.0, 8.0, 24.0) - seedOffset * 1.7);
      float cloudField = cloudShape * 0.78 + cloudDetail * 0.12 + jetBands * 0.22;
      float methaneClouds = smoothstep(0.12, 0.58, cloudField);
      color.rgb = mix(color.rgb, cloudTint, methaneClouds * 0.34);

      // Polar haze softens the ends of the zonal jets.
      float polarHaze = smoothstep(0.72, 0.99, abs(spherePoint.y));
      color.rgb = mix(color.rgb, vec3(0.20, 0.43, 0.56), polarHaze * 0.22);

      // Weather cells emerge from the warped cloud field; avoid a fixed
      // bullseye storm stamp that would look identical across every planet.
    }

    // When a verified public planet map is available, use its actual cloud
    // morphology instead of the stylized procedural approximation above.
    if (useGiantTexture == 1) {
      vec2 photoUv = vec2(
        fract(atan(spherePoint.z, spherePoint.x) * 0.159154943
          + 0.5 + giantLongitudeOffset),
        asin(clamp(spherePoint.y, -1.0, 1.0)) * 0.318309886 + 0.5
      );
      vec3 photoColor = texture2D(giantTexture, photoUv).rgb;
      // The source maps are display-referred photographs. Compress their
      // highlights before the scene's strong key light to avoid clipping the
      // cloud detail to white on the lit hemisphere.
      color.rgb = pow(max(photoColor, vec3(0.0)), vec3(1.5)) * 0.72;
    }
  }

  gl_FragColor = color;
}
