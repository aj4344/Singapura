// Resident behaviour: turn the active schedule entry into a plan of steps (walk, ride the MRT,
// act, eat) and execute it tick by tick. Rain interrupts outdoor residents, who shelter and
// resume afterwards. Personality-relevant choices go through ctx.decide (psychology hook).
import { HIDDEN_ACTIVITIES, SEATED_ACTIVITIES, type Activity } from '../../shared/ids';
import type { SimContext } from '../context';
import { ticksFor } from '../clock';
import { startMove, updateMove } from '../nav/movement';
import { finishMeal, tickMeal } from '../places/hawker';
import { hashString } from '../rng';
import { JOG_FACTOR, speedFor, type ResidentState, type Step } from './resident';
import { activeEntry, type ParsedEntry } from './schedule';

/** Start walking to a spot in the resident's current district (no-op if already there). */
export function goTo(ctx: SimContext, r: ResidentState, spotId: string): void {
  if (!r.district || r.spot === spotId) return;
  const spot = ctx.world.spot(r.district, spotId);
  r.spot = null;
  r.goal = spotId;
  r.seated = false;
  startMove(r, spot, ctx.gridFor(r.district), ctx.state.tick);
}

export function buildPlan(
  ctx: SimContext,
  r: ResidentState,
  entry: ParsedEntry,
  key: string,
): Step[] {
  const steps: Step[] = [];
  if (r.district && r.district !== entry.district) {
    const from = ctx.world.district(r.district);
    steps.push(
      { kind: 'walk', spot: from.stationSpot.id },
      { kind: 'ride', to: ctx.world.district(entry.district).station },
    );
  }
  steps.push({ kind: 'walk', spot: entry.spot });
  if (entry.activity === 'meal' && r.doneKey !== key) {
    steps.push({
      kind: 'meal',
      chope: entry.options?.chope ?? false,
      stall: entry.options?.stall ?? null,
    });
  } else {
    const activity: Activity = entry.activity === 'meal' ? 'chat' : entry.activity;
    steps.push({
      kind: 'act',
      activity,
      spot: entry.spot,
      route: entry.options?.route ?? null,
      routeIdx: 0,
      pauseUntil: 0,
    });
  }
  return steps;
}

/** Create a resident already in place for the schedule entry active at the current time. */
export function initResident(ctx: SimContext, id: string): ResidentState {
  const { world, state } = ctx;
  const profile = world.residents.get(id)!;
  const { entry, key } = activeEntry(world.schedules.get(id)!, state.day, state.minute);
  const spot = world.spot(entry.district, entry.spot);
  const speed = speedFor(profile);
  const r: ResidentState = {
    id,
    district: entry.district,
    x: spot.x,
    y: spot.y,
    facing: spot.facing ?? 'down',
    speed,
    baseSpeed: speed,
    move: null,
    goal: null,
    spot: entry.spot,
    hidden: HIDDEN_ACTIVITIES.has(entry.activity),
    action: entry.activity === 'meal' ? 'stand' : entry.activity,
    seated: false,
    carrying: null,
    entryKey: key,
    doneKey: null,
    plan: [],
    ride: null,
    meal: null,
    shelter: null,
    talking: false,
    talkSince: 0,
    lastChatTick: -1_000_000,
  };
  r.plan = buildPlan(ctx, r, entry, key);
  return r;
}

/** Switch to a new schedule entry when one becomes active (unless busy with an atomic task). */
export function checkSchedule(ctx: SimContext, r: ResidentState): void {
  if (r.ride || r.meal || r.shelter || r.talking || !r.district) return;
  const { entry, key } = activeEntry(
    ctx.world.schedules.get(r.id)!,
    ctx.state.day,
    ctx.state.minute,
  );
  if (key === r.entryKey) return;
  r.entryKey = key;
  r.move = null;
  r.goal = null;
  r.speed = r.baseSpeed;
  r.seated = false;
  if (r.carrying === 'takeaway') r.carrying = null;
  r.plan = buildPlan(ctx, r, entry, key);
  ctx.emit({
    type: 'activity',
    resident: r.id,
    district: entry.district,
    spot: entry.spot,
    activity: entry.activity,
  });
}

function depart(ctx: SimContext, r: ResidentState, toStation: string): void {
  const fromStation = ctx.world.district(r.district!).station;
  const rt = ctx.world.route(fromStation, toStation);
  const toDistrict = ctx.world.mrt.districtOf(toStation);
  if (!rt || !toDistrict) {
    r.plan = [];
    return;
  }
  const tick = ctx.state.tick;
  r.ride = { route: rt, departTick: tick, arriveTick: tick + ticksFor(rt.minutes), toDistrict };
  ctx.emit({
    type: 'depart',
    resident: r.id,
    from: fromStation,
    to: toStation,
    lines: rt.legs.map((l) => l.line),
    minutes: rt.minutes,
  });
  r.district = null;
  r.hidden = true;
  r.spot = null;
  r.seated = false;
}

function arrive(ctx: SimContext, r: ResidentState): void {
  const ride = r.ride!;
  const d = ctx.world.district(ride.toDistrict);
  r.district = d.id;
  r.x = d.stationSpot.x;
  r.y = d.stationSpot.y;
  r.spot = d.stationSpot.id;
  r.facing = 'down';
  r.hidden = false;
  r.ride = null;
  ctx.emit({ type: 'arrive', resident: r.id, station: ride.route.to, district: d.id });
}

