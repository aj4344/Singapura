// The golden district on its real map: everything can be reached, and the hawker centre is alive.
import { describe, expect, it } from 'vitest';
import { playerGrid, reachable, talkDistance } from '../../src/game/input/player';
import { TALK_RANGE } from '../../src/game/constants';
import { parseContent } from '../../src/shared/content';
import { toSimContent } from '../../src/shared/types';
import { createSim, NavGrid } from '../../src/sim';
import { TICKS_PER_DAY, TICKS_PER_MINUTE } from '../../src/sim/clock';
import { loadRawContent } from '../../tools/lib/load-content';
import { teckLim } from '../../tools/maps/teck_lim';

const raw = loadRawContent({ maps: true });
const { bundle, maps } = parseContent(raw);
const map = maps.teck_lim!;
const grid = NavGrid.fromTiled(map);
const { spots, meta } = bundle!.districts.teck_lim!;
const spawn = spots.find((s) => s.id === meta.spawn)!;
const cooks = spots.filter((s) => s.kind === 'stall');

describe('Teck Lim map', () => {
  it('is up to date with its generator (npm run maps)', () => {
    const fresh = teckLim();
    expect(JSON.parse(JSON.stringify(fresh.map))).toEqual(raw.districts.teck_lim!.map);
    expect(fresh.spots).toEqual(raw.districts.teck_lim!.spots);
  });

  it('lets residents walk from the station to every spot', () => {
    const open = new Set(reachable(grid, spawn).map((p) => `${p.x},${p.y}`));
    expect(spots.filter((s) => !open.has(`${s.x},${s.y}`)).map((s) => s.id)).toEqual([]);
  });

  it('lets the player get close enough to talk to someone at any spot', () => {
    const tiles = reachable(playerGrid(grid, cooks), spawn);
    const far = spots.filter(
      (s) => !tiles.some((p) => talkDistance(p, s, s.kind === 'stall') <= TALK_RANGE),
    );
    expect(far.map((s) => s.id)).toEqual([]);
  });
});

describe('Teck Lim over three days, on screen', () => {
  const sim = createSim('teck-lim', toSimContent(bundle!));
  sim.commands.attachGrid('teck_lim', grid);
  sim.commands.setActiveDistrict('teck_lim');
  let longestQueue = 0;
  const offGrid = new Set<string>();
  const cutThrough = new Set<string>();
  const closedAt = new Set<number>();
  const crowded = new Map<string, number>();
  const seen = new Map<string, Set<string>>();
  for (let t = 0; t < 3 * TICKS_PER_DAY; t++) {
    sim.step();
    if (t % TICKS_PER_MINUTE !== 0) continue;
    const at = new Map<string, number>();
    for (const r of Object.values(sim.state.residents)) {
      if (r.district !== 'teck_lim' || r.hidden) continue;
      if (!grid.walkableAt(r.x, r.y)) offGrid.add(r.id);
      if (r.move?.mode === 'abstract') cutThrough.add(r.id);
      if (r.spot && !r.move) at.set(r.spot, (at.get(r.spot) ?? 0) + 1);
      if (!seen.has(r.id)) seen.set(r.id, new Set());
      seen.get(r.id)!.add(r.action);
    }
    for (const [spot, n] of at) if (n > 1) crowded.set(spot, (crowded.get(spot) ?? 0) + 1);
    const { minute } = sim.state;
    const { stalls } = sim.state.hawkers.teck_lim!;
    if (minute >= 7 * 60 && minute <= 20 * 60 && !stalls.some((s) => s.open)) closedAt.add(minute);
    for (const s of stalls) longestQueue = Math.max(longestQueue, s.queue.length);
  }
  const { summary } = sim.state;

  it('keeps everyone on the ground, walking around things', () => {
    expect([...offGrid]).toEqual([]);
    expect([...cutThrough]).toEqual([]);
  });

  it('nobody stands inside someone else for more than a few minutes', () => {
    expect([...crowded].filter(([, minutes]) => minutes > 8)).toEqual([]);
  });

  it('has a real lunch queue, chope, respect for it, and every tray returned', () => {
    expect(longestQueue).toBeGreaterThanOrEqual(3);
    expect(summary.chopes).toBeGreaterThan(5);
    expect(summary.chopesRespected).toBeGreaterThan(0);
    expect(summary.chopesIgnored).toBe(0);
    expect(summary.mealsEaten).toBeGreaterThan(50);
    expect(summary.traysReturned).toBe(summary.mealsEaten);
    expect(summary.mealsSkipped).toBe(0);
  });

  it('every resident can be met in Teck Lim', () => {
    expect([...seen.keys()].sort()).toEqual(sim.world.residentIds);
  });

  it('always has at least one stall open between breakfast and supper', () => {
    expect([...closedAt]).toEqual([]);
  });

  it('uses the rain shelters and the ambient chatter', () => {
    expect(summary.storms).toBeGreaterThan(0);
    expect(summary.rainShelters).toBeGreaterThan(0);
    expect(summary.chatters).toBeGreaterThan(20);
  });
});
