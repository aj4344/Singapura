// Everything that happens in the city is an event. The headless runner writes them to out/,
// the game listens to them (speech bubbles, footsteps, unlock hooks), and the determinism test
// compares them byte for byte.
import type { Activity, WeatherKind } from '../shared/ids';

type E<T extends string, P> = { tick: number; type: T } & P;

export type SimEvent =
  | E<
      'day_start',
      {
        day: number;
        dayName: string;
        weekend: boolean;
        storm: boolean;
        stormStart?: number;
        stormEnd?: number;
      }
    >
  | E<'weather', { weather: WeatherKind }>
  | E<'activity', { resident: string; district: string; spot: string; activity: Activity }>
  | E<'depart', { resident: string; from: string; to: string; lines: string[]; minutes: number }>
  | E<'arrive', { resident: string; station: string; district: string }>
  | E<'meal_start', { resident: string }>
  | E<'chope', { resident: string; seat: string }>
  | E<'chope_respected', { resident: string; seat: string; owner: string }>
  | E<'chope_ignored', { resident: string; seat: string; owner: string }>
  | E<'queue_join', { resident: string; stall: string; position: number }>
  | E<'served', { resident: string; stall: string }>
  | E<'seated', { resident: string; seat: string }>
  | E<'meal_eaten', { resident: string }>
  | E<'tray_returned', { resident: string }>
  | E<'takeaway', { resident: string }>
  | E<'meal_skipped', { resident: string }>
  | E<'shelter_start', { resident: string; district: string; spot: string }>
  | E<'shelter_end', { resident: string }>
  | E<'chatter', { district: string; a: string; b: string; lineA: number; lineB: number }>
  | E<'decision', { resident: string; situation: string; choice: boolean }>;

export type SimEventType = SimEvent['type'];

export interface SimSummary {
  days: number;
  storms: number;
  mealsStarted: number;
  mealsEaten: number;
  chopes: number;
  chopesRespected: number;
  chopesIgnored: number;
  traysReturned: number;
  takeaways: number;
  mealsSkipped: number;
  rainShelters: number;
  mrtTrips: number;
  mrtTripsByLine: Record<string, number>;
  chatters: number;
}

export function emptySummary(): SimSummary {
  return {
    days: 0,
    storms: 0,
    mealsStarted: 0,
    mealsEaten: 0,
    chopes: 0,
    chopesRespected: 0,
    chopesIgnored: 0,
    traysReturned: 0,
    takeaways: 0,
    mealsSkipped: 0,
    rainShelters: 0,
    mrtTrips: 0,
    mrtTripsByLine: {},
    chatters: 0,
  };
}

export function count(summary: SimSummary, e: SimEvent): void {
  switch (e.type) {
    case 'day_start':
      summary.days++;
      if (e.storm) summary.storms++;
      break;
    case 'meal_start':
      summary.mealsStarted++;
      break;
    case 'meal_eaten':
      summary.mealsEaten++;
      break;
    case 'chope':
      summary.chopes++;
      break;
    case 'chope_respected':
      summary.chopesRespected++;
      break;
    case 'chope_ignored':
      summary.chopesIgnored++;
      break;
    case 'tray_returned':
      summary.traysReturned++;
      break;
    case 'takeaway':
      summary.takeaways++;
      break;
    case 'meal_skipped':
      summary.mealsSkipped++;
      break;
    case 'shelter_start':
      summary.rainShelters++;
      break;
    case 'depart':
      summary.mrtTrips++;
      for (const l of e.lines) summary.mrtTripsByLine[l] = (summary.mrtTripsByLine[l] ?? 0) + 1;
      break;
    case 'chatter':
      summary.chatters++;
      break;
    default:
      break;
  }
}
