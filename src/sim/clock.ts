// Game time. One in-game day lasts 16 real minutes (PRD §3.3). The sim advances in integer ticks
// of 1/20 game minute; at 1× the game runs 30 ticks per real second.
import type { TimeOfDay } from '../shared/ids';

export const TICKS_PER_MINUTE = 20;
export const MINUTES_PER_DAY = 1440;
export const TICKS_PER_DAY = TICKS_PER_MINUTE * MINUTES_PER_DAY;
/** 1440 game minutes per 960 real seconds. */
export const GAME_MINUTES_PER_REAL_SECOND = 1.5;
export const TICKS_PER_REAL_SECOND = TICKS_PER_MINUTE * GAME_MINUTES_PER_REAL_SECOND;
/** A new game starts at 06:30 on day 0. */
export const START_MINUTE = 6 * 60 + 30;
export const START_TICK = START_MINUTE * TICKS_PER_MINUTE;

export const DAY_NAMES = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export type DayName = (typeof DAY_NAMES)[number];
/** Day 0 is a Friday. */
const DAY0_INDEX = 4;

export function dayOf(tick: number): number {
  return Math.floor(tick / TICKS_PER_DAY);
}

/** Minute of the day as a float (0 ≤ m < 1440). */
export function minuteOfDay(tick: number): number {
  return (tick % TICKS_PER_DAY) / TICKS_PER_MINUTE;
}

export function dayName(day: number): DayName {
  return DAY_NAMES[(((day + DAY0_INDEX) % 7) + 7) % 7]!;
}

export function isWeekend(day: number): boolean {
  const n = dayName(day);
  return n === 'sat' || n === 'sun';
}

export function timeOfDay(minute: number): TimeOfDay {
  const h = minute / 60;
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 20) return 'evening';
  return 'night';
}

export function parseTime(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

export function formatTime(minute: number): string {
  const m = Math.floor(minute) % MINUTES_PER_DAY;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export function ticksFor(minutes: number): number {
  return Math.round(minutes * TICKS_PER_MINUTE);
}

export function tickAt(day: number, minute: number): number {
  return day * TICKS_PER_DAY + Math.round(minute * TICKS_PER_MINUTE);
}
