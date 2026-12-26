// One play session: the running sim for the city, the district on screen, and the player's
// progress. No Phaser here; scenes read it and send commands. (Saving arrives in M5.)
import type { ContentBundle, TiledMap } from '../shared/types';
import { toSimContent } from '../shared/types';
import { createSim, NavGrid, TICKS_PER_REAL_SECOND, type Sim } from '../sim';
import { loadMap } from './content';

const STEP = 1 / TICKS_PER_REAL_SECOND;

export class Session {
  readonly cards = new Set<string>();
  /** Residents the player has talked to. */
  readonly met = new Set<string>();
  paused = false;
  /** Positions before the latest sim step, for smooth rendering between steps. */
  readonly previous = new Map<string, { x: number; y: number }>();
  private accumulator = 0;

  private constructor(
    readonly content: ContentBundle,
    readonly sim: Sim,
    readonly district: string,
    readonly map: TiledMap,
    readonly grid: NavGrid,
  ) {}

  static async start(content: ContentBundle, district: string, seed: string): Promise<Session> {
    const map = await loadMap(district);
    const grid = NavGrid.fromTiled(map);
    const sim = createSim(seed, toSimContent(content), { logEvents: false });
    sim.commands.attachGrid(district, grid);
    sim.commands.setActiveDistrict(district);
    return new Session(content, sim, district, map, grid);
  }

  update(dt: number): void {
    if (this.paused) return;
    // A long gap (hidden tab) must not make the city jump.
    this.accumulator += Math.min(dt, 0.25);
    while (this.accumulator >= STEP) {
      for (const r of Object.values(this.sim.state.residents))
        this.previous.set(r.id, { x: r.x, y: r.y });
      this.sim.step();
      this.accumulator -= STEP;
    }
  }

  /** How far we are between the previous sim step and the next one, 0..1. */
  get alpha(): number {
    return this.accumulator / STEP;
  }
}
