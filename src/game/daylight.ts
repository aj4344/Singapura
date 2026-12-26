// Day and night as a light filter multiplied over the world (PRD §3.3, §9). White leaves the
// art untouched. Pure: minute of day and rain in, colour out.

const WHITE = 0xffffff;
const NIGHT = 0x5866b8;
const STORM = 0x8c9cc0;

const KEYS: readonly [number, number][] = [
  [0, NIGHT],
  [330, NIGHT],
  [390, 0xf4c8d0], // dawn
  [480, WHITE],
  [990, WHITE],
  [1080, 0xffdca4], // golden hour
  [1140, 0xc8a0d0], // dusk
  [1230, NIGHT],
  [1440, NIGHT],
];

const channels = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255] as const;
const pack = ([r, g, b]: readonly number[]) =>
  (Math.round(r!) << 16) | (Math.round(g!) << 8) | Math.round(b!);

function mix(a: number, b: number, t: number): number {
  const to = channels(b);
  return pack(channels(a).map((v, i) => v + (to[i]! - v) * t));
}

function timeTint(minute: number): number {
  const m = ((minute % 1440) + 1440) % 1440;
  const i = KEYS.findIndex(([at]) => at > m);
  const [a0, c0] = KEYS[i - 1]!;
  const [a1, c1] = KEYS[i]!;
  return mix(c0, c1, (m - a0) / (a1 - a0));
}

/** Colour to multiply over the world. `rain` is 0..1. */
export function dayTint(minute: number, rain: number): number {
  const base = channels(timeTint(minute));
  const storm = channels(mix(WHITE, STORM, Math.min(1, Math.max(0, rain))));
  return pack(base.map((v, i) => (v * storm[i]!) / 255));
}

/** 0..1: how strongly windows and lamps glow. */
export function lightLevel(minute: number, rain: number): number {
  const [r, g, b] = channels(timeTint(minute));
  const dark = 1 - (r + g + b) / 765 + rain * 0.1;
  return Math.min(1, Math.max(0, (dark - 0.2) / 0.25));
}
