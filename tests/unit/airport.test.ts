// The arrival hall: the map can be walked, and the greeter is where the game says she is.
import { describe, expect, it } from 'vitest';
import { reachable } from '../../src/game/input/player';
import { parseContent } from '../../src/shared/content';
import { toSimContent } from '../../src/shared/types';
import { createSim, NavGrid } from '../../src/sim';
import { TICKS_PER_DAY, TICKS_PER_MINUTE } from '../../src/sim/clock';
import { loadRawContent } from '../../tools/lib/load-content';
import { changiAirport } from '../../tools/maps/changi_airport';

const ID = 'changi_airport';
const raw = loadRawContent({ maps: true });
const { bundle, maps } = parseContent(raw);
const grid = NavGrid.fromTiled(maps[ID]!);
const { spots, meta } = bundle!.districts[ID]!;
const spot = (id: string) => spots.find((s) => s.id === id)!;

describe('Changi Airport map', () => {
  it('is up to date with its generator (npm run maps)', () => {
    const fresh = changiAirport();
    expect(JSON.parse(JSON.stringify(fresh.map))).toEqual(raw.districts[ID]!.map);
    expect(fresh.spots).toEqual(raw.districts[ID]!.spots);
  });

  it('lets anyone walk from the arrival gate to every spot, the station included', () => {
    const open = new Set(reachable(grid, spot(meta.intro!.start)).map((p) => `${p.x},${p.y}`));
    expect(spots.filter((s) => !open.has(`${s.x},${s.y}`)).map((s) => s.id)).toEqual([]);
  });

  it('has no squeezes on the way to the train: every tile walked has room beside it', () => {
    // Walk only where two tiles side by side are open, as the arrow keys need some slack.
    const roomy = new NavGrid(
      grid.w,
      grid.h,
      Array.from({ length: grid.w * grid.h }, (_, i) => {
        const [x, y] = [i % grid.w, Math.floor(i / grid.w)];
        const ok = grid.walkable(x, y) && (grid.walkable(x - 1, y) || grid.walkable(x + 1, y));
        return ok ? 0 : 1;
      }),
    );
    const from = reachable(roomy, spot(meta.intro!.start));
    const { x, y } = spot(meta.spawn);
    expect(from.some((p) => p.x === x && p.y === y)).toBe(true);
    // ...and the glass wall is solid.
    for (let i = 0; i < grid.w; i++) expect(grid.walkable(i, 4)).toBe(false);
  });

  it('puts the greeter in front of a new player', () => {
    const sim = createSim('first-day', toSimContent(bundle!));
    const greeter = sim.state.residents[meta.intro!.greeter]!;
    const start = spot(meta.intro!.start);
    expect(greeter.district).toBe(ID);
    expect(greeter.hidden).toBe(false);
    expect(Math.hypot(greeter.x - start.x, greeter.y - start.y)).toBeLessThan(8);
    // ...and the guide is next to the station when the first train arrives.
    sim.run(5 * TICKS_PER_MINUTE);
    const guide = sim.state.residents[meta.intro!.guide]!;
    const next = bundle!.districts[meta.intro!.nextDistrict]!;
    const exit = next.spots.find((s) => s.id === next.meta.spawn)!;
    expect(guide.district).toBe(next.meta.id);
    expect(Math.hypot(guide.x - exit.x, guide.y - exit.y)).toBeLessThan(6);
  });

  it('keeps people on the floor, and nobody shelters from the rain indoors', () => {
    const sim = createSim('hall', toSimContent(bundle!));
    sim.commands.attachGrid(ID, grid);
    sim.commands.setActiveDistrict(ID);
    sim.commands.forceWeather('rain');
    const sheltering: string[] = [];
    sim.onEvent((e) => e.type === 'shelter_start' && e.district === ID && sheltering.push(e.type));
    let visits = 0;
    for (let i = 0; i < 2 * TICKS_PER_DAY; i++) {
      sim.step();
      for (const r of Object.values(sim.state.residents)) {
        if (r.district !== ID || r.hidden) continue;
        visits++;
        if (!grid.walkableAt(r.x, r.y)) throw new Error(`${r.id} left the floor`);
      }
    }
    expect(visits).toBeGreaterThan(0);
    expect(sheltering).toEqual([]);
  });
});