function act(ctx: SimContext, r: ResidentState, step: Extract<Step, { kind: 'act' }>): void {
  const tick = ctx.state.tick;
  if (step.route) {
    // Loop through the route; strollers linger a few minutes at each point, joggers keep going.
    const jog = step.activity === 'jog';
    r.speed = jog ? r.baseSpeed * JOG_FACTOR : r.baseSpeed;
    const target = step.route[step.routeIdx % step.route.length]!;
    if (r.spot === target) {
      if (!jog && step.pauseUntil === 0) {
        step.pauseUntil = tick + ticksFor(ctx.rng.range(3, 8));
        r.action = 'stand';
        return;
      }
      if (!jog && tick < step.pauseUntil) return;
      step.pauseUntil = 0;
      step.routeIdx = (step.routeIdx + 1) % step.route.length;
      goTo(ctx, r, step.route[step.routeIdx]!);
      r.action = step.activity;
      return;
    }
    goTo(ctx, r, target);
    r.action = step.activity;
    return;
  }
  r.action = step.activity;
  r.hidden = HIDDEN_ACTIVITIES.has(step.activity);
  r.seated = SEATED_ACTIVITIES.has(step.activity);
  const facing = r.district
    ? ctx.world.district(r.district).spots.get(step.spot)?.facing
    : undefined;
  if (facing) r.facing = facing;
}

/** Advance one resident by one tick. */
export function updateResident(ctx: SimContext, r: ResidentState): void {
  if (r.talking) return;
  const tick = ctx.state.tick;
  if (r.ride) {
    if (tick >= r.ride.arriveTick) arrive(ctx, r);
    return;
  }
  if (r.move) {
    if (!updateMove(r, tick)) {
      const step = r.plan[0];
      if (step?.kind === 'act' && step.route) r.action = step.activity;
      else if (r.meal?.phase !== 'queue') r.action = 'walk';
      return;
    }
    r.spot = r.goal;
    r.goal = null;
  }
  const step = r.plan[0];
  if (!step) return;
  switch (step.kind) {
    case 'walk':
      if (r.spot === step.spot) {
        r.plan.shift();
        updateResidentStep(ctx, r);
        return;
      }
      r.hidden = false;
      r.action = 'walk';
      goTo(ctx, r, step.spot);
      return;
    case 'ride':
      r.plan.shift();
      depart(ctx, r, step.to);
      return;
    case 'act':
      act(ctx, r, step);
      return;
    case 'meal': {
      const h = r.district ? ctx.state.hawkers[r.district] : undefined;
      if (!h) {
        r.plan.shift();
        return;
      }
      tickMeal(ctx, r, h, step);
      return;
    }
  }
}

/** After finishing a walk, start the following non-walk step in the same tick (no idle frame). */
function updateResidentStep(ctx: SimContext, r: ResidentState): void {
  const next = r.plan[0];
  if (next && next.kind !== 'walk') updateResident(ctx, r);
}

const SHELTER_ACTIVITIES: Activity[] = ['phone', 'stand', 'chat'];

/** Is the resident out in the rain (or heading somewhere uncovered)? */
function exposed(ctx: SimContext, r: ResidentState): boolean {
  if (!r.district || r.hidden || r.ride || r.meal || r.shelter || r.talking) return false;
  const d = ctx.world.district(r.district);
  if (d.indoor) return false;
  const step = r.plan[0];
  if (step?.kind === 'act' && step.route) return true;
  if (r.move) return !ctx.world.isShelter(r.district, r.goal);
  return !ctx.world.isShelter(r.district, r.spot);
}

/** Spots someone is standing at or walking to in a district (excluding `except`). */
export function takenSpots(ctx: SimContext, district: string, except: string): Set<string> {
  const taken = new Set<string>();
  for (const id of ctx.world.residentIds) {
    const r = ctx.state.residents[id];
    if (!r || id === except || r.district !== district || r.hidden) continue;
    const next = r.plan[0];
    const heading = next?.kind === 'walk' ? next.spot : r.spot;
    const spot = r.shelter?.spot ?? r.goal ?? heading;
    if (spot) taken.add(spot);
  }
  return taken;
}

/** Rain: send exposed residents to the nearest shelter. Rain over: everyone resumes. */
export function updateShelter(ctx: SimContext): void {
  const { state, world } = ctx;
  if (state.weather === 'rain') {
    for (const id of world.residentIds) {
      const r = state.residents[id]!;
      if (!exposed(ctx, r)) continue;
      if (!ctx.decide(r.id, { kind: 'seekShelter', weather: state.weather, defaultChoice: true }))
        continue;
      const taken = takenSpots(ctx, r.district!, r.id);
      const s = world.nearestShelter(r.district!, r.x, r.y, taken);
      if (!s) continue;
      const activity = SHELTER_ACTIVITIES[hashString(r.id) % SHELTER_ACTIVITIES.length]!;
      r.shelter = { spot: s.id };
      r.speed = r.baseSpeed;
      r.move = null;
      r.goal = null;
      r.plan = [
        { kind: 'walk', spot: s.id },
        { kind: 'act', activity, spot: s.id, route: null, routeIdx: 0, pauseUntil: 0 },
      ];
      ctx.emit({ type: 'shelter_start', resident: r.id, district: r.district!, spot: s.id });
    }
    return;
  }
  for (const id of world.residentIds) {
    const r = state.residents[id]!;
    if (!r.shelter) continue;
    r.shelter = null;
    r.entryKey = '';
    ctx.emit({ type: 'shelter_end', resident: r.id });
  }
}

/** Drop any task (used when the sim is rebuilt or a resident is forced elsewhere). */
export function resetResident(ctx: SimContext, r: ResidentState): void {
  if (r.meal) finishMeal(ctx, r, r.district ? ctx.state.hawkers[r.district] : undefined);
  r.move = null;
  r.goal = null;
  r.shelter = null;
  r.entryKey = '';
}
