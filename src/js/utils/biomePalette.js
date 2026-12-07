/**
 * Pure biome color lookup: height × moisture → color.
 *
 * textureMap.frag samples the biome canvas as `biomeMap[moisture, height]`,
 * so this module literally defines what every spot on the planet looks like:
 *   x-axis = moisture (dry → wet)
 *   y-axis = height   (sea floor → peak)
 *
 * Fully deterministic — the same inputs always produce the same color.
 * A small `grain` argument (see hashGrain) adds organic per-pixel variation
 * without consuming the shared seeded RNG.
 */

const BEACH_BAND = 0.03;

// Moisture stops: desert → savanna → grassland → forest → rainforest.
const MOISTURE_STOPS = [
  { m: 0.0, h: 0.10, s: 0.45, l: 0.62 },
  { m: 0.3, h: 0.13, s: 0.50, l: 0.55 },
  { m: 0.55, h: 0.26, s: 0.45, l: 0.44 },
  { m: 0.8, h: 0.33, s: 0.42, l: 0.33 },
  { m: 1.0, h: 0.36, s: 0.40, l: 0.27 }
];

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Convert HSL (h in [0,1), s/l in [0,1]) to 8-bit RGB integers.
 * Channels are clamped, so out-of-range input can never produce invalid bytes.
 */
export function hslToRgb(h, s, l) {
  const hue = ((h % 1) + 1) % 1;
  const sat = clamp(s, 0, 1);
  const lig = clamp(l, 0, 1);

  if (sat === 0) {
    const v = Math.round(lig * 255);
    return { r: v, g: v, b: v };
  }

  const hue2rgb = (p, q, t) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = lig < 0.5 ? lig * (1 + sat) : lig + sat - lig * sat;
  const p = 2 * lig - q;

  return {
    r: Math.round(hue2rgb(p, q, hue + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hue) * 255),
    b: Math.round(hue2rgb(p, q, hue - 1 / 3) * 255)
  };
}

/**
 * Interpolate the moisture palette stops for a given moisture value.
 */
function moistureColor(moisture) {
  const m = clamp(moisture, 0, 1);
  const stops = MOISTURE_STOPS;
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (m <= b.m) {
      const t = (m - a.m) / (b.m - a.m);
      return {
        h: lerp(a.h, b.h, t),
        s: lerp(a.s, b.s, t),
        l: lerp(a.l, b.l, t)
      };
    }
  }
  const last = stops[stops.length - 1];
  return { h: last.h, s: last.s, l: last.l };
}

/**
 * Map a (height, moisture) sample to an 8-bit RGB biome color.
 *
 * @param {number} height     0 (sea floor) … 1 (highest peak)
 * @param {number} moisture   0 (arid) … 1 (soaked)
 * @param {number} waterLevel height of the global ocean line (0…1)
 * @param {number} grain      deterministic jitter in [-1, 1], default 0
 * @returns {{r: number, g: number, b: number}}
 */
export function biomeBaseColor(height, moisture, waterLevel, grain = 0) {
  const h = clamp(height, 0, 1);
  const w = clamp(waterLevel, 0, 1);
  const m = clamp(moisture, 0, 1);

  // Ocean: deeper water is darker and stays blue.
  if (h < w) {
    const depth = w > 0 ? h / w : 1; // 0 = seafloor, 1 = surface
    return hslToRgb(
      0.58 + grain * 0.01,
      0.55,
      0.08 + 0.24 * depth + grain * 0.03
    );
  }

  // Beach: a narrow warm sand band right above the water line.
  if (h < w + BEACH_BAND) {
    return hslToRgb(
      0.11,
      0.30 + m * 0.12,
      0.66 + grain * 0.05
    );
  }

  // Land: moisture picks the biome, altitude adds rock and snow.
  const landT = clamp(
    (h - w - BEACH_BAND) / Math.max(1 - w - BEACH_BAND, 1e-6),
    0,
    1
  );
  const base = moistureColor(m);

  let hue = base.h;
  let sat = base.s;
  let light = base.l;

  const rock = smoothstep(0.6, 0.85, landT);
  hue = lerp(hue, 0.07, rock);
  sat = lerp(sat, 0.12, rock);
  light = lerp(light, 0.42, rock);

  const snow = smoothstep(0.82, 1.0, landT);
  hue = lerp(hue, 0.58, snow);
  sat = lerp(sat, 0.08, snow);
  light = lerp(light, 0.92, snow);

  light = clamp(light + grain * 0.06, 0, 1);
  hue = hue + grain * 0.01;

  return hslToRgb(hue, sat, light);
}

/**
 * Deterministic per-pixel jitter in [-1, 1] (classic GLSL-style hash).
 * Does not touch the shared seeded RNG, so terrain parameters stay stable.
 */
export function hashGrain(x, y) {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return (n - Math.floor(n)) * 2 - 1;
}
