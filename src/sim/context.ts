// The mutable sim state plus the services every subsystem needs (world, rng, events, decide).
import type { WeatherKind } from '../shared/ids';
import type { SimEvent, SimSummary } from './events';
import type { NavGrid } from './nav/grid';
import type { HawkerState } from './places/hawker';
import type { ResidentState } from './residents/resident';
import type { Rng } from './rng';
import type { WeatherPlan } from './weather';
import type { World } from './world';
import type { Situation } from './psychology';

export interface SimState {
  tick: number;
  day: number;
  /** Minute of the day (float). */
  minute: number;
  weather: WeatherKind;
  /** 0..1 rain intensity for visuals. */
  rain: number;
  weatherPlan: WeatherPlan;
  forcedWeather: WeatherKind | null;
  /** The district the player is looking at; it alone gets tile-level movement. */
  activeDistrict: string | null;
  residents: Record<string, ResidentState>;
  hawkers: Record<string, HawkerState>;
  summary: SimSummary;
}

/** Event payload without the tick (the context stamps it). */
export type EventInput = SimEvent extends infer E
  ? E extends SimEvent
    ? Omit<E, 'tick'>
    : never
  : never;

export interface SimContext {
  readonly world: World;
  readonly state: SimState;
  readonly rng: Rng;
  emit(e: EventInput): void;
  /** Ask the psychology hook; returns the choice. */
  decide(residentId: string, situation: Situation): boolean;
  /** Collision grid for tile-level movement, only for the visible district. */
  gridFor(district: string | null): NavGrid | null;
}
