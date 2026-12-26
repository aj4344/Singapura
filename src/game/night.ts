// Most residents are home overnight, so the player may sleep through to morning.
import { MINUTES_PER_DAY, START_MINUTE } from '../sim/clock';

const EVENING = 20 * 60;

export function canSleep(minute: number): boolean {
  return minute >= EVENING || minute < START_MINUTE;
}

export function minutesUntilMorning(minute: number): number {
  return (START_MINUTE - minute + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}
