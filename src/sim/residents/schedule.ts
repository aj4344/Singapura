// Resolve which schedule entry is active for a resident at a given day and minute.
// Before a day's first entry, the previous day's last entry is still running (overnight).
import type { Resident, ScheduleEntry } from '../../shared/types';
import { isWeekend, parseTime } from '../clock';

export interface ParsedEntry extends ScheduleEntry {
  minute: number;
  index: number;
}

export interface ParsedSchedule {
  weekday: ParsedEntry[];
  weekend: ParsedEntry[];
}

export function parseSchedule(r: Resident): ParsedSchedule {
  const parse = (list: ScheduleEntry[]): ParsedEntry[] =>
    list
      .map((e, index) => ({ ...e, minute: parseTime(e.time), index }))
      .sort((a, b) => a.minute - b.minute);
  return { weekday: parse(r.schedule.weekday), weekend: parse(r.schedule.weekend) };
}

export interface ActiveEntry {
  entry: ParsedEntry;
  /** Stable identity of this entry occurrence: day, weekday/weekend list, index. */
  key: string;
}

export function entriesFor(s: ParsedSchedule, day: number): ParsedEntry[] {
  return isWeekend(day) ? s.weekend : s.weekday;
}

const keyOf = (day: number, e: ParsedEntry) => `${day}:${isWeekend(day) ? 'we' : 'wd'}:${e.index}`;

export function activeEntry(s: ParsedSchedule, day: number, minute: number): ActiveEntry {
  const today = entriesFor(s, day);
  for (let i = today.length - 1; i >= 0; i--) {
    const e = today[i]!;
    if (e.minute <= minute) return { entry: e, key: keyOf(day, e) };
  }
  const yesterday = entriesFor(s, day - 1);
  const last = yesterday[yesterday.length - 1]!;
  return { entry: last, key: keyOf(day - 1, last) };
}
