// The hawker centre (PRD §4): queues at stalls, seats, chope (a tissue packet reserving a seat),
// eating, and returning trays. This is an abstract state machine over named spots, so it runs
// the same whether the district is on screen (tile movement) or not (schedule-level movement).
import type { HawkerConfig } from '../../shared/types';
import { ticksFor } from '../clock';
import type { SimContext } from '../context';
import type { MealState, ResidentState, Step } from '../residents/resident';
import { goTo, takenSpots } from '../residents/behaviour';

export interface SeatState {
  spot: string;
  occupant: string | null;
  /** Resident whose tissue packet is on the seat. */
  chopedBy: string | null;
  /** Resident currently walking to this seat. */
  reservedBy: string | null;
}

export interface StallState {
  id: string;
  operator: string;
  cookSpot: string;
  queueSpots: string[];
  open: boolean;
  closedSince: number;
  queue: string[];
  serving: string | null;
  serveUntil: number;
}

export interface HawkerState {
  district: string;
  entry: string;
  trayReturn: string;
  waitSpot: string;
  seats: SeatState[];
  stalls: StallState[];
  servingMinutes: [number, number];
  eatingMinutes: [number, number];
}

/** Give up waiting for any stall to open after this long. */
const WAIT_FOR_STALL_MINUTES = 15;
/** Leave a queue whose stall has been closed this long. */
const CLOSED_QUEUE_MINUTES = 10;
const SEAT_RETRY_MINUTES = 2;
const SEAT_TRIES = 3;

export function createHawker(district: string, cfg: HawkerConfig): HawkerState {
  return {
    district,
    entry: cfg.entry,
    trayReturn: cfg.trayReturn,
    waitSpot: cfg.waitSpot,
    seats: cfg.seats.map((spot) => ({ spot, occupant: null, chopedBy: null, reservedBy: null })),
    stalls: cfg.stalls.map((s) => ({
      id: s.id,
      operator: s.operator,
      cookSpot: s.cookSpot,
      queueSpots: [...s.queueSpots],
      open: false,
      closedSince: 0,
      queue: [],
      serving: null,
      serveUntil: 0,
    })),
    servingMinutes: [...cfg.servingMinutes],
    eatingMinutes: [...cfg.eatingMinutes],
  };
}

/** Per tick: which stalls are open (their hawker is at the stall selling) and who gets served. */
export function updateHawker(ctx: SimContext, h: HawkerState): void {
  const { state, rng } = ctx;
  for (const stall of h.stalls) {
    const op = state.residents[stall.operator];
    const open =
      !!op &&
      op.district === h.district &&
      !op.hidden &&
      op.spot === stall.cookSpot &&
      op.action === 'sell';
    if (open !== stall.open) {
      stall.open = open;
      if (!open) stall.closedSince = state.tick;
    }
    if (stall.serving) {
      if (state.tick >= stall.serveUntil) {
        const r = state.residents[stall.serving];
        ctx.emit({ type: 'served', resident: stall.serving, stall: stall.id });
        stall.queue = stall.queue.filter((id) => id !== stall.serving);
        stall.serving = null;
        if (r?.meal) {
          r.meal.phase = 'served';
          r.carrying = 'tray';
        }
      }
      continue;
    }
    if (!open || stall.queue.length === 0) continue;
    const front = state.residents[stall.queue[0]!];
    if (front?.meal?.phase === 'queue' && front.spot === stall.queueSpots[0] && !front.move) {
      stall.serving = front.id;
      stall.serveUntil = state.tick + ticksFor(rng.range(h.servingMinutes[0], h.servingMinutes[1]));
      front.meal.phase = 'ordering';
      front.action = 'order';
      front.facing = 'up';
    }
  }
}

function seat(h: HawkerState, spot: string | null): SeatState | undefined {
  return spot ? h.seats.find((s) => s.spot === spot) : undefined;
}

/**
 * Nearest usable seat. Seats with someone else's tissue packet are offered to decide()
 * ("respect the chope?"); by default they are respected and skipped.
 */
