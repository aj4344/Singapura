// A* over a NavGrid: 8-way movement, no cutting past blocked corners, octile heuristic, then
// line-of-sight smoothing so walkers move in straight runs instead of zig-zags.
import type { NavGrid } from './grid';

export interface Point {
  x: number;
  y: number;
}

const DIRS: readonly [number, number, number][] = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
];

function octile(ax: number, ay: number, bx: number, by: number): number {
  const dx = Math.abs(ax - bx);
  const dy = Math.abs(ay - by);
  return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
}

/** Binary min-heap of node indices keyed by f-score. */
class Heap {
  private items: number[] = [];
  constructor(private readonly score: Float64Array) {}
  get size(): number {
    return this.items.length;
  }
  push(i: number): void {
    const a = this.items;
    a.push(i);
    let c = a.length - 1;
    while (c > 0) {
      const p = (c - 1) >> 1;
      if (this.score[a[p]!]! <= this.score[a[c]!]!) break;
      [a[p], a[c]] = [a[c]!, a[p]!];
      c = p;
    }
  }
  pop(): number {
    const a = this.items;
    const top = a[0]!;
    const last = a.pop()!;
    if (a.length > 0) {
      a[0] = last;
      let p = 0;
      for (;;) {
        const l = p * 2 + 1;
        const r = l + 1;
        let m = p;
        if (l < a.length && this.score[a[l]!]! < this.score[a[m]!]!) m = l;
        if (r < a.length && this.score[a[r]!]! < this.score[a[m]!]!) m = r;
        if (m === p) break;
        [a[p], a[m]] = [a[m]!, a[p]!];
        p = m;
      }
    }
    return top;
  }
}

/** Tile path from start to goal (inclusive), or null when unreachable. */
export function findPath(grid: NavGrid, start: Point, goal: Point): Point[] | null {
  const sx = Math.round(start.x);
  const sy = Math.round(start.y);
  const gx = Math.round(goal.x);
  const gy = Math.round(goal.y);
  if (!grid.walkable(gx, gy)) return null;
  if (sx === gx && sy === gy) return [{ x: gx, y: gy }];
  const n = grid.w * grid.h;
  const g = new Float64Array(n).fill(Infinity);
  const f = new Float64Array(n).fill(Infinity);
  const from = new Int32Array(n).fill(-1);
  const closed = new Uint8Array(n);
  const startIdx = sy * grid.w + sx;
  const goalIdx = gy * grid.w + gx;
  g[startIdx] = 0;
  f[startIdx] = octile(sx, sy, gx, gy);
  const open = new Heap(f);
  open.push(startIdx);
  while (open.size > 0) {
    const cur = open.pop();
    if (cur === goalIdx) break;
    if (closed[cur]) continue;
    closed[cur] = 1;
    const cx = cur % grid.w;
    const cy = Math.floor(cur / grid.w);
    for (const [dx, dy, cost] of DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!grid.walkable(nx, ny)) continue;
      if (dx !== 0 && dy !== 0 && (!grid.walkable(cx + dx, cy) || !grid.walkable(cx, cy + dy)))
        continue;
      const ni = ny * grid.w + nx;
      if (closed[ni]) continue;
      const ng = g[cur]! + cost;
      if (ng < g[ni]!) {
        g[ni] = ng;
        f[ni] = ng + octile(nx, ny, gx, gy);
        from[ni] = cur;
        open.push(ni);
      }
    }
  }
  if (from[goalIdx] === -1) return null;
  const path: Point[] = [];
  for (let i = goalIdx; i !== -1; i = from[i]!)
    path.push({ x: i % grid.w, y: Math.floor(i / grid.w) });
  path.reverse();
  return path;
}

/** True when a walker of half-width `r` (tiles) can move straight from a to b. */
export function lineOfSight(grid: NavGrid, a: Point, b: Point, r = 0.3): boolean {
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const steps = Math.max(1, Math.ceil(dist / 0.2));
  for (let s = 0; s <= steps; s++) {
    const x = a.x + ((b.x - a.x) * s) / steps;
    const y = a.y + ((b.y - a.y) * s) / steps;
    if (!grid.walkableAt(x - r, y - r) || !grid.walkableAt(x + r, y - r)) return false;
    if (!grid.walkableAt(x - r, y + r) || !grid.walkableAt(x + r, y + r)) return false;
  }
  return true;
}

/** Drop waypoints that can be skipped in a straight line. */
export function smoothPath(grid: NavGrid, path: Point[]): Point[] {
  if (path.length <= 2) return path;
  const out: Point[] = [path[0]!];
  let anchor = 0;
  for (let i = 2; i < path.length; i++) {
    if (!lineOfSight(grid, path[anchor]!, path[i]!)) {
      out.push(path[i - 1]!);
      anchor = i - 1;
    }
  }
  out.push(path[path.length - 1]!);
  return out;
}

export function pathLength(path: readonly Point[]): number {
  let len = 0;
  for (let i = 1; i < path.length; i++)
    len += Math.hypot(path[i]!.x - path[i - 1]!.x, path[i]!.y - path[i - 1]!.y);
  return len;
}
