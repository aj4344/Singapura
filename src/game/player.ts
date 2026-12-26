// The player's movement, in tile units (tile (i, j) is centred on (i, j)). No Phaser here:
// keys move directly with wall sliding, a tap follows an A* path.
import type { Facing } from '../shared/ids';
import type { NavGrid } from '../sim/nav/grid';
import { facingFor } from '../sim/nav/movement';
import { findPath, smoothPath, type Point } from '../sim/nav/pathfind';

export const PLAYER_TILES_PER_SECOND = 4.5;
/** Half-size of the player's footprint, in tiles. */
const HALF_W = 0.28;
const HALF_H = 0.2;

export class Player {
  x: number;
  y: number;
  facing: Facing = 'down';
  moving = false;
  path: Point[] = [];

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }

  /** Path to a tile. Returns false (and stays put) if it cannot be reached. */
  walkTo(grid: NavGrid, target: Point): boolean {
    const from = grid.nearestWalkable(this.x, this.y);
    const path = from ? findPath(grid, from, target) : null;
    if (!path) return false;
    this.path = smoothPath(grid, path).slice(1);
    return true;
  }

  stop(): void {
    this.path = [];
    this.moving = false;
  }

  /** dx, dy are the pressed direction (-1, 0 or 1). */
  update(grid: NavGrid, dt: number, dx: number, dy: number): void {
    const step = PLAYER_TILES_PER_SECOND * dt;
    this.moving = false;
    if (dx || dy) {
      this.path = [];
      const len = Math.hypot(dx, dy);
      const mx = (dx / len) * step;
      const my = (dy / len) * step;
      this.facing = facingFor(dx, dy, this.facing);
      if (mx && this.fits(grid, this.x + mx, this.y)) {
        this.x += mx;
        this.moving = true;
      }
      if (my && this.fits(grid, this.x, this.y + my)) {
        this.y += my;
        this.moving = true;
      }
      return;
    }
    let budget = step;
    while (budget > 0 && this.path.length > 0) {
      const p = this.path[0]!;
      const d = Math.hypot(p.x - this.x, p.y - this.y);
      if (d > 1e-9) this.facing = facingFor(p.x - this.x, p.y - this.y, this.facing);
      this.moving = true;
      if (d <= budget) {
        this.x = p.x;
        this.y = p.y;
        budget -= d;
        this.path.shift();
      } else {
        this.x += ((p.x - this.x) / d) * budget;
        this.y += ((p.y - this.y) / d) * budget;
        budget = 0;
      }
    }
  }

  private fits(grid: NavGrid, x: number, y: number): boolean {
    return [-HALF_W, HALF_W].every((ox) =>
      [-HALF_H, HALF_H].every((oy) => grid.walkableAt(x + ox, y + oy)),
    );
  }
}

/**
 * A reachable tile within `range` of `target` (someone behind a counter or seated at a table),
 * nearest to where the walker is now.
 */
export function approachTile(
  grid: NavGrid,
  target: Point,
  from: Point,
  range: number,
): Point | null {
  const r = Math.ceil(range);
  const tiles: Point[] = [];
  for (let y = Math.round(target.y) - r; y <= Math.round(target.y) + r; y++)
    for (let x = Math.round(target.x) - r; x <= Math.round(target.x) + r; x++)
      if (grid.walkable(x, y) && Math.hypot(x - target.x, y - target.y) <= range)
        tiles.push({ x, y });
  tiles.sort(
    (a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y),
  );
  const start = grid.nearestWalkable(from.x, from.y);
  return (start && tiles.find((t) => findPath(grid, start, t))) || null;
}
