// The colour of the day (PRD §3.3): warm dawn, clear noon, orange dusk, blue night, and a darker
// sky in the rain. The tint is laid over the finished picture, blending between palette colours.
import { col } from '../../art/palette';
import type { ColorName } from '../../shared/ids';

export interface Daylight {
  /** 0xRRGGBB. */
  tint: number;
  /** Tint strength, 0 (none) to 1 (opaque). */
  alpha: number;
  /** 0 = lamps off, 1 = lamps and windows fully lit. */
  glow: number;
}

const h = (hours: number) => hours * 60;

/** [minute of the day, tint, strength, glow] */
const KEYS: readonly (readonly [number, ColorName, number, number])[] = [
  [h(0), 'night', 0.62, 1],
  [h(5), 'night', 0.58, 1],
  [h(6.3), 'kaya', 0.14, 0.4],
  [h(7.5), 'kaya', 0.08, 0],
  [h(9), 'kaya', 0, 0],
  [h(16.5), 'red', 0, 0],
  [h(18.2), 'red', 0.14, 0.3],
  [h(19), 'red', 0.18, 0.8],
  [h(20), 'night', 0.5, 1],
  [h(24), 'night', 0.62, 1],
];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function mixColour(a: number, b: number, t: number): number {
  let out = 0;
  for (const shift of [16, 8, 0])
    out |= Math.round(mix((a >> shift) & 255, (b >> shift) & 255, t)) << shift;
  return out;
}

export function daylight(minute: number, rain = 0): Daylight {
  const m = ((minute % 1440) + 1440) % 1440;
  let i = KEYS.length - 2;
  while (i > 0 && KEYS[i]![0] > m) i--;
  const a = KEYS[i]!;
  const b = KEYS[i + 1]!;
  const t = (m - a[0]) / (b[0] - a[0]);
  const clear: Daylight = {
    tint: mixColour(col(a[1]), col(b[1]), t),
    alpha: mix(a[2], b[2], t),
    glow: mix(a[3], b[3], t),
  };
  if (rain <= 0) return clear;
  // Storm light: at least a dim blue, and the stall lights come on.
  return {
    tint: mixColour(clear.tint, col('night'), rain),
    alpha: Math.max(clear.alpha, mix(clear.alpha, 0.34, rain)),
    glow: Math.max(clear.glow, rain * 0.6),
  };
}
