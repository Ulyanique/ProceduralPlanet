/**
 * Seed-stable planetary archetypes and a deliberately simple climate estimate.
 *
 * This is a first-order educational model, not an ephemeris or a replacement
 * for a radiative-transfer solver. Mass follows radius and bulk density;
 * gravity follows Newtonian scaling; equilibrium temperature follows stellar
 * luminosity, orbital distance and Bond albedo. A gray-atmosphere optical
 * depth provides an approximate greenhouse correction.
 */
// Main-sequence star classes are weighted by approximate occurrence.
const STAR_CLASSES = [
  { type: 'M', weight: 0.68, mass: [0.12, 0.43], color: 0xff8a5b },
  { type: 'K', weight: 0.2, mass: [0.43, 0.82], color: 0xffc18b },
  { type: 'G', weight: 0.09, mass: [0.82, 1.08], color: 0xfff2df },
  { type: 'F', weight: 0.025, mass: [1.08, 1.5], color: 0xf1f4ff },
  { type: 'A', weight: 0.005, mass: [1.5, 2.2], color: 0xdbe8ff }
];

// The array index is passed to textureMap.frag as the render archetype code.
const ARCHETYPES = [
  { id: 'terrestrial', label: 'Terrestrial', weight: 0.25, radius: [0.65, 1.7], density: [0.75, 1.25], orbitRatio: [0.55, 2.2], albedo: [0.12, 0.42], pressure: [0.2, 3.5], ocean: [0.1, 0.5], internalHeat: [2, 8], solid: true, atmosphereRanges: [['N₂', 65, 85], ['O₂', 0, 21], ['Ar', 0.1, 3], ['CO₂', 0.03, 5], ['H₂O', 0.01, 5], ['CH₄', 0.0001, 0.1], ['O₃', 0.000001, 0.01], ['N₂O', 0.00001, 0.001], ['CO', 0.001, 0.1]], color: 0x86caff },
  { id: 'ocean', label: 'Ocean world', weight: 0.15, radius: [0.8, 2.0], density: [0.65, 1.05], orbitRatio: [0.45, 1.8], albedo: [0.2, 0.52], pressure: [0.3, 12], ocean: [0.48, 0.76], internalHeat: [3, 12], solid: true, atmosphereRanges: [['N₂', 50, 80], ['O₂', 0, 15], ['CO₂', 0.1, 20], ['H₂O', 3, 35], ['Ar', 0.1, 4], ['CH₄', 0.001, 2], ['O₃', 0.000001, 0.01], ['N₂O', 0.00001, 0.001]], color: 0x55d5d2 },
  { id: 'desert', label: 'Desert world', weight: 0.14, radius: [0.5, 1.5], density: [0.8, 1.3], orbitRatio: [0.45, 2.8], albedo: [0.12, 0.36], pressure: [0.05, 8], ocean: [0.03, 0.2], internalHeat: [2, 8], solid: true, atmosphereRanges: [['CO₂', 50, 95], ['N₂', 2, 45], ['Ar', 0.1, 5], ['H₂O', 0.001, 5], ['SO₂', 0.001, 1], ['CH₄', 0.0001, 0.2]], color: 0xffc078 },
  { id: 'ice', label: 'Ice world', weight: 0.14, radius: [0.3, 1.3], density: [0.35, 0.85], orbitRatio: [1.2, 8], albedo: [0.45, 0.8], pressure: [0.01, 2.5], ocean: [0.12, 0.5], internalHeat: [1, 10], solid: true, atmosphereRanges: [['N₂', 20, 80], ['CO₂', 1, 35], ['CH₄', 0.01, 15], ['H₂O', 1, 30], ['NH₃', 0.01, 5], ['Ar', 0.1, 5]], color: 0xbfe8ff },
  { id: 'volcanic', label: 'Volcanic world', weight: 0.1, radius: [0.6, 1.5], density: [0.9, 1.4], orbitRatio: [0.25, 1.3], albedo: [0.05, 0.28], pressure: [0.3, 60], ocean: [0.02, 0.2], internalHeat: [12, 45], solid: true, atmosphereRanges: [['CO₂', 30, 90], ['N₂', 1, 25], ['SO₂', 1, 35], ['H₂O', 0.1, 25], ['CO', 0.1, 10], ['H₂S', 0.01, 5], ['Ar', 0.1, 5]], color: 0xff7043 },
  { id: 'gas-giant', label: 'Gas giant', weight: 0.14, radius: [7, 14], density: [0.06, 0.22], orbitRatio: [1.5, 8], albedo: [0.25, 0.62], pressure: [0.1, 10], ocean: [0, 0], internalHeat: [80, 220], solid: false, atmosphereRanges: [['H₂', 65, 90], ['He', 8, 30], ['CH₄', 0.01, 3], ['NH₃', 0.001, 1], ['H₂O', 0.001, 1], ['N₂', 0.001, 0.5], ['H₂S', 0.001, 0.1], ['PH₃', 0.001, 0.1]], color: 0xe6ae73 },
  { id: 'ice-giant', label: 'Ice giant', weight: 0.08, radius: [2.5, 5.5], density: [0.18, 0.45], orbitRatio: [5, 30], albedo: [0.25, 0.62], pressure: [0.1, 10], ocean: [0, 0], internalHeat: [20, 80], solid: false, atmosphereRanges: [['H₂', 55, 80], ['He', 10, 35], ['CH₄', 1, 12], ['NH₃', 0.001, 2], ['H₂O', 0.001, 3], ['N₂', 0.001, 1], ['H₂S', 0.001, 0.1], ['PH₃', 0.001, 0.1]], color: 0x76bbff }
];

