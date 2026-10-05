// createSim(seed, content) → { step, state, commands }. The whole city in plain TypeScript:
// no Phaser, no DOM, no Math.random. Advances on a fixed tick; the same seed and the same
// commands always produce the same event log.
import type { WeatherKind } from '../shared/ids';
import type { SimContent } from '../shared/types';
import { updateChatter } from './chatter';
import { dayName, dayOf, isWeekend, minuteOfDay, START_TICK, TICKS_PER_MINUTE } from './clock';
import type { EventInput, SimContext, SimState } from './context';
import { count, emptySummary, type SimEvent } from './events';
import type { NavGrid } from './nav/grid';
import { delayMove, demote, promote } from './nav/movement';
import { createHawker, updateHawker } from './places/hawker';
import { decide as psychDecide, type Situation } from './psychology';
import { checkSchedule, initResident, updateResident, updateShelter } from './residents/behaviour';
import { Rng } from './rng';
import { planWeather, rainLevel, weatherAt } from './weather';
import { World } from './world';

export interface SimOptions {
  /** Tick to start at (default: day 0, 06:30). */
  startTick?: number;
  /** Keep every event in sim.events (headless runs). Games should listen with onEvent instead. */
  logEvents?: boolean;
  /** Also emit a 'decision' event for every decide() call. */
  logDecisions?: boolean;
}

export interface SimCommand {
  tick: number;
  name: string;
  args: unknown[];
}

export interface SimCommands {
  /** The district the player is viewing: it alone gets tile-level movement. */
  setActiveDistrict(id: string | null): void;
  /** Provide a district's collision grid (loaded with its map). */
  attachGrid(district: string, grid: NavGrid): void;
  /** The player starts/stops talking to a resident (they pause). */
  talkStart(residentId: string): void;
  talkEnd(residentId: string): void;
  /** Debug: force clear/cloudy/rain, or null to follow the forecast. */
  forceWeather(weather: WeatherKind | null): void;
}

export interface Sim {
  readonly seed: string;
  readonly world: World;
  readonly state: SimState;
  /** Every event so far (only when logEvents is on). */
  readonly events: SimEvent[];
  /** Every command so far, with the tick it was applied at (for replay). */
  readonly inputs: SimCommand[];
  readonly commands: SimCommands;
  step(): void;
  run(ticks: number): void;
  onEvent(fn: (e: SimEvent) => void): () => void;
}

