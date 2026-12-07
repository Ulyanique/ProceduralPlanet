/**
 * Seed-stable planetary archetypes and a deliberately simple climate estimate.
 *
 * This is a first-order educational model, not an ephemeris or a replacement
 * for a radiative-transfer solver. Mass follows radius and bulk density;
 * gravity follows Newtonian scaling; equilibrium temperature follows stellar
 * luminosity, orbital distance and Bond albedo. A gray-atmosphere optical
 * depth provides an approximate greenhouse correction.
 */
// The array index is passed to textureMap.frag as the render archetype code.
const ARCHETYPES = [
  { id: 'terrestrial', label: 'Terrestrial', weight: 0.25, radius: [0.65, 1.7], density: [0.75, 1.25], orbit: [0.55, 2.2], albedo: [0.12, 0.42], pressure: [0.2, 3.5], ocean: [0.1, 0.5], internalHeat: [2, 8], solid: true, atmosphere: [['N₂', 78], ['O₂', 20], ['Ar', 1], ['CO₂', 1]], color: 0x86caff },
  { id: 'ocean', label: 'Ocean world', weight: 0.15, radius: [0.8, 2.0], density: [0.65, 1.05], orbit: [0.45, 1.8], albedo: [0.2, 0.52], pressure: [0.3, 12], ocean: [0.48, 0.76], internalHeat: [3, 12], solid: true, atmosphere: [['N₂', 72], ['CO₂', 12], ['H₂O', 13], ['Ar', 3]], color: 0x55d5d2 },
  { id: 'desert', label: 'Desert world', weight: 0.14, radius: [0.5, 1.5], density: [0.8, 1.3], orbit: [0.45, 2.8], albedo: [0.12, 0.36], pressure: [0.05, 8], ocean: [0.03, 0.2], internalHeat: [2, 8], solid: true, atmosphere: [['CO₂', 84], ['N₂', 13], ['Ar', 3]], color: 0xffc078 },
  { id: 'ice', label: 'Ice world', weight: 0.14, radius: [0.3, 1.3], density: [0.35, 0.85], orbit: [1.2, 8], albedo: [0.45, 0.8], pressure: [0.01, 2.5], ocean: [0.12, 0.5], internalHeat: [1, 10], solid: true, atmosphere: [['N₂', 70], ['CO₂', 19], ['CH₄', 8], ['Ar', 3]], color: 0xbfe8ff },
  { id: 'volcanic', label: 'Volcanic world', weight: 0.1, radius: [0.6, 1.5], density: [0.9, 1.4], orbit: [0.25, 1.3], albedo: [0.05, 0.28], pressure: [0.3, 60], ocean: [0.02, 0.2], internalHeat: [12, 45], solid: true, atmosphere: [['CO₂', 70], ['SO₂', 18], ['N₂', 10], ['Other', 2]], color: 0xff7043 },
  { id: 'gas-giant', label: 'Gas giant', weight: 0.14, radius: [7, 14], density: [0.06, 0.22], orbit: [1.5, 8], albedo: [0.25, 0.62], pressure: [0.1, 10], ocean: [0, 0], internalHeat: [80, 220], solid: false, atmosphere: [['H₂', 86], ['He', 13], ['CH₄', 1]], color: 0xe6ae73 },
  { id: 'ice-giant', label: 'Ice giant', weight: 0.08, radius: [2.5, 5.5], density: [0.18, 0.45], orbit: [5, 30], albedo: [0.25, 0.62], pressure: [0.1, 10], ocean: [0, 0], internalHeat: [20, 80], solid: false, atmosphere: [['H₂', 79], ['He', 18], ['CH₄', 3]], color: 0x76bbff }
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

function chooseArchetype(seed) {
  const roll = hash01(`${seed}:archetype`);
  let cumulative = 0;
  for (let i = 0; i < ARCHETYPES.length; i++) {
    cumulative += ARCHETYPES[i].weight;
    if (roll < cumulative) return ARCHETYPES[i];
  }
  return ARCHETYPES[ARCHETYPES.length - 1];
}

function greenhouseOpticalDepth(atmosphere, pressureBar) {
  const absorption = atmosphere.reduce((sum, gas) => {
    const coefficients = { 'CO₂': 8, 'H₂O': 9, 'CH₄': 18, 'SO₂': 4 };
    return sum + (coefficients[gas[0]] || 0) * gas[1] / 100;
  }, 0);
  return Math.max(0, 2 * absorption * Math.log1p(pressureBar));
}

/** Return deterministic physical and climate estimates for a textual seed. */
export function createPlanetaryProfile(seedValue) {
  const seed = String(seedValue == null ? '' : seedValue);
  const archetype = chooseArchetype(seed);
  const radiusEarth = sample(seed, 'radius', archetype.radius);
  const bulkDensityEarth = sample(seed, 'density', archetype.density);
  const massEarth = bulkDensityEarth * radiusEarth * radiusEarth * radiusEarth;
  const gravityG = massEarth / (radiusEarth * radiusEarth);
  const orbitalDistanceAU = sample(seed, 'orbit', archetype.orbit);
  const stellarLuminositySolar = sample(seed, 'luminosity', [0.65, 1.35]);
  const bondAlbedo = sample(seed, 'albedo', archetype.albedo);
  const atmosphericPressureBar = sample(seed, 'pressure', archetype.pressure);
  const internalHeatK = sample(seed, 'internal-heat', archetype.internalHeat);
  const equilibriumTemperatureK = 278.5
    * Math.pow(stellarLuminositySolar, 0.25)
    / Math.sqrt(orbitalDistanceAU)
    * Math.pow(1 - bondAlbedo, 0.25);
  const greenhouseOpticalDepthValue = greenhouseOpticalDepth(archetype.atmosphere, atmosphericPressureBar);
  const greenhouseFactor = Math.pow(1 + 0.75 * greenhouseOpticalDepthValue, 0.25);
  const temperatureK = Math.pow(
    Math.pow(equilibriumTemperatureK * greenhouseFactor, 4) + Math.pow(internalHeatK, 4),
    0.25
  );
  const molarMassesGPerMol = {
    'N₂': 28.014, 'O₂': 31.998, 'Ar': 39.948, 'CO₂': 44.01,
    'H₂O': 18.015, 'CH₄': 16.043, 'SO₂': 64.066, 'H₂': 2.016,
    'He': 4.003, 'Other': 28.0
  };
  const meanMolarMassKgPerMol = archetype.atmosphere.reduce(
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
    radiusEarth,
    massEarth,
    gravityG,
    orbitalDistanceAU,
    stellarLuminositySolar,
    bondAlbedo,
    atmosphericPressureBar,
    atmosphereReference: archetype.solid ? 'surface' : 'cloud-top reference level',
    atmosphere: archetype.atmosphere.map(gas => ({name: gas[0], percent: gas[1]})),
    equilibriumTemperatureK,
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
