import { describe, expect, it } from 'vitest';
import { Player, approachTile } from '../../../src/game/player';
import { NavGrid } from '../../../src/sim/nav/grid';

const grid = NavGrid.fromRows(['.....', '.###.', '.....', '.....']);
const run = (p: Player, seconds: number, dx = 0, dy = 0) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) p.update(grid, 1 / 60, dx, dy);
};

describe('Player', () => {
  it('walks with the keys and faces the way it goes', () => {
    const p = new Player(0, 0);
    run(p, 0.5, 1, 0);
    expect(p.x).toBeGreaterThan(1.5);
    expect(p.facing).toBe('right');
    expect(p.moving).toBe(true);
    run(p, 0.1);
    expect(p.moving).toBe(false);
  });

  it('is stopped by walls and the map edge', () => {
    const p = new Player(2, 0);
    run(p, 2, 0, 1);
    expect(p.y).toBeLessThan(0.5);
    run(p, 3, -1, 0);
    expect(p.x).toBeGreaterThanOrEqual(-0.2);
  });

  it('walks around a wall to a tapped tile', () => {
    const p = new Player(2, 0);
    expect(p.walkTo(grid, { x: 2, y: 2 })).toBe(true);
    for (let i = 0; i < 600 && p.path.length; i++) {
      p.update(grid, 1 / 60, 0, 0);
      expect(grid.walkableAt(p.x, p.y)).toBe(true);
    }
    expect([p.x, p.y]).toEqual([2, 2]);
  });

  it('lets the keys cancel a tapped walk', () => {
    const p = new Player(0, 0);
    p.walkTo(grid, { x: 4, y: 3 });
    run(p, 0.1, 1, 0);
    expect(p.path).toEqual([]);
  });

  it('finds a tile next to someone standing behind a counter', () => {
    const t = approachTile(grid, { x: 2, y: 0 }, { x: 2, y: 2 }, 2.2);
    expect(t).not.toBeNull();
    expect(grid.walkable(t!.x, t!.y)).toBe(true);
    expect(Math.hypot(t!.x - 2, t!.y - 0)).toBeLessThanOrEqual(2.2);
  });
});
