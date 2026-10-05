// Walkability grid for one district, built from the Tiled "collision" layer (non-zero = blocked).
// Positions are in tile units; tile (i, j) has its centre at (i, j).
import type { TiledMap } from '../../shared/types';

export class NavGrid {
  readonly w: number;
  readonly h: number;
  private readonly blocked: Uint8Array;

  constructor(w: number, h: number, blocked?: ArrayLike<number>) {
    this.w = w;
    this.h = h;
    this.blocked = new Uint8Array(w * h);
    if (blocked) for (let i = 0; i < w * h; i++) this.blocked[i] = blocked[i] ? 1 : 0;
  }

  static fromTiled(map: TiledMap): NavGrid {
    const layer = map.layers.find((l) => l.name === 'collision');
    if (!layer || layer.type !== 'tilelayer') throw new Error('map has no collision layer');
    return new NavGrid(map.width, map.height, layer.data);
  }

  /** Build from rows of '#' (blocked) and '.' (open). Handy in tests. */
  static fromRows(rows: string[]): NavGrid {
    const h = rows.length;
    const w = rows[0]?.length ?? 0;
    const data: number[] = [];
    for (const row of rows) for (const c of row) data.push(c === '#' ? 1 : 0);
    return new NavGrid(w, h, data);
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  walkable(x: number, y: number): boolean {
    return this.inBounds(x, y) && this.blocked[y * this.w + x] === 0;
  }

  /** Is the point (in tile units, tile centres at integers) on a walkable tile? */
  walkableAt(x: number, y: number): boolean {
    return this.walkable(Math.round(x), Math.round(y));
  }

  setBlocked(x: number, y: number, blocked: boolean): void {
    if (this.inBounds(x, y)) this.blocked[y * this.w + x] = blocked ? 1 : 0;
  }

  /** Nearest walkable tile to (x, y), searching outward (BFS over tiles). */
  nearestWalkable(x: number, y: number): { x: number; y: number } | null {
    const sx = Math.min(this.w - 1, Math.max(0, Math.round(x)));
    const sy = Math.min(this.h - 1, Math.max(0, Math.round(y)));
    if (this.walkable(sx, sy)) return { x: sx, y: sy };
    const seen = new Uint8Array(this.w * this.h);
    const queue: number[] = [sy * this.w + sx];
    seen[sy * this.w + sx] = 1;
    for (let qi = 0; qi < queue.length; qi++) {
      const i = queue[qi]!;
      const cx = i % this.w;
      const cy = Math.floor(i / this.w);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (!this.inBounds(nx, ny)) continue;
        const ni = ny * this.w + nx;
        if (seen[ni]) continue;
        seen[ni] = 1;
        if (this.walkable(nx, ny)) return { x: nx, y: ny };
        queue.push(ni);
      }
    }
    return null;
  }
}