function findSeat(
  ctx: SimContext,
  r: ResidentState,
  h: HawkerState,
  m: MealState,
): SeatState | null {
  const spots = ctx.world.district(h.district).spots;
  const ordered = [...h.seats].sort((a, b) => {
    const sa = spots.get(a.spot)!;
    const sb = spots.get(b.spot)!;
    const da = Math.hypot(sa.x - r.x, sa.y - r.y);
    const db = Math.hypot(sb.x - r.x, sb.y - r.y);
    return da - db || (a.spot < b.spot ? -1 : 1);
  });
  for (const s of ordered) {
    if (s.occupant || (s.reservedBy && s.reservedBy !== r.id)) continue;
    if (s.chopedBy && s.chopedBy !== r.id) {
      if (m.respected.includes(s.spot)) continue;
      const respect = ctx.decide(r.id, {
        kind: 'respectChope',
        seat: s.spot,
        owner: s.chopedBy,
        defaultChoice: true,
      });
      if (respect) {
        m.respected.push(s.spot);
        ctx.emit({ type: 'chope_respected', resident: r.id, seat: s.spot, owner: s.chopedBy });
        continue;
      }
      ctx.emit({ type: 'chope_ignored', resident: r.id, seat: s.spot, owner: s.chopedBy });
      s.chopedBy = null;
    }
    return s;
  }
  return null;
}

/** End the meal (finished, skipped or takeaway) and release anything held. */
export function finishMeal(ctx: SimContext, r: ResidentState, h: HawkerState | undefined): void {
  if (h) {
    for (const s of h.seats) {
      if (s.reservedBy === r.id) s.reservedBy = null;
      if (s.occupant === r.id) s.occupant = null;
      if (s.chopedBy === r.id) s.chopedBy = null;
    }
    for (const st of h.stalls) {
      st.queue = st.queue.filter((id) => id !== r.id);
      if (st.serving === r.id) st.serving = null;
    }
  }
  r.meal = null;
  r.seated = false;
  if (r.carrying === 'tray') r.carrying = null;
  r.doneKey = r.entryKey;
  if (r.plan[0]?.kind === 'meal') r.plan.shift();
  if (r.plan.length === 0 && r.spot) {
    // Digest nearby until the next schedule entry, out of the way of the tray return.
    const district = r.district;
    const free = district
      ? ctx.world.nearestShelter(district, r.x, r.y, takenSpots(ctx, district, r.id))
      : null;
    const spot = free?.id ?? r.spot;
    r.plan.push(
      { kind: 'walk', spot },
      { kind: 'act', activity: 'chat', spot, route: null, routeIdx: 0, pauseUntil: 0 },
    );
  }
}

