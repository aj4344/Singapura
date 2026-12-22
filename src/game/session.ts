// One play-through: the sim, the fixed-step accumulator that drives it from real time, and the
// player's progress (cards and people met). No Phaser here.
import type { DialogueContext } from '../dialogue/conditions';
import type { ContentBundle } from '../shared/types';
import { toSimContent } from '../shared/types';
import { createSim, type Sim } from '../sim';
import type { Onboarding } from './onboarding';
import { isWeekend, TICKS_PER_REAL_SECOND, timeOfDay } from '../sim/clock';

/** Longest slice of real time simulated in one frame (a background tab must not fast-forward). */
const MAX_FRAME_SECONDS = 0.25;
/** A jump longer than this between ticks (tiles) is a teleport: do not slide across the map. */
const TELEPORT = 1.5;

export class GameSession {
  readonly sim: Sim;
  readonly cards = new Set<string>();
  readonly met = new Set<string>();
  /** Time stands still while the player reads (dialogue, Culture Book). */
  paused = false;
  speed = 1;
  /** Needed to board a train. Handed over at the airport. */
  transportCard = false;
  /** Set for new players only. */
  onboarding: Onboarding | null = null;
  /** The city waits (airport arrival): people stay put, but the player can walk around. */
  holdTime = false;
  private acc = 0;
  private readonly prev = new Map<string, { x: number; y: number; district: string | null }>();
  private readonly cardListeners = new Set<(cardId: string) => void>();

  constructor(
    readonly content: ContentBundle,
    readonly seed: string,
    startTick?: number,
  ) {
    this.sim = createSim(seed, toSimContent(content), {
      logEvents: false,
      ...(startTick !== undefined ? { startTick } : {}),
    });
  }

  /** Advance by real seconds. Returns the number of sim ticks run. */
  update(seconds: number): number {
    if (this.paused || this.holdTime) return 0;
    this.acc += Math.min(seconds, MAX_FRAME_SECONDS) * TICKS_PER_REAL_SECOND * this.speed;
    const ticks = Math.floor(this.acc);
    this.acc -= ticks;
    for (let i = 0; i < ticks; i++) {
      if (i === ticks - 1) this.snapshot();
      this.sim.step();
    }
    return ticks;
  }

  /** The player is on a train: no district is on screen while the city moves on. */
  boardTrain(): void {
    this.holdTime = false;
    this.paused = false;
    this.acc = 0;
    this.sim.commands.setActiveDistrict(null);
  }

  /** Let the city run ahead, e.g. for the length of a train ride. */
  fastForward(ticks: number): void {
    this.sim.run(ticks);
    this.prev.clear();
  }

  /** Where to draw a resident: interpolated between the last two ticks. */
  position(id: string): { x: number; y: number } {
    const r = this.sim.state.residents[id]!;
    const p = this.prev.get(id);
    if (!p || p.district !== r.district || Math.hypot(r.x - p.x, r.y - p.y) > TELEPORT)
      return { x: r.x, y: r.y };
    return { x: p.x + (r.x - p.x) * this.acc, y: p.y + (r.y - p.y) * this.acc };
  }

  unlock(cardId: string): boolean {
    if (this.cards.has(cardId)) return false;
    this.cards.add(cardId);
    for (const l of this.cardListeners) l(cardId);
    return true;
  }

  onCard(fn: (cardId: string) => void): () => void {
    this.cardListeners.add(fn);
    return () => this.cardListeners.delete(fn);
  }

  dialogueContext(district: string, met: boolean): DialogueContext {
    const { state } = this.sim;
    return {
      time: timeOfDay(state.minute),
      weather: state.weather,
      district,
      weekend: isWeekend(state.day),
      cards: this.cards,
      met,
    };
  }

  private snapshot(): void {
    for (const r of Object.values(this.sim.state.residents))
      this.prev.set(r.id, { x: r.x, y: r.y, district: r.district });
  }
}
