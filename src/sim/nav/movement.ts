// Movement with two levels of detail (PRD §11.2):
//  - tile mode (the visible district): follow an A* path at walking speed;
//  - abstract mode (every other district): straight-line interpolation over a travel time.
// Switching the visible district promotes/demotes walkers between the two without teleporting.
import type { Facing } from '../../shared/ids';
import type { NavGrid } from './grid';
import { findPath, smoothPath, type Point } from './pathfind';

export interface Move {
  mode: 'tile' | 'abstract';
  tx: number;
  ty: number;
  /** Tile mode: waypoints, starting at the walker's position when the move began. */
  path: Point[];
  seg: number;
  /** Abstract mode: straight line from (fromX, fromY) between startTick and endTick. */
  fromX: number;
  fromY: number;
  startTick: number;
  endTick: number;
}

export interface Mover {
  x: number;
  y: number;
  facing: Facing;
  /** Tiles per tick. */
  speed: number;
  move: Move | null;
}

/** Extra distance factor for abstract walks (people do not walk in perfectly straight lines). */
const DETOUR = 1.2;

export function facingFor(dx: number, dy: number, fallback: Facing): Facing {
  if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) return fallback;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

function abstractMove(m: Mover, tx: number, ty: number, tick: number, distance?: number): Move {
  const dist = distance ?? Math.hypot(tx - m.x, ty - m.y) * DETOUR;
  return {
    mode: 'abstract',
    tx,
    ty,
    path: [],
    seg: 0,
    fromX: m.x,
    fromY: m.y,
    startTick: tick,
    endTick: tick + Math.max(1, Math.ceil(dist / m.speed)),
  };
}

export function startMove(m: Mover, target: Point, grid: NavGrid | null, tick: number): void {
  if (grid) {
    const start = grid.nearestWalkable(m.x, m.y);
    const path = start ? findPath(grid, start, target) : null;
    if (path) {
      const smooth = smoothPath(grid, path);
      const pts: Point[] = [{ x: m.x, y: m.y }, ...smooth.slice(1)];
      if (smooth.length === 1) pts.push(smooth[0]!);
      m.move = {
        mode: 'tile',
        tx: target.x,
        ty: target.y,
        path: pts,
        seg: 1,
        fromX: m.x,
        fromY: m.y,
        startTick: tick,
        endTick: tick,
      };
      return;
    }
  }
  m.move = abstractMove(m, target.x, target.y, tick);
}

/** Advance one tick. Returns true on arrival (and clears the move). */
export function updateMove(m: Mover, tick: number): boolean {
  const mv = m.move;
  if (!mv) return true;
  if (mv.mode === 'abstract') {
    const t = Math.min(1, (tick - mv.startTick) / (mv.endTick - mv.startTick));
    m.facing = facingFor(mv.tx - mv.fromX, mv.ty - mv.fromY, m.facing);
    m.x = mv.fromX + (mv.tx - mv.fromX) * t;
    m.y = mv.fromY + (mv.ty - mv.fromY) * t;
    if (t >= 1) {
      m.x = mv.tx;
      m.y = mv.ty;
      m.move = null;
      return true;
    }
    return false;
  }
  let budget = m.speed;
  while (budget > 0 && mv.seg < mv.path.length) {
    const p = mv.path[mv.seg]!;
    const dx = p.x - m.x;
    const dy = p.y - m.y;
    const d = Math.hypot(dx, dy);
    if (d > 1e-9) m.facing = facingFor(dx, dy, m.facing);
    if (d <= budget) {
      m.x = p.x;
      m.y = p.y;
      budget -= d;
      mv.seg++;
    } else {
      m.x += (dx / d) * budget;
      m.y += (dy / d) * budget;
      budget = 0;
    }
  }
  if (mv.seg >= mv.path.length) {
    m.x = mv.tx;
    m.y = mv.ty;
    m.move = null;
    return true;
  }
  return false;
}

function remainingTileDistance(m: Mover, mv: Move): number {
  let d = 0;
  let px = m.x;
  let py = m.y;
  for (let i = mv.seg; i < mv.path.length; i++) {
    d += Math.hypot(mv.path[i]!.x - px, mv.path[i]!.y - py);
    px = mv.path[i]!.x;
    py = mv.path[i]!.y;
  }
  return d;
}

/** The district became visible: re-path abstract walkers on the tile grid. */
export function promote(m: Mover, grid: NavGrid, tick: number): void {
  const mv = m.move;
  if (!mv || mv.mode !== 'abstract') return;
  const snap = grid.nearestWalkable(m.x, m.y);
  if (snap) {
    m.x = snap.x;
    m.y = snap.y;
  }
  startMove(m, { x: mv.tx, y: mv.ty }, grid, tick);
}

/** The district is no longer visible: continue the walk abstractly for the remaining distance. */
export function demote(m: Mover, tick: number): void {
  const mv = m.move;
  if (!mv || mv.mode !== 'tile') return;
  m.move = abstractMove(m, mv.tx, mv.ty, tick, remainingTileDistance(m, mv));
}

/** Pause support (talking to the player): push an abstract move's timing back. */
export function delayMove(m: Mover, ticks: number): void {
  if (m.move?.mode === 'abstract') {
    m.move.startTick += ticks;
    m.move.endTick += ticks;
  }
}