function hash01(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x7feb352d);
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 0x846ca68b);
  hash ^= hash >>> 16;
  return (hash >>> 0) / 4294967296;
}

function sample(seed, key, range) {
  return range[0] + hash01(`${seed}:${key}`) * (range[1] - range[0]);
}

const WATER_TRIPLE_POINT_K = 273.16;
const WATER_CRITICAL_POINT_K = 647.096;
const WATER_TRIPLE_POINT_PRESSURE_BAR = 0.00611657;
const MMHG_PER_BAR = 750.061683;

/** Approximate pure-water saturation pressure from the Antoine equation. */
export function saturationVaporPressureBar(temperatureK) {
  if (!Number.isFinite(temperatureK) || temperatureK < WATER_TRIPLE_POINT_K) return 0;
  if (temperatureK >= WATER_CRITICAL_POINT_K) return Infinity;

  const temperatureC = temperatureK - 273.15;
  // Antoine coefficients for water in mmHg, switched near 99 C; the upper
  // coefficient set is an approximate extension up to the critical point.
  const [a, b, c] = temperatureC < 99
    ? [8.07131, 1730.63, 233.426]
    : [8.14019, 1810.94, 244.485];
  const pressureMmHg = Math.pow(10, a - b / (c + temperatureC));
  return pressureMmHg / MMHG_PER_BAR;
}

export function canSupportSurfaceLiquidWater(temperatureK, pressureBar) {
  if (!Number.isFinite(temperatureK) || !Number.isFinite(pressureBar)
    || temperatureK < WATER_TRIPLE_POINT_K || temperatureK >= WATER_CRITICAL_POINT_K
    || pressureBar < WATER_TRIPLE_POINT_PRESSURE_BAR) return false;
  return pressureBar >= Math.max(
    WATER_TRIPLE_POINT_PRESSURE_BAR,
    saturationVaporPressureBar(temperatureK)
  );
}

function createAtmosphereMix(seed, ranges) {
  const rawMix = ranges.map(([gas, low, high]) => [gas, sample(seed, `gas:${gas}`, [low, high])]);
  const total = rawMix.reduce((sum, gas) => sum + gas[1], 0);
  return rawMix.map(([gas, abundance]) => [gas, 100 * abundance / total]);
}

function chooseArchetype(seed) {
  const roll = hash01(`${seed}:archetype`);
  let cumulative = 0;
  for (let i = 0; i < ARCHETYPES.length; i++) {
    cumulative += ARCHETYPES[i].weight;
    if (roll < cumulative) return ARCHETYPES[i];
  }
  return ARCHETYPES[ARCHETYPES.length - 1];
}

function chooseStar(seed) {
  const roll = hash01(`${seed}:star-class`);
  let cumulative = 0;
  let selected = STAR_CLASSES[STAR_CLASSES.length - 1];
  for (let i = 0; i < STAR_CLASSES.length; i++) {
    cumulative += STAR_CLASSES[i].weight;
    if (roll < cumulative) {
      selected = STAR_CLASSES[i];
      break;
    }
  }

  const massSolar = sample(seed, 'star-mass', selected.mass);
  const luminositySolar = massSolar < 0.43
    ? 0.23 * Math.pow(massSolar, 2.3)
    : Math.pow(massSolar, massSolar <= 1 ? 4.0 : 3.5);
  const radiusSolar = Math.pow(massSolar, massSolar <= 1 ? 0.8 : 0.57);
  const effectiveTemperatureK = 5772 * Math.pow(
    luminositySolar / (radiusSolar * radiusSolar),
    0.25
  );
  const mainSequenceLifetimeGyr = 10 * massSolar / luminositySolar;
  const ageGyr = Math.min(
    sample(seed, 'star-age', [0.3, 13.8]),
    mainSequenceLifetimeGyr * 0.9
  );

  return {
    spectralType: selected.type,
    massSolar,
    radiusSolar,
    luminositySolar,
    effectiveTemperatureK,
    ageGyr,
    mainSequenceLifetimeGyr,
    color: selected.color,
    color: selected.color
  };
}