/** Drive one resident's meal. Called each tick while their current step is a meal and they are not walking. */
export function tickMeal(
  ctx: SimContext,
  r: ResidentState,
  h: HawkerState,
  step: Extract<Step, { kind: 'meal' }>,
): void {
  const tick = ctx.state.tick;
  let m = r.meal;
  if (!m) {
    m = r.meal = {
      phase: 'start',
      stall: null,
      seat: null,
      chopedSeat: null,
      until: 0,
      tries: 0,
      respected: [],
    };
    ctx.emit({ type: 'meal_start', resident: r.id });
  }
  const spots = ctx.world.district(h.district).spots;

  switch (m.phase) {
    case 'start': {
      r.action = 'stand';
      const candidate = step.chope ? findSeat(ctx, r, h, m) : null;
      if (
        candidate &&
        ctx.decide(r.id, { kind: 'chopeSeat', seat: candidate.spot, defaultChoice: step.chope })
      ) {
        candidate.reservedBy = r.id;
        m.seat = candidate.spot;
        m.phase = 'chope_walk';
        goTo(ctx, r, candidate.spot);
      } else {
        m.phase = 'choose_stall';
      }
      return;
    }
    case 'chope_walk': {
      const s = seat(h, m.seat);
      if (s) {
        s.reservedBy = null;
        s.chopedBy = r.id;
        m.chopedSeat = s.spot;
        ctx.emit({ type: 'chope', resident: r.id, seat: s.spot });
      }
      m.seat = null;
      m.phase = 'choose_stall';
      return;
    }
    case 'choose_stall': {
      const open = h.stalls.filter((s) => s.open);
      if (open.length === 0) {
        m.phase = 'wait_stall';
        m.until = tick + ticksFor(WAIT_FOR_STALL_MINUTES);
        r.action = 'wait';
        goTo(ctx, r, h.waitSpot);
        return;
      }
      const preferred = open.find(
        (s) => s.id === step.stall && s.queue.length < s.queueSpots.length,
      );
      const shortest = [...open].sort((a, b) => a.queue.length - b.queue.length)[0]!;
      const stall = preferred ?? shortest;
      if (
        !ctx.decide(r.id, {
          kind: 'joinQueue',
          stall: stall.id,
          queueLength: stall.queue.length,
          defaultChoice: true,
        })
      ) {
        ctx.emit({ type: 'meal_skipped', resident: r.id });
        finishMeal(ctx, r, h);
        return;
      }
      stall.queue.push(r.id);
      m.stall = stall.id;
      m.phase = 'queue';
      r.action = 'queue';
      ctx.emit({
        type: 'queue_join',
        resident: r.id,
        stall: stall.id,
        position: stall.queue.length - 1,
      });
      goTo(
        ctx,
        r,
        stall.queueSpots[Math.min(stall.queue.length - 1, stall.queueSpots.length - 1)]!,
      );
      return;
    }
    case 'wait_stall': {
      if (h.stalls.some((s) => s.open)) m.phase = 'choose_stall';
      else if (tick >= m.until) {
        ctx.emit({ type: 'meal_skipped', resident: r.id });
        finishMeal(ctx, r, h);
      }
      return;
    }
    case 'queue': {
      const stall = h.stalls.find((s) => s.id === m.stall);
      const pos = stall ? stall.queue.indexOf(r.id) : -1;
      if (!stall || pos < 0) {
        m.phase = 'choose_stall';
        return;
      }
      if (!stall.open && tick - stall.closedSince > ticksFor(CLOSED_QUEUE_MINUTES)) {
        stall.queue.splice(pos, 1);
        m.phase = 'choose_stall';
        return;
      }
      const target = stall.queueSpots[Math.min(pos, stall.queueSpots.length - 1)]!;
      r.action = 'queue';
      if (r.spot !== target) goTo(ctx, r, target);
      else r.facing = 'up';
      return;
    }
    case 'ordering':
      r.action = 'order';
      return;
    case 'served': {
      r.carrying = 'tray';
      let s = seat(h, m.chopedSeat);
      if (s && (s.occupant || (s.reservedBy && s.reservedBy !== r.id))) s = undefined;
      s ??= findSeat(ctx, r, h, m) ?? undefined;
      if (s) {
        s.reservedBy = r.id;
        m.seat = s.spot;
        m.phase = 'to_seat';
        r.action = 'walk';
        goTo(ctx, r, s.spot);
        return;
      }
      m.tries++;
      if (m.tries >= SEAT_TRIES) {
        ctx.emit({ type: 'takeaway', resident: r.id });
        r.carrying = 'takeaway';
        finishMeal(ctx, r, h);
        return;
      }
      m.phase = 'seat_wait';
      m.until = tick + ticksFor(SEAT_RETRY_MINUTES);
      r.action = 'wait';
      goTo(ctx, r, h.waitSpot);
      return;
    }
    case 'seat_wait':
      if (tick >= m.until) m.phase = 'served';
      return;
    case 'to_seat': {
      const s = seat(h, m.seat);
      if (!s) {
        m.phase = 'served';
        return;
      }
      s.occupant = r.id;
      s.reservedBy = null;
      s.chopedBy = null;
      m.chopedSeat = null;
      r.seated = true;
      r.action = 'eat';
      r.facing = spots.get(s.spot)?.facing ?? 'down';
      m.until = tick + ticksFor(ctx.rng.range(h.eatingMinutes[0], h.eatingMinutes[1]));
      m.phase = 'eat';
      ctx.emit({ type: 'seated', resident: r.id, seat: s.spot });
      return;
    }
    case 'eat': {
      if (tick < m.until) return;
      const s = seat(h, m.seat);
      if (s) s.occupant = null;
      m.seat = null;
      r.seated = false;
      ctx.emit({ type: 'meal_eaten', resident: r.id });
      m.phase = 'to_tray';
      r.action = 'walk';
      goTo(ctx, r, h.trayReturn);
      return;
    }
    case 'to_tray':
      ctx.emit({ type: 'tray_returned', resident: r.id });
      r.carrying = null;
      finishMeal(ctx, r, h);
      return;
  }
}
