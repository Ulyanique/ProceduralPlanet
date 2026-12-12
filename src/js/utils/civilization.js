/**
 * Deterministic city-light level for a world seed.
 * Kept separate from the terrain RNG so adding this visual trait never shifts
 * the planet's existing terrain, biome, or atmosphere generation sequence.
 *
 * Most worlds have no detectable settlements; a smaller share get sparse,
 * moderate, or bright night-side city networks.
 */
export function civilizationLevel(seed, profile = null) {
  if (profile) {
    const potentiallyHabitableClass = ['terrestrial', 'ocean', 'desert'].includes(profile.id);
    const temperate = profile.temperatureK >= 240 && profile.temperatureK <= 340;
    const pressureSupportsSurfaceWater = profile.atmosphericPressureBar >= 0.1
      && profile.atmosphericPressureBar <= 10;
    const liquidWaterPossible = profile.surfaceLiquidWaterPossible === true;
    const oxygen = profile.atmosphere && profile.atmosphere.find(gas => gas.name === 'O₂');
    const breathableOxygen = oxygen && oxygen.percent >= 5;
    if (!profile.solidSurface || !potentiallyHabitableClass || !temperate
      || !pressureSupportsSurfaceWater || !liquidWaterPossible || !breathableOxygen) {
      return 0;
    }
  }

  const text = String(seed == null ? '' : seed);
  let hash = 2166136261;

  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  // Avalanche the FNV-1a result so nearby names do not yield related levels.
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x7feb352d);
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 0x846ca68b);
  hash ^= hash >>> 16;

  const roll = (hash >>> 0) / 4294967296;
  if (roll < 0.65) return 0;
  if (roll < 0.82) return 0.22;
  if (roll < 0.95) return 0.5;
  return 0.85;
}
