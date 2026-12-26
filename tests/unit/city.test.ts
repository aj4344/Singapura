// The whole city: the cast and cards Phase 1 asks for, walkable places and reachable teachers.
import { describe, expect, it } from 'vitest';
import { ICON_KEYS } from '../../src/art/sprites/icons';
import { parseContent } from '../../src/shared/content';
import { toSimContent } from '../../src/shared/types';
import { createSim, findPath, NavGrid, TICKS_PER_DAY, TICKS_PER_MINUTE } from '../../src/sim';
import { loadRawContent } from '../../tools/lib/load-content';

const parsed = parseContent(loadRawContent({ maps: true }), { iconKeys: ICON_KEYS });
const content = parsed.bundle!;
const districtIds = Object.keys(content.districts).sort();

describe('the Phase 1 city', () => {
  it('has 30 residents with an even spread of skin tones, and 25 cards', () => {
    expect(content.residents).toHaveLength(30);
    for (const tone of [1, 2, 3])
      expect(content.residents.filter((r) => r.spriteVariant.skin === tone)).toHaveLength(10);
    expect(content.cards).toHaveLength(25);
  });

  it('has at least ten residents who travel between districts', () => {
    const commuters = content.residents.filter((r) => {
      const all = [...r.schedule.weekday, ...r.schedule.weekend];
      return new Set(all.map((e) => e.district)).size > 1;
    });
    expect(commuters.length).toBeGreaterThanOrEqual(10);
  });

  it.each(districtIds)('%s: has a map, and everywhere residents go can be walked to', (id) => {
    const map = parsed.maps[id];
    expect(map, `${id} has no map.json`).toBeDefined();
    const grid = NavGrid.fromTiled(map!);
    const district = content.districts[id]!;
    const station = district.spots.find((s) => s.id === district.meta.stationSpot)!;
    const cutOff = district.spots.filter(
      (s) => (s.x !== station.x || s.y !== station.y) && !findPath(grid, station, s),
    );
    expect(cutOff.map((s) => s.id)).toEqual([]);
  });

  /** Everyone whose dialogue can unlock a card. */
  const teachers = (card: string) =>
    content.residents.filter((r) =>
      Object.values(content.dialogues[r.dialogueId]!.nodes).some((n) => n.unlock === card),
    );

  // Day 0 is a Friday, day 1 a Saturday.
  it.each([0, 1])('on day %i every card can be learned for three daytime hours', (day) => {
    const sim = createSim('teachers', toSimContent(content), {
      logEvents: false,
      startTick: day * TICKS_PER_DAY + 7 * 60 * TICKS_PER_MINUTE,
    });
    const minutesOut = new Map<string, number>();
    for (let m = 0; m < 13 * 60; m++) {
      sim.run(TICKS_PER_MINUTE);
      for (const c of content.cards) {
        const out = teachers(c.id).some((t) => {
          const r = sim.state.residents[t.id]!;
          return r.district !== null && !r.hidden;
        });
        if (out) minutesOut.set(c.id, (minutesOut.get(c.id) ?? 0) + 1);
      }
    }
    const scarce = content.cards.filter((c) => (minutesOut.get(c.id) ?? 0) < 180);
    expect(scarce.map((c) => c.id)).toEqual([]);
  });
});
