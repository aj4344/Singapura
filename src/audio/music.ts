// A quiet background tune, composed in code: a slow pentatonic line over a root note, busier in
// the morning and sparse at night. Pure, so the same bar always sounds the same.
import type { TimeOfDay } from '../shared/ids';

export interface Note {
  freq: number;
  /** Seconds from the start of the bar. */
  at: number;
  length: number;
}

export const BAR_SECONDS = 4;
const STEPS = 8;
/** C major pentatonic, from middle C. */
const SCALE = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33];
/** C, A, E, G underneath, one a bar. */
const ROOTS = [130.81, 110, 164.81, 196];
const DENSITY: Record<TimeOfDay, number> = { morning: 5, afternoon: 4, evening: 3, night: 2 };

/** A small integer scramble, so the melody wanders without real randomness. */
const scramble = (n: number): number => (Math.imul(n + 1, 0x9e3779b1) >>> 16) >>> 0;

export function phrase(bar: number, time: TimeOfDay): Note[] {
  const step = BAR_SECONDS / STEPS;
  const count = DENSITY[time];
  const loop = bar % 32;
  const melody = Array.from({ length: count }, (_, i) => ({
    freq: SCALE[scramble(loop * 8 + i) % SCALE.length]!,
    at: Math.floor((i * STEPS) / count) * step,
    length: step * 0.9,
  }));
  return [{ freq: ROOTS[loop % ROOTS.length]!, at: 0, length: BAR_SECONDS * 0.8 }, ...melody];
}
