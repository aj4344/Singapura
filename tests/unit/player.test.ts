import { describe, expect, it } from 'vitest';
import {
  PlayerBody,
  playerGrid,
  reachable,
  talkDistance,
  talkSpot,
} from '../../src/game/input/player';
import { NavGrid } from '../../src/sim/nav/grid';

const ROOM = NavGrid.fromRows([
  '#######', //
  '#.....#',
  '#.###.#',
  '#.#.#.#',
  '#.###.#',
  '#.....#',
  '#######',
]);

function run(p: PlayerBody, seconds: number, dx = 0, dy = 0): void {
  for (let t = 0; t < seconds; t += 1 / 60) p.update(1 / 60, dx, dy);
}

describe('player movement', () => {
  it('walks with the keyboard and stops at walls', () => {
    const p = new PlayerBody(ROOM, { x: 1, y: 1 });
    run(p, 3, 1, 0);
    expect(p.x).toBeGreaterThan(5);
    expect(p.x).toBeLessThan(5.3);
    expect(p.y).toBe(1);
    expect(p.facing).toBe('right');
    expect(p.moving).toBe(false);
  });

  it('slides along a wall when pushed diagonally into it', () => {
    const p = new PlayerBody(ROOM, { x: 1, y: 1 });
    run(p, 0.5, -1, 1);
    expect(p.y).toBeGreaterThan(2);
    expect(p.x).toBeLessThan(1.3);
  });

  it('tap-to-walk goes around obstacles and never enters a blocked tile', () => {
    const p = new PlayerBody(ROOM, { x: 1, y: 1 });
    expect(p.walkTo({ x: 5, y: 5 })).toBe(true);
    for (let i = 0; i < 300; i++) {
      p.update(1 / 60, 0, 0);
      expect(ROOM.walkableAt(p.x, p.y)).toBe(true);
    }
    expect([p.x, p.y]).toEqual([5, 5]);
    expect(p.moving).toBe(false);
  });

  it('walks to the nearest reachable tile when the target is walled in or solid', () => {
    const p = new PlayerBody(ROOM, { x: 1, y: 1 });
    p.walkTo({ x: 3, y: 3 }); // an enclosed room
    run(p, 4);
    expect(Math.hypot(p.x - 3, p.y - 3)).toBeCloseTo(2, 5);
  });

  it('keeps a polite distance from people', () => {
    const p = new PlayerBody(ROOM, { x: 1, y: 1 });
    p.walkTo({ x: 5, y: 1 }, 1);
    run(p, 3);
    expect([p.x, p.y]).toEqual([4, 1]);
  });

  it('the keyboard cancels tap-to-walk', () => {
    const p = new PlayerBody(ROOM, { x: 1, y: 1 });
    p.walkTo({ x: 5, y: 5 });
    p.update(1 / 60, 0, 1);
    expect(p.walkingTo).toBeNull();
  });

  it('blocks staff spots for the player only', () => {
    const own = playerGrid(ROOM, [{ x: 1, y: 3 }]);
    expect(own.walkable(1, 3)).toBe(false);
    expect(ROOM.walkable(1, 3)).toBe(true);
    expect(reachable(ROOM, { x: 1, y: 1 })).toHaveLength(16);
    expect(reachable(own, { x: 1, y: 1 })).toHaveLength(15);
  });

  it('talks to hawkers across the counter, never from behind the stall', () => {
    const hawker = { x: 5, y: 5 };
    expect(talkDistance({ x: 5, y: 3 }, hawker, true)).toBe(Infinity);
    expect(talkDistance(talkSpot(hawker, true), hawker, true)).toBe(2);
    expect(talkDistance({ x: 5, y: 3 }, hawker, false)).toBe(2);
  });
});