function greenhouseOpticalDepth(atmosphere, pressureBar) {
  // Relative broadband absorption weights for a gray, well-mixed atmosphere.
  // They are intentionally simple coefficients, not wavelength-resolved line data.
  const coefficients = {
    'CO₂': 8, 'H₂O': 9, 'CH₄': 18, 'SO₂': 4, 'NH₃': 6,
    'H₂S': 5, 'PH₃': 8, 'N₂O': 20, 'O₃': 8, 'CO': 0.05
  };
  let absorption = 0;
  let collisionInducedFraction = 0;
  for (let i = 0; i < atmosphere.length; i++) {
    const gas = atmosphere[i];
    const fraction = gas[1] / 100;
    absorption += (coefficients[gas[0]] || 0) * fraction;
    if (['N₂', 'H₂', 'He'].includes(gas[0])) collisionInducedFraction += fraction;
  }

  const pressureColumn = Math.log1p(pressureBar);
  const collisionInducedAbsorption = 0.025 * collisionInducedFraction
    * Math.pow(pressureBar, 0.8);
  return Math.max(0, 2 * absorption * pressureColumn + collisionInducedAbsorption);
}

/** Return deterministic physical and climate estimates for a textual seed. */
export function createPlanetaryProfile(seedValue) {
  const seed = String(seedValue == null ? '' : seedValue);
  const archetype = chooseArchetype(seed);
  const radiusEarth = sample(seed, 'radius', archetype.radius);
  const bulkDensityEarth = sample(seed, 'density', archetype.density);
  const massEarth = bulkDensityEarth * radiusEarth * radiusEarth * radiusEarth;
  const gravityG = massEarth / (radiusEarth * radiusEarth);
  const star = chooseStar(seed);
  const orbitScaleFromHabitableZone = sample(seed, 'orbit-scale', archetype.orbitRatio);
  const referenceHabitableDistanceAU = Math.sqrt(star.luminositySolar);
  const stellarRadiusAU = star.radiusSolar * 0.00465047;
  const orbitalEccentricity = 0.65 * Math.pow(hash01(`${seed}:eccentricity`), 2);
  const orbitalDistanceAU = Math.max(
    orbitScaleFromHabitableZone * referenceHabitableDistanceAU,
    stellarRadiusAU * 2.5 / (1 - orbitalEccentricity)
  );
  const axialTiltDeg = 60 * Math.pow(hash01(`${seed}:axial-tilt`), 2);
  const orbitalPeriodYears = Math.sqrt(
    Math.pow(orbitalDistanceAU, 3) / star.massSolar
  );
  const orbitalPeriodHours = orbitalPeriodYears * 365.25 * 24;
  const tidallyLocked = orbitScaleFromHabitableZone < 0.3;
  const rotationPeriodHours = tidallyLocked
    ? orbitalPeriodHours
    : sample(seed, 'rotation-period', [8, 72]);
  const bondAlbedo = sample(seed, 'albedo', archetype.albedo);
  const atmosphericPressureBar = sample(seed, 'pressure', archetype.pressure);
  const atmosphere = createAtmosphereMix(seed, archetype.atmosphereRanges);
  const internalHeatK = sample(seed, 'internal-heat', archetype.internalHeat);
  const eccentricityFluxCorrection = Math.pow(1 - orbitalEccentricity * orbitalEccentricity, -0.125);
  const equilibriumTemperatureK = 278.5
    * Math.pow(star.luminositySolar, 0.25)
    / Math.sqrt(orbitalDistanceAU)
    * eccentricityFluxCorrection
    * Math.pow(1 - bondAlbedo, 0.25);
  const greenhouseOpticalDepthValue = greenhouseOpticalDepth(atmosphere, atmosphericPressureBar);
  const greenhouseFactor = Math.pow(1 + 0.75 * greenhouseOpticalDepthValue, 0.25);
  const temperatureK = Math.pow(
    Math.pow(equilibriumTemperatureK * greenhouseFactor, 4) + Math.pow(internalHeatK, 4),
    0.25
  );
  const surfaceLiquidWaterPossible = archetype.solid
    && canSupportSurfaceLiquidWater(temperatureK, atmosphericPressureBar);
  const temperatureAtDistance = distanceAU => {
    const equilibrium = 278.5 * Math.pow(star.luminositySolar, 0.25)
      / Math.sqrt(distanceAU) * Math.pow(1 - bondAlbedo, 0.25);
    return Math.pow(Math.pow(equilibrium * greenhouseFactor, 4) + Math.pow(internalHeatK, 4), 0.25);
  };
  const temperatureAtPeriapsisK = temperatureAtDistance(orbitalDistanceAU * (1 - orbitalEccentricity));
  const temperatureAtApoapsisK = temperatureAtDistance(orbitalDistanceAU * (1 + orbitalEccentricity));
  const tiltSeasonalAmplitudeK = 0.12 * temperatureK * Math.sin(axialTiltDeg * Math.PI / 180);
  const oceanCoverage = (archetype.ocean[0] + archetype.ocean[1]) * 0.5;
  const dayNightAmplitudeK = Math.min(150, Math.max(
    2,
    55 * Math.sqrt(rotationPeriodHours / 24)
      / (1 + 2 * Math.log1p(atmosphericPressureBar) + 3 * oceanCoverage)
  ));
  const seasonalTemperatureMinK = Math.max(
    2,
    temperatureAtApoapsisK - tiltSeasonalAmplitudeK - dayNightAmplitudeK * 0.5
  );
  const seasonalTemperatureMaxK = temperatureAtPeriapsisK
    + tiltSeasonalAmplitudeK + dayNightAmplitudeK * 0.5;
  const molarMassesGPerMol = {
    'N₂': 28.014, 'O₂': 31.998, 'Ar': 39.948, 'CO₂': 44.01,
    'H₂O': 18.015, 'CH₄': 16.043, 'SO₂': 64.066, 'H₂': 2.016,
    'He': 4.003, 'NH₃': 17.031, 'H₂S': 34.081, 'N₂O': 44.013,
    'O₃': 47.998, 'CO': 28.01, 'PH₃': 33.998, 'Ne': 20.18, 'Other': 28.0
  };
  const meanMolarMassKgPerMol = atmosphere.reduce(
    (sum, gas) => sum + molarMassesGPerMol[gas[0]] * gas[1] / 100 / 1000,
    0
  );
  const surfaceGravityMetersPerSecondSquared = gravityG * 9.80665;
  const scaleHeightKm = 8.314462618 * temperatureK
    / (meanMolarMassKgPerMol * surfaceGravityMetersPerSecondSquared) / 1000;

  return {
    id: archetype.id,
    renderType: ARCHETYPES.indexOf(archetype),
    label: archetype.label,
    solidSurface: archetype.solid,
    surfaceLiquidWaterPossible,
    surfaceState: !archetype.solid
      ? 'cloud-top regime'
      : temperatureK >= WATER_CRITICAL_POINT_K
        ? 'above water critical temperature'
        : temperatureK < WATER_TRIPLE_POINT_K
          ? 'globally frozen surface'
          : surfaceLiquidWaterPossible
            ? 'liquid-water pressure-temperature range'
            : 'surface pressure too low for liquid water',
    radiusEarth,
    massEarth,
    gravityG,
    star: {
      spectralType: star.spectralType,
      massSolar: star.massSolar,
      radiusSolar: star.radiusSolar,
      luminositySolar: star.luminositySolar,
      effectiveTemperatureK: star.effectiveTemperatureK,
      color: star.color,
      ageGyr: star.ageGyr,
      mainSequenceLifetimeGyr: star.mainSequenceLifetimeGyr
    },
    orbitalDistanceAU,
    orbitScaleFromHabitableZone,
    orbitalEccentricity,
    orbitalPeriodYears,
    orbitalPeriodHours,
    rotationPeriodHours,
    tidallyLocked,
    axialTiltDeg,
    stellarLuminositySolar: star.luminositySolar,
    bondAlbedo,
    atmosphericPressureBar,
    atmosphereReference: archetype.solid ? 'surface' : 'cloud-top reference level',
    atmosphere: atmosphere.map(gas => ({name: gas[0], percent: gas[1]})),
    equilibriumTemperatureK,
    temperatureAtPeriapsisK,
    temperatureAtApoapsisK,
    seasonalTemperatureMinK,
    seasonalTemperatureMaxK,
    dayNightAmplitudeK,
    temperatureK,
    temperatureLocation: archetype.solid ? 'estimated surface' : 'estimated cloud tops',
    meanMolarMassKgPerMol,
    surfaceGravityMetersPerSecondSquared,
    scaleHeightKm,
    greenhouseOpticalDepth: greenhouseOpticalDepthValue,
    internalHeatK,
    oceanCoverageRange: archetype.ocean,
    atmosphereColor: archetype.color
  };
}
