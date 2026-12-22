// The player's body: keyboard movement with collision, and tap-to-walk along an A* path.
// Plain TypeScript in tile units (tile centres at integers), so it is unit-tested without Phaser.
import type { Facing } from '../../shared/ids';
import { NavGrid } from '../../sim/nav/grid';
import { facingFor } from '../../sim/nav/movement';
import { findPath, smoothPath, type Point } from '../../sim/nav/pathfind';

export const PLAYER_TILES_PER_SECOND = 4.5;
const HALF_W = 0.3;
const HALF_H = 0.25;

/**
 * The player shares the district's collision grid, but may not go behind the counters: each
 * hawker's spot and the tiles beside it are staff only.
 */
export function playerGrid(grid: NavGrid, staffSpots: readonly Point[]): NavGrid {
  const cells: number[] = [];
  for (let y = 0; y < grid.h; y++)
    for (let x = 0; x < grid.w; x++) cells.push(grid.walkable(x, y) ? 0 : 1);
  const own = new NavGrid(grid.w, grid.h, cells);
  for (const s of staffSpots) for (const dx of [-1, 0, 1]) own.setBlocked(s.x + dx, s.y, true);
  return own;
}

/** Every tile that can be reached on foot from a position. */
export function reachable(grid: NavGrid, from: Point): Point[] {
  const start = grid.nearestWalkable(from.x, from.y);
  if (!start) return [];
  const seen = new Uint8Array(grid.w * grid.h);
  const queue: Point[] = [start];
  seen[start.y * grid.w + start.x] = 1;
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]!;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const x = p.x + dx;
      const y = p.y + dy;
      if (!grid.walkable(x, y) || seen[y * grid.w + x]) continue;
      seen[y * grid.w + x] = 1;
      queue.push({ x, y });
    }
  }
  return queue;
}

export class PlayerBody {
  x: number;
  y: number;
  facing: Facing = 'down';
  moving = false;
  private path: Point[] = [];

  constructor(
    readonly grid: NavGrid,
    at: Point,
  ) {
    this.x = at.x;
    this.y = at.y;
  }

  get walkingTo(): Point | null {
    return this.path[this.path.length - 1] ?? null;
  }

  stop(): void {
    this.path = [];
    this.moving = false;
  }

  face(target: Point): void {
    this.facing = facingFor(target.x - this.x, target.y - this.y, this.facing);
  }

  /**
   * Walk to the reachable tile closest to the target (within `keepAway` tiles or more of it, so
   * the player stops in front of people instead of on top of them), avoiding `taken` positions.
   * False if there is no way.
   */
  walkTo(target: Point, keepAway = 0, taken: readonly Point[] = []): boolean {
    let best: Point | null = null;
    let bestScore = Infinity;
    for (const p of reachable(this.grid, this)) {
      const d = Math.hypot(p.x - target.x, p.y - target.y);
      if (d < keepAway) continue;
      if (taken.some((o) => Math.hypot(p.x - o.x, p.y - o.y) < 0.6)) continue;
      const score = d + Math.hypot(p.x - this.x, p.y - this.y) * 0.01;
      if (score < bestScore) {
        best = p;
        bestScore = score;
      }
    }
    const from = this.grid.nearestWalkable(this.x, this.y);
    const path = best && from ? findPath(this.grid, from, best) : null;
    if (!path) return false;
    this.path = smoothPath(this.grid, path);
    if (this.path.length > 1) this.path.shift();
    return true;
  }

  /** Advance by dt seconds. A non-zero direction (keyboard) cancels tap-to-walk. */
  update(dt: number, dirX: number, dirY: number): void {
    const step = PLAYER_TILES_PER_SECOND * dt;
    if (dirX !== 0 || dirY !== 0) {
      this.path = [];
      const len = Math.hypot(dirX, dirY);
      const dx = (dirX / len) * step;
      const dy = (dirY / len) * step;
      // Keep the current facing on diagonals so the sprite does not flicker.
      if (dirX === 0 || dirY === 0) this.facing = facingFor(dirX, dirY, this.facing);
      const px = this.x;
      const py = this.y;
      if (this.fits(this.x + dx, this.y)) this.x += dx;
      if (this.fits(this.x, this.y + dy)) this.y += dy;
      this.moving = Math.abs(this.x - px) + Math.abs(this.y - py) > 1e-6;
      return;
    }
    this.moving = this.path.length > 0;
    let budget = step;
    while (budget > 0 && this.path.length > 0) {
      const p = this.path[0]!;
      const dx = p.x - this.x;
      const dy = p.y - this.y;
      const d = Math.hypot(dx, dy);
      if (d > 1e-9) this.facing = facingFor(dx, dy, this.facing);
      if (d <= budget) {
        this.x = p.x;
        this.y = p.y;
        budget -= d;
        this.path.shift();
      } else {
        this.x += (dx / d) * budget;
        this.y += (dy / d) * budget;
        budget = 0;
      }
    }
  }

  private fits(x: number, y: number): boolean {
    return (
      this.grid.walkableAt(x - HALF_W, y - HALF_H) &&
      this.grid.walkableAt(x + HALF_W, y - HALF_H) &&
      this.grid.walkableAt(x - HALF_W, y + HALF_H) &&
      this.grid.walkableAt(x + HALF_W, y + HALF_H)
    );
  }
}

/** Tiles in front of the hawker's spot where customers stand. */
const COUNTER_DEPTH = 2;

/** Where to walk to speak to someone: up to them, or to the front of their counter. */
export function talkSpot(who: Point, atCounter: boolean): Point {
  return atCounter ? { x: who.x, y: who.y + COUNTER_DEPTH } : who;
}

/** How far away someone is for talking. Hawkers cannot hear you from behind their stall. */
export function talkDistance(player: Point, who: Point, atCounter: boolean): number {
  if (atCounter && player.y < who.y + 1) return Infinity;
  return Math.hypot(who.x - player.x, who.y - player.y);
}
