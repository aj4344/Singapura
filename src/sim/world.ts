// The static world built from content: districts with their spots and shelters, the MRT,
// residents' profiles and parsed schedules. Collision grids attach lazily (only the visible
// district needs one).
import type { SpotKind } from '../shared/ids';
import type { District, PsychologyEntry, Resident, SimContent, Spot } from '../shared/types';
import type { NavGrid } from './nav/grid';
import { parseSchedule, type ParsedSchedule } from './residents/schedule';
import { MrtModel } from './transit/mrt';
import { findRoute, type Route } from './transit/routing';

export interface DistrictModel {
  id: string;
  meta: District;
  spots: Map<string, Spot>;
  shelters: Spot[];
  station: string;
  stationSpot: Spot;
  indoor: boolean;
  grid: NavGrid | null;
}

/** Spots people may linger or shelter at. Seats, queues and stalls are covered too, but in use. */
const REFUGE_KINDS: ReadonlySet<SpotKind> = new Set<SpotKind>(['shelter', 'bench', 'poi']);

export class World {
  readonly districts = new Map<string, DistrictModel>();
  readonly residents = new Map<string, Resident>();
  readonly schedules = new Map<string, ParsedSchedule>();
  readonly psychology = new Map<string, PsychologyEntry>();
  readonly chatterCounts: Readonly<Record<string, number>>;
  readonly mrt: MrtModel;
  /** Resident ids in a fixed order: every per-tick loop iterates this, for determinism. */
  readonly residentIds: string[];

  constructor(content: SimContent) {
    this.mrt = new MrtModel(content.mrt);
    for (const id of Object.keys(content.districts).sort()) {
      const d = content.districts[id]!;
      const spots = new Map(d.spots.map((s) => [s.id, s]));
      const stationSpot = spots.get(d.meta.stationSpot);
      if (!stationSpot) throw new Error(`district ${id} has no station spot`);
      this.districts.set(id, {
        id,
        meta: d.meta,
        spots,
        shelters: d.spots.filter((s) => s.shelter && REFUGE_KINDS.has(s.kind)),
        station: d.meta.station,
        stationSpot,
        indoor: d.meta.features.indoor === true,
        grid: null,
      });
    }
    for (const r of content.residents) {
      this.residents.set(r.id, r);
      this.schedules.set(r.id, parseSchedule(r));
    }
    for (const p of content.psychology) this.psychology.set(p.id, p);
    this.chatterCounts = content.chatterCounts;
    this.residentIds = [...this.residents.keys()].sort();
  }

  district(id: string): DistrictModel {
    const d = this.districts.get(id);
    if (!d) throw new Error(`unknown district ${id}`);
    return d;
  }

  spot(district: string, id: string): Spot {
    const s = this.district(district).spots.get(id);
    if (!s) throw new Error(`unknown spot ${district}/${id}`);
    return s;
  }

  /** Is this spot under cover (or the whole district indoors)? */
  isShelter(district: string, spotId: string | null): boolean {
    if (!spotId) return false;
    const d = this.district(district);
    return d.indoor || d.spots.get(spotId)?.shelter === true;
  }

  /**
   * Nearest free shelter spot by straight-line distance; ties broken by id. When every spot is
   * taken, people squeeze in together at the nearest one.
   */
  nearestShelter(
    district: string,
    x: number,
    y: number,
    taken: ReadonlySet<string> = new Set(),
  ): Spot | null {
    const all = this.district(district).shelters;
    const free = all.filter((s) => !taken.has(s.id));
    let best: Spot | null = null;
    let bestD = Infinity;
    for (const s of free.length > 0 ? free : all) {
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < bestD - 1e-9 || (Math.abs(d - bestD) < 1e-9 && best !== null && s.id < best.id)) {
        best = s;
        bestD = d;
      }
    }
    return best;
  }

  private readonly routes = new Map<string, Route | null>();

  /** Fastest MRT route between two stations (cached). */
  route(from: string, to: string): Route | null {
    const k = `${from}>${to}`;
    if (!this.routes.has(k)) this.routes.set(k, findRoute(this.mrt, from, to));
    return this.routes.get(k)!;
  }

  attachGrid(district: string, grid: NavGrid): void {
    this.district(district).grid = grid;
  }
}