export function createSim(seed: string | number, content: SimContent, opts: SimOptions = {}): Sim {
  const seedStr = String(seed);
  const world = new World(content);
  const rng = new Rng(`${seedStr}|behaviour`);
  const startTick = opts.startTick ?? START_TICK;
  const day = dayOf(startTick);
  const plan = planWeather(seedStr, day);
  const state: SimState = {
    tick: startTick,
    day,
    minute: minuteOfDay(startTick),
    weather: weatherAt(plan, minuteOfDay(startTick)),
    rain: rainLevel(plan, minuteOfDay(startTick)),
    weatherPlan: plan,
    forcedWeather: null,
    activeDistrict: null,
    residents: {},
    hawkers: {},
    summary: emptySummary(),
  };
  const events: SimEvent[] = [];
  const inputs: SimCommand[] = [];
  const listeners = new Set<(e: SimEvent) => void>();

  const ctx: SimContext = {
    world,
    state,
    rng,
    emit(e: EventInput) {
      const ev = { ...e, tick: state.tick } as SimEvent;
      count(state.summary, ev);
      if (opts.logEvents !== false) events.push(ev);
      for (const l of listeners) l(ev);
    },
    decide(residentId: string, situation: Situation) {
      const resident = world.residents.get(residentId)!;
      const d = psychDecide(
        { resident, psychology: world.psychology.get(resident.psychologyId) },
        situation,
        rng,
      );
      if (opts.logDecisions)
        ctx.emit({
          type: 'decision',
          resident: residentId,
          situation: situation.kind,
          choice: d.choice,
        });
      return d.choice;
    },
    gridFor(district) {
      if (!district || district !== state.activeDistrict) return null;
      return world.district(district).grid;
    },
  };

  const emitDayStart = () =>
    ctx.emit({
      type: 'day_start',
      day: state.day,
      dayName: dayName(state.day),
      weekend: isWeekend(state.day),
      storm: state.weatherPlan.storm,
      ...(state.weatherPlan.storm
        ? { stormStart: state.weatherPlan.start, stormEnd: state.weatherPlan.end }
        : {}),
    });

  emitDayStart();
  for (const [id, d] of world.districts) {
    if (d.meta.places.hawker) state.hawkers[id] = createHawker(id, d.meta.places.hawker);
  }
  for (const id of world.residentIds) state.residents[id] = initResident(ctx, id);

  const residentsIn = (district: string) =>
    world.residentIds.map((id) => state.residents[id]!).filter((r) => r.district === district);

  const record = (name: string, args: unknown[]) => inputs.push({ tick: state.tick, name, args });

  const commands: SimCommands = {
    setActiveDistrict(id) {
      record('setActiveDistrict', [id]);
      const prev = state.activeDistrict;
      if (prev === id) return;
      state.activeDistrict = id;
      if (prev) for (const r of residentsIn(prev)) demote(r, state.tick);
      const grid = id ? world.district(id).grid : null;
      if (id && grid) for (const r of residentsIn(id)) promote(r, grid, state.tick);
    },
    attachGrid(district, grid) {
      world.attachGrid(district, grid);
      if (district === state.activeDistrict)
        for (const r of residentsIn(district)) promote(r, grid, state.tick);
    },
    talkStart(residentId) {
      record('talkStart', [residentId]);
      const r = state.residents[residentId];
      if (!r || r.talking) return;
      r.talking = true;
      r.talkSince = state.tick;
    },
    talkEnd(residentId) {
      record('talkEnd', [residentId]);
      const r = state.residents[residentId];
      if (!r || !r.talking) return;
      r.talking = false;
      delayMove(r, state.tick - r.talkSince);
    },
    forceWeather(weather) {
      record('forceWeather', [weather]);
      state.forcedWeather = weather;
    },
  };

  function updateWeather(): void {
    const forecast = weatherAt(state.weatherPlan, state.minute);
    const w = state.forcedWeather ?? forecast;
    state.rain =
      state.forcedWeather === 'rain'
        ? 1
        : state.forcedWeather
          ? 0
          : rainLevel(state.weatherPlan, state.minute);
    if (w !== state.weather) {
      state.weather = w;
      ctx.emit({ type: 'weather', weather: w });
    }
  }

  function step(): void {
    state.tick++;
    const d = dayOf(state.tick);
    state.minute = minuteOfDay(state.tick);
    if (d !== state.day) {
      state.day = d;
      state.weatherPlan = planWeather(seedStr, d);
      emitDayStart();
    }
    updateWeather();
    for (const id of world.residentIds) checkSchedule(ctx, state.residents[id]!);
    for (const id of world.residentIds) updateResident(ctx, state.residents[id]!);
    for (const id of Object.keys(state.hawkers).sort()) updateHawker(ctx, state.hawkers[id]!);
    if (state.tick % TICKS_PER_MINUTE === 0) {
      updateShelter(ctx);
      updateChatter(ctx);
    }
  }

  return {
    seed: seedStr,
    world,
    state,
    events,
    inputs,
    commands,
    step,
    run(ticks: number) {
      for (let i = 0; i < ticks; i++) step();
    },
    onEvent(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

export * from './clock';
export type { SimEvent, SimSummary } from './events';
export type { SimState } from './context';
export type { ResidentState, Action } from './residents/resident';
export type { HawkerState, SeatState, StallState } from './places/hawker';
export { NavGrid } from './nav/grid';
export { findPath, smoothPath } from './nav/pathfind';
export { findRoute, type Route } from './transit/routing';
export { MrtModel } from './transit/mrt';
export { planWeather, weatherAt } from './weather';
export { decide } from './psychology';
