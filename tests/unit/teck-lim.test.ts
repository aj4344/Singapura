import { describe, expect, it } from 'vitest';
import { ICON_KEYS } from '../../src/art/sprites/icons';
import { parseContent, reachableCards } from '../../src/shared/content';
import { toSimContent } from '../../src/shared/types';
import { createSim, findPath, NavGrid, TICKS_PER_DAY, type SimEvent } from '../../src/sim';
import { loadRawContent } from '../../tools/lib/load-content';

const { bundle, maps } = parseContent(loadRawContent({ maps: true }), { iconKeys: ICON_KEYS });
const content = bundle!;
const district = content.districts.teck_lim!;

describe('Teck Lim map', () => {
  it('exists', () => {
    expect(maps.teck_lim).toBeDefined();
  });

  it('lets a walker reach every spot from the station exit', () => {
    const grid = NavGrid.fromTiled(maps.teck_lim!);
    const from = district.spots.find((s) => s.id === district.meta.spawn)!;
    const cut = district.spots.filter((s) => !findPath(grid, from, s)).map((s) => s.id);
    expect(cut).toEqual([]);
  });

  it('opens the way straight up from the station exit', () => {
    const grid = NavGrid.fromTiled(maps.teck_lim!);
    const from = district.spots.find((s) => s.id === district.meta.spawn)!;
    const blockedAt = [];
    for (let y = from.y; y >= 24; y--) if (!grid.walkable(from.x, y)) blockedAt.push(y);
    expect(blockedAt).toEqual([]);
  });

  it('has all 8 cards, each reachable through dialogue', () => {
    const own = content.cards.filter((c) => c.district === 'teck_lim');
    expect(own).toHaveLength(8);
    const reachable = reachableCards(content);
    expect(own.filter((c) => !reachable.has(c.id))).toEqual([]);
  });
});

describe('a day in Teck Lim with the district on screen', () => {
  function runDay(seed: string) {
    const sim = createSim(seed, toSimContent(content));
    sim.commands.attachGrid('teck_lim', NavGrid.fromTiled(maps.teck_lim!));
    sim.commands.setActiveDistrict('teck_lim');
    const straightLine = new Set<string>();
    let lunchPeak = 0;
    for (let i = 0; i < TICKS_PER_DAY; i++) {
      sim.step();
      // An abstract move in the visible district means pathfinding failed: walking through walls.
      for (const r of Object.values(sim.state.residents))
        if (r.district === 'teck_lim' && r.move?.mode === 'abstract')
          straightLine.add(`${r.id} -> ${r.goal}`);
      if (sim.state.minute >= 12 * 60 && sim.state.minute < 14 * 60) {
        const seated = sim.state.hawkers.teck_lim!.seats.filter((seat) => seat.occupant).length;
        lunchPeak = Math.max(lunchPeak, seated);
      }
    }
    const count = (type: SimEvent['type']) => sim.events.filter((e) => e.type === type).length;
    return { count, straightLine, lunchPeak, sim };
  }

  const day = runDay('teck-lim');

  it('never walks anyone through a wall', () => {
    expect([...day.straightLine]).toEqual([]);
  });

  it('serves meals, chopes seats and returns trays', () => {
    // day 0 is a Friday: every meal on the weekday schedules is eaten at a table
    const scheduled = content.residents
      .flatMap((r) => r.schedule.weekday)
      .filter((e) => e.activity === 'meal').length;
    expect(scheduled).toBeGreaterThan(0);
    expect(day.count('meal_eaten')).toBe(scheduled);
    expect(day.count('chope')).toBeGreaterThanOrEqual(5);
    expect(day.count('tray_returned')).toBe(day.count('meal_eaten'));
    expect(day.count('meal_skipped')).toBe(0);
  });

  it('fills the tables at lunch', () => {
    expect(day.lunchPeak).toBeGreaterThanOrEqual(5);
  });

  it('has residents chatting and riding the MRT', () => {
    expect(day.count('chatter')).toBeGreaterThan(0);
    expect(day.count('depart')).toBeGreaterThanOrEqual(6);
  });
});
