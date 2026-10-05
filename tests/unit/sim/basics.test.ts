import { describe, expect, it } from 'vitest';
import {
  dayName,
  dayOf,
  formatTime,
  isWeekend,
  minuteOfDay,
  parseTime,
  START_TICK,
  tickAt,
  TICKS_PER_DAY,
  TICKS_PER_REAL_SECOND,
  timeOfDay,
} from '../../../src/sim/clock';
import { forkRng, Rng } from '../../../src/sim/rng';
import { activeEntry, parseSchedule } from '../../../src/sim/residents/schedule';
import { planWeather, rainLevel, weatherAt } from '../../../src/sim/weather';
import { decide } from '../../../src/sim/psychology';
import { RESIDENTS } from '../fixtures/sim-fixture';

describe('clock and calendar', () => {
  it('runs one game day in 16 real minutes', () => {
    expect(TICKS_PER_DAY / TICKS_PER_REAL_SECOND).toBe(16 * 60);
  });

  it('starts at 06:30 on day 0, a Friday', () => {
    expect(dayOf(START_TICK)).toBe(0);
    expect(formatTime(minuteOfDay(START_TICK))).toBe('06:30');
    expect(dayName(0)).toBe('fri');
    expect(isWeekend(0)).toBe(false);
  });

  it('advances days and week days correctly', () => {
    expect(dayOf(TICKS_PER_DAY - 1)).toBe(0);
    expect(dayOf(TICKS_PER_DAY)).toBe(1);
    expect(minuteOfDay(TICKS_PER_DAY + 20 * 90)).toBe(90);
    expect([1, 2, 3, 4].map(dayName)).toEqual(['sat', 'sun', 'mon', 'tue']);
    expect([1, 2, 3].map(isWeekend)).toEqual([true, true, false]);
    expect(dayName(7)).toBe('fri');
    expect(tickAt(2, 600)).toBe(2 * TICKS_PER_DAY + 600 * 20);
  });

  it('formats and parses times', () => {
    expect(parseTime('07:30')).toBe(450);
    expect(formatTime(450)).toBe('07:30');
    expect(formatTime(1439.9)).toBe('23:59');
  });

  it('maps minutes to time of day', () => {
    expect(timeOfDay(parseTime('06:00'))).toBe('morning');
    expect(timeOfDay(parseTime('12:00'))).toBe('afternoon');
    expect(timeOfDay(parseTime('18:30'))).toBe('evening');
    expect(timeOfDay(parseTime('23:00'))).toBe('night');
    expect(timeOfDay(parseTime('03:00'))).toBe('night');
  });
});

describe('seeded rng', () => {
  it('is reproducible and seed-dependent', () => {
    const a = new Rng(42);
    const b = new Rng(42);
    const c = new Rng(43);
    const sa = Array.from({ length: 20 }, () => a.next());
    expect(Array.from({ length: 20 }, () => b.next())).toEqual(sa);
    expect(Array.from({ length: 20 }, () => c.next())).not.toEqual(sa);
  });

  it('stays in range', () => {
    const r = new Rng('range');
    for (let i = 0; i < 1000; i++) {
      const v = r.int(3, 7);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(7);
      const f = r.next();
      expect(f).toBeGreaterThanOrEqual(0);
      expect(f).toBeLessThan(1);
    }
  });

  it('forks independent streams and restores state', () => {
    expect(forkRng(1, 'weather', 3).next()).toBe(forkRng(1, 'weather', 3).next());
    expect(forkRng(1, 'weather', 3).next()).not.toBe(forkRng(1, 'weather', 4).next());
    const r = new Rng('s');
    r.next();
    const copy = new Rng(r.state());
    expect(copy.next()).toBe(r.next());
  });
});

describe('schedules', () => {
  const diner = parseSchedule(RESIDENTS.find((r) => r.id === 'diner_a')!);
  const commuter = parseSchedule(RESIDENTS.find((r) => r.id === 'commuter')!);

  it('resolves the active weekday entry', () => {
    expect(activeEntry(diner, 0, parseTime('07:29')).entry.activity).toBe('sleep');
    expect(activeEntry(diner, 0, parseTime('07:30')).entry.activity).toBe('meal');
    expect(activeEntry(diner, 0, parseTime('10:00')).entry.activity).toBe('chess');
    expect(activeEntry(diner, 0, parseTime('23:59')).entry.activity).toBe('home');
  });

  it('uses the weekend list on Saturday and Sunday', () => {
    expect(activeEntry(commuter, 0, parseTime('09:00')).entry.district).toBe('marina_bay');
    expect(activeEntry(commuter, 1, parseTime('09:00')).entry.district).toBe('teck_lim');
    expect(activeEntry(commuter, 1, parseTime('11:00')).entry.spot).toBe('park');
  });

  it('gives each entry occurrence a distinct key', () => {
    const a = activeEntry(diner, 0, parseTime('08:00')).key;
    const b = activeEntry(diner, 3, parseTime('08:00')).key;
    expect(a).not.toBe(b);
  });
});

describe('weather', () => {
  it('plans afternoon storms between 15:00 and 17:00 lasting 30–90 minutes on most days', () => {
    let storms = 0;
    for (let d = 0; d < 500; d++) {
      const p = planWeather('w', d);
      if (!p.storm) continue;
      storms++;
      expect(p.start).toBeGreaterThanOrEqual(15 * 60);
      expect(p.start).toBeLessThanOrEqual(17 * 60);
      expect(p.end - p.start).toBeGreaterThanOrEqual(30);
      expect(p.end - p.start).toBeLessThanOrEqual(90);
    }
    expect(storms / 500).toBeGreaterThan(0.6);
    expect(storms / 500).toBeLessThan(0.8);
  });

  it('goes cloudy, then rains, then clears', () => {
    const p = { day: 0, storm: true, start: 960, end: 1020 };
    expect(weatherAt(p, 900)).toBe('clear');
    expect(weatherAt(p, 950)).toBe('cloudy');
    expect(weatherAt(p, 980)).toBe('rain');
    expect(rainLevel(p, 990)).toBe(1);
    expect(weatherAt(p, 1025)).toBe('cloudy');
    expect(weatherAt(p, 1100)).toBe('clear');
  });
});

describe('psychology placeholder', () => {
  it('decide() returns the default behaviour for every situation', () => {
    const profile = { resident: RESIDENTS[0]!, psychology: { id: 'op1', traits: {}, notes: '' } };
    const rng = new Rng(1);
    for (const defaultChoice of [true, false]) {
      const situations = [
        { kind: 'chopeSeat', seat: 's', defaultChoice },
        { kind: 'respectChope', seat: 's', owner: 'x', defaultChoice },
        { kind: 'joinQueue', stall: 's1', queueLength: 2, defaultChoice },
        { kind: 'startChatter', partner: 'x', defaultChoice },
        { kind: 'seekShelter', weather: 'rain', defaultChoice },
      ] as const;
      for (const s of situations)
        expect(decide(profile, s, rng)).toEqual({ choice: defaultChoice, source: 'default' });
    }
  });
});
