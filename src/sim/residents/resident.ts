// A resident's live state in the sim. Everything here is plain data (no class instances),
// so the whole city state can be inspected, logged or serialised.
import type { Activity } from '../../shared/ids';
import type { Resident } from '../../shared/types';
import { TICKS_PER_REAL_SECOND } from '../clock';
import type { Mover } from '../nav/movement';
import type { Route } from '../transit/routing';

/** What the renderer should show the resident doing. */
export type Action = Activity | 'walk' | 'queue' | 'order' | 'eat' | 'wait';

export type Step =
  | { kind: 'walk'; spot: string }
  | { kind: 'ride'; to: string }
  | {
      kind: 'act';
      activity: Activity;
      spot: string;
      /** jog/stroll loop through these spots. */
      route: string[] | null;
      routeIdx: number;
      /** stroll: linger at a route spot until this tick. */
      pauseUntil: number;
    }
  | { kind: 'meal'; chope: boolean; stall: string | null };

export interface RideState {
  route: Route;
  departTick: number;
  arriveTick: number;
  toDistrict: string;
}

export type MealPhase =
  | 'start'
  | 'chope_walk'
  | 'choose_stall'
  | 'wait_stall'
  | 'queue'
  | 'ordering'
  | 'served'
  | 'to_seat'
  | 'seat_wait'
  | 'eat'
  | 'to_tray';

export interface MealState {
  phase: MealPhase;
  stall: string | null;
  /** Seat being walked to or sat on. */
  seat: string | null;
  /** Seat this resident placed a tissue packet on. */
  chopedSeat: string | null;
  until: number;
  tries: number;
  /** Choped seats already passed over (logged once each). */
  respected: string[];
}

export interface ResidentState extends Mover {
  id: string;
  /** null while riding the MRT. */
  district: string | null;
  /** Spot the resident is standing at; null while walking. */
  spot: string | null;
  /** Spot the current walk is heading to. */
  goal: string | null;
  /** Normal walking speed (speed changes while jogging). */
  baseSpeed: number;
  hidden: boolean;
  action: Action;
  seated: boolean;
  carrying: 'tray' | 'takeaway' | null;
  /** Schedule entry currently being carried out. */
  entryKey: string;
  /** Entry whose one-off task (a meal) is already done. */
  doneKey: string | null;
  plan: Step[];
  ride: RideState | null;
  meal: MealState | null;
  shelter: { spot: string } | null;
  talking: boolean;
  talkSince: number;
  lastChatTick: number;
}

/** Walking speed: 2.5 tiles per real second at 1×. */
export const WALK_TILES_PER_SECOND = 2.5;
export const JOG_FACTOR = 1.8;

export function speedFor(r: Resident): number {
  const base = WALK_TILES_PER_SECOND / TICKS_PER_REAL_SECOND;
  if (r.age >= 65) return base * 0.8;
  if (r.age <= 12) return base * 1.1;
  return base;
}
