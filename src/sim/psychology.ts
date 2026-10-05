// THE PSYCHOLOGY HOOK (placeholder). Owned by the psychology team: see
// docs/PSYCHOLOGY_PLACEHOLDER.md. Every personality-relevant choice in the sim calls decide().
// For Phase 1 it returns the default behaviour the schedule asked for, unchanged.
// Change only the interface here; never invent a model.
import type { WeatherKind } from '../shared/ids';
import type { PsychologyEntry, Resident } from '../shared/types';
import type { Rng } from './rng';

/** Who is deciding: their public profile and their (currently empty) psychology entry. */
export interface PsychProfile {
  resident: Resident;
  psychology: PsychologyEntry | undefined;
}

/**
 * A choice the sim needs made. `defaultChoice` is what the resident's schedule and the
 * situation imply when personality plays no part.
 */
export type Situation =
  | { kind: 'chopeSeat'; seat: string; defaultChoice: boolean }
  | { kind: 'respectChope'; seat: string; owner: string; defaultChoice: boolean }
  | { kind: 'joinQueue'; stall: string; queueLength: number; defaultChoice: boolean }
  | { kind: 'startChatter'; partner: string; defaultChoice: boolean }
  | { kind: 'seekShelter'; weather: WeatherKind; defaultChoice: boolean };

export interface Decision {
  choice: boolean;
  /** Where the choice came from. A real model would return 'model'. */
  source: 'default' | 'model';
}

export function decide(profile: PsychProfile, situation: Situation, rng: Rng): Decision {
  // Placeholder: no personality model yet. Keep the rng parameter so a future model can use
  // seeded randomness without changing any call site.
  void profile;
  void rng;
  return { choice: situation.defaultChoice, source: 'default' };
}
