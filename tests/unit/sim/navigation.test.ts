import { describe, expect, it } from 'vitest';
import { NavGrid } from '../../../src/sim/nav/grid';
import { demote, promote, startMove, updateMove, type Mover } from '../../../src/sim/nav/movement';
import { findPath, lineOfSight, pathLength, smoothPath } from '../../../src/sim/nav/pathfind';
import { MrtModel } from '../../../src/sim/transit/mrt';
import { findRoute } from '../../../src/sim/transit/routing';
import { MRT } from '../fixtures/sim-fixture';

describe('MRT routing', () => {
  const mrt = new MrtModel(MRT);

  it('rides a single line without transfers', () => {
    const r = findRoute(mrt, 'changi_airport', 'bugis')!;
    expect(r.legs).toEqual([{ line: 'ew', stops: ['changi_airport', 'teck_lim', 'bugis'] }]);
    expect(r.transfers).toEqual([]);
  });

  it('transfers at City Hall from green to red (Teck Lim → Marina Bay)', () => {
    const r = findRoute(mrt, 'teck_lim', 'marina_bay')!;
    expect(r.legs.map((l) => l.line)).toEqual(['ew', 'ns']);
    expect(r.transfers).toEqual(['city_hall']);
    expect(r.legs[1]!.stops).toEqual(['city_hall', 'marina_bay']);
  });

  it('transfers at Dhoby Ghaut between red and purple (Orchard → Little India)', () => {
    const r = findRoute(mrt, 'orchard', 'little_india')!;
    expect(r.legs.map((l) => l.line)).toEqual(['ns', 'ne']);
    expect(r.transfers).toEqual(['dhoby_ghaut']);
  });

  it('transfers twice when needed (Changi Airport → Chinatown)', () => {
    const r = findRoute(mrt, 'changi_airport', 'chinatown')!;
    expect(r.legs.map((l) => l.line)).toEqual(['ew', 'ns', 'ne']);
    expect(r.transfers).toEqual(['city_hall', 'dhoby_ghaut']);
    const t = MRT.timing;
    const stops = r.legs.reduce((n, l) => n + l.stops.length - 1, 0);
    expect(r.minutes).toBe(t.waitMinutes + stops * t.minutesPerStop + 2 * t.transferMinutes);
  });

  it('reaches every station from every station', () => {
    for (const a of MRT.stations)
      for (const b of MRT.stations)
        expect(findRoute(mrt, a.id, b.id), `${a.id}->${b.id}`).not.toBeNull();
  });
});

describe('tile pathfinding', () => {
  const grid = NavGrid.fromRows([
    '..........',
    '.########.',
    '.#......#.',
    '.#.####.#.',
    '.#.#..#.#.',
    '...#..#...',
    '####..####',
    '..........',
  ]);

  it('finds a route that avoids walls', () => {
    const path = findPath(grid, { x: 0, y: 7 }, { x: 4, y: 4 })!;
    expect(path).not.toBeNull();
    expect(path[0]).toEqual({ x: 0, y: 7 });
    expect(path[path.length - 1]).toEqual({ x: 4, y: 4 });
    for (const p of path) expect(grid.walkable(p.x, p.y)).toBe(true);
  });

  it('never cuts across a blocked corner', () => {
    const corners = NavGrid.fromRows(['......', '.#..#.', '..##..', '.#..#.', '......']);
    const path = findPath(corners, { x: 0, y: 0 }, { x: 5, y: 4 })!;
    expect(path).not.toBeNull();
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]!;
      const b = path[i]!;
      if (a.x !== b.x && a.y !== b.y) {
        expect(corners.walkable(b.x, a.y) && corners.walkable(a.x, b.y)).toBe(true);
      }
    }
  });

  it('returns null when the goal is unreachable or blocked', () => {
    const boxed = NavGrid.fromRows(['.....', '.###.', '.#.#.', '.###.', '.....']);
    expect(findPath(boxed, { x: 0, y: 0 }, { x: 2, y: 2 })).toBeNull();
    expect(findPath(boxed, { x: 0, y: 0 }, { x: 1, y: 1 })).toBeNull();
  });

  it('smooths paths without crossing walls', () => {
    const open = NavGrid.fromRows(['..........', '..........', '..........']);
    const raw = findPath(open, { x: 0, y: 0 }, { x: 9, y: 2 })!;
    const smooth = smoothPath(open, raw);
    expect(smooth.length).toBeLessThanOrEqual(raw.length);
    expect(smooth.length).toBe(2);
    const walled = findPath(grid, { x: 0, y: 7 }, { x: 4, y: 4 })!;
    const s2 = smoothPath(grid, walled);
    for (let i = 1; i < s2.length; i++) expect(lineOfSight(grid, s2[i - 1]!, s2[i]!)).toBe(true);
    expect(pathLength(s2)).toBeLessThanOrEqual(pathLength(walled) + 1e-9);
  });

  it('finds the nearest walkable tile', () => {
    expect(grid.nearestWalkable(2, 1)).not.toBeNull();
    const n = grid.nearestWalkable(2, 1)!;
    expect(grid.walkable(n.x, n.y)).toBe(true);
  });
});

describe('movement levels of detail', () => {
  const grid = NavGrid.fromRows(['..........', '..........', '..........']);
  const mover = (): Mover => ({ x: 0, y: 0, facing: 'down', speed: 0.5, move: null });

  it('walks a tile path at the given speed', () => {
    const m = mover();
    startMove(m, { x: 9, y: 0 }, grid, 0);
    expect(m.move?.mode).toBe('tile');
    let t = 0;
    while (!updateMove(m, ++t));
    expect(t).toBe(18);
    expect([m.x, m.y]).toEqual([9, 0]);
    expect(m.facing).toBe('right');
  });

  it('interpolates abstract walks over a travel time', () => {
    const m = mover();
    startMove(m, { x: 9, y: 0 }, null, 0);
    expect(m.move?.mode).toBe('abstract');
    const end = m.move!.endTick;
    updateMove(m, end / 2);
    expect(m.x).toBeCloseTo(4.5, 5);
    expect(updateMove(m, end)).toBe(true);
    expect(m.x).toBe(9);
  });

  it('promotes and demotes without teleporting', () => {
    const m = mover();
    startMove(m, { x: 9, y: 2 }, null, 0);
    updateMove(m, 5);
    const before = { x: m.x, y: m.y };
    promote(m, grid, 5);
    expect(m.move?.mode).toBe('tile');
    expect(Math.hypot(m.x - before.x, m.y - before.y)).toBeLessThan(1);
    updateMove(m, 6);
    const mid = { x: m.x, y: m.y };
    demote(m, 6);
    expect(m.move?.mode).toBe('abstract');
    expect([m.x, m.y]).toEqual([mid.x, mid.y]);
    let t = 6;
    while (!updateMove(m, ++t));
    expect([m.x, m.y]).toEqual([9, 2]);
  });
});
