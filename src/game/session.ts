// One play session: the running sim for the city, the district on screen, and the player's
// progress. No Phaser here; scenes read it and send commands.
import type { ContentBundle, TiledMap } from '../shared/types';
import { toSimContent } from '../shared/types';
import type { Facing } from '../shared/ids';
import type { LeadOptions } from './guide';
import { minutesUntilMorning } from './night';
import {
  createSim,
  findRoute,
  MrtModel,
  NavGrid,
  TICKS_PER_MINUTE,
  TICKS_PER_REAL_SECOND,
  type Route,
  type Sim,
} from '../sim';
import { isWeekend, timeOfDay } from '../sim/clock';
import { loadMap } from './content';

const STEP = 1 / TICKS_PER_REAL_SECOND;

export interface PlayerSpot {
  x: number;
  y: number;
  facing: Facing;
}

export interface SessionOptions {
  district: string;
  seed: string;
  /** Sim tick to resume from (a loaded save). */
  tick?: number;
  player?: PlayerSpot | null;
  cards?: readonly string[];
  met?: readonly string[];
  flags?: readonly string[];
}

export class Session {
  readonly cards: Set<string>;
  /** Residents the player has talked to. */
  readonly met: Set<string>;
  /** One-off things that have happened, e.g. "intro_done". */
  readonly flags: Set<string>;
  /** Where the player stands; null means "at the station exit". */
  player: PlayerSpot | null;
  paused = false;
  /** Sim speed multiplier (debug panel only). */
  speed = 1;
  /** Positions before the latest sim step, for smooth rendering between steps. */
  readonly previous = new Map<string, { x: number; y: number }>();
  private accumulator = 0;

  private constructor(
    readonly content: ContentBundle,
    readonly sim: Sim,
    readonly seed: string,
    public district: string,
    public map: TiledMap,
    public grid: NavGrid,
    opts: SessionOptions,
  ) {
    this.player = opts.player ?? null;
    this.cards = new Set(opts.cards);
    this.met = new Set(opts.met);
    this.flags = new Set(opts.flags);
  }

  static async start(content: ContentBundle, opts: SessionOptions): Promise<Session> {
    const map = await loadMap(opts.district);
    const grid = NavGrid.fromTiled(map);
    const sim = createSim(opts.seed, toSimContent(content), {
      logEvents: false,
      ...(opts.tick === undefined ? {} : { startTick: opts.tick }),
    });
    sim.commands.attachGrid(opts.district, grid);
    sim.commands.setActiveDistrict(opts.district);
    return new Session(content, sim, opts.seed, opts.district, map, grid, opts);
  }

  /** Still in the arrival hall on a new game. */
  get inIntro(): boolean {
    return !!this.content.districts[this.district]?.meta.intro && !this.flags.has('intro_done');
  }

  /** Run the city on to 06:30. The caller reloads the district view afterwards. */
  sleep(): void {
    const minutes = minutesUntilMorning(this.sim.state.minute);
    this.sim.commands.setActiveDistrict(null);
    this.sim.run(Math.round(minutes * TICKS_PER_MINUTE));
    this.sim.commands.setActiveDistrict(this.district);
    this.previous.clear();
    this.accumulator = 0;
  }

  /** What is true right now and where everyone is, for pointing the player at cards. */
  guide(): LeadOptions {
    const { day, minute, weather, residents } = this.sim.state;
    return {
      content: this.content,
      cards: this.cards,
      met: this.met,
      playerDistrict: this.district,
      now: { time: timeOfDay(minute), weather, weekend: isWeekend(day) },
      where: (id) => residents[id] ?? { district: null, hidden: true },
    };
  }

  /** The MRT route from the district on screen to another, or null if there is none. */
  routeTo(district: string): Route | null {
    const from = this.content.districts[this.district]?.meta.station;
    const to = this.content.districts[district]?.meta.station;
    if (district === this.district || !from || !to) return null;
    return findRoute(new MrtModel(this.content.mrt), from, to);
  }

  /** Ride there: the city runs on for the length of the trip, then the district loads. */
  async travelTo(district: string): Promise<Route | null> {
    const route = this.routeTo(district);
    if (!route) return null;
    const map = await loadMap(district);
    const grid = NavGrid.fromTiled(map);
    this.sim.commands.setActiveDistrict(null);
    this.sim.run(Math.round(route.minutes * TICKS_PER_MINUTE));
    this.sim.commands.attachGrid(district, grid);
    this.sim.commands.setActiveDistrict(district);
    this.district = district;
    this.map = map;
    this.grid = grid;
    this.player = null;
    this.previous.clear();
    this.accumulator = 0;
    return route;
  }

  update(dt: number): void {
    if (this.paused) return;
    // A long gap (hidden tab) must not make the city jump.
    this.accumulator += Math.min(dt, 0.25) * this.speed;
    while (this.accumulator >= STEP) {
      for (const r of Object.values(this.sim.state.residents))
        this.previous.set(r.id, { x: r.x, y: r.y });
      this.sim.step();
      this.accumulator -= STEP;
    }
  }

  /** Everything a save needs from this session. */
  snapshot() {
    return {
      seed: this.seed,
      tick: this.sim.state.tick,
      district: this.district,
      player: this.player,
      cards: [...this.cards],
      met: [...this.met],
      flags: [...this.flags],
    };
  }

  /** How far we are between the previous sim step and the next one, 0..1. */
  get alpha(): number {
    return this.accumulator / STEP;
  }
}
