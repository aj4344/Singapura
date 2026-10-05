// Global weather shared by every district: most afternoons bring a thunderstorm that starts
// between 15:00 and 17:00 and lasts 30–90 minutes (PRD §3.3). Each day's plan comes from a
// per-day forked RNG, so weather never depends on what happened earlier.
import type { WeatherKind } from '../shared/ids';
import { forkRng } from './rng';

export const STORM_CHANCE = 0.7;
export const CLOUD_LEAD_MINUTES = 20;

export interface WeatherPlan {
  day: number;
  storm: boolean;
  /** Minutes of the day. Only meaningful when storm is true. */
  start: number;
  end: number;
}

export function planWeather(seed: string | number, day: number): WeatherPlan {
  const rng = forkRng(seed, 'weather', day);
  const storm = rng.chance(STORM_CHANCE);
  const start = 15 * 60 + rng.int(0, 120);
  const end = start + rng.int(30, 90);
  return { day, storm, start, end };
}

export function weatherAt(plan: WeatherPlan, minute: number): WeatherKind {
  if (!plan.storm) return 'clear';
  if (minute >= plan.start && minute < plan.end) return 'rain';
  if (minute >= plan.start - CLOUD_LEAD_MINUTES && minute < plan.start) return 'cloudy';
  if (minute >= plan.end && minute < plan.end + 10) return 'cloudy';
  return 'clear';
}

/** 0..1 visual intensity: ramps up over the first and down over the last 8 minutes of rain. */
export function rainLevel(plan: WeatherPlan, minute: number): number {
  if (!plan.storm || minute < plan.start || minute >= plan.end) return 0;
  const ramp = 8;
  return Math.min(1, (minute - plan.start) / ramp, (plan.end - minute) / ramp);
}
