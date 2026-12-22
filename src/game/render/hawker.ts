// The hawker centre's moving parts: tissue packets on choped seats, food in front of diners, and
// steam over the stalls that are open.
import type Phaser from 'phaser';
import { frameOf } from '../../art/textures';
import type { Facing } from '../../shared/ids';
import type { Spot } from '../../shared/types';
import type { HawkerState } from '../../sim';
import { TILE } from '../constants';
import { reduceMotion } from '../settings';

const STEAM_EVERY_MS = 420;

export class HawkerView {
  private readonly tissues = new Map<string, Phaser.GameObjects.Image>();
  private readonly food = new Map<string, Phaser.GameObjects.Image>();
  private nextSteam = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly state: HawkerState,
    private readonly spots: ReadonlyMap<string, Spot>,
  ) {
    for (const seat of state.seats) {
      const spot = spots.get(seat.spot)!;
      const x = spot.x * TILE + 8;
      const y = spot.y * TILE;
      const t = frameOf('tissue');
      this.tissues.set(
        seat.spot,
        scene.add
          .image(x, y + 6, t.key, t.frame)
          .setDepth(y + 5)
          .setVisible(false),
      );
      // A tray on the diner's side of the table (the front-facing pose already holds a bowl).
      const f = frameOf('tray');
      const [dx, dy] = offset(spot.facing ?? 'down');
      this.food.set(
        seat.spot,
        scene.add
          .image(x + dx, y + dy, f.key, f.frame)
          .setDepth(y + dy + 14)
          .setVisible(false),
      );
    }
  }

  /** Is the stall whose hawker stands near this tile open? Null when no stall is near. */
  openNear(tile: { x: number; y: number }): boolean | null {
    for (const s of this.state.stalls) {
      const c = this.spots.get(s.cookSpot)!;
      if (tile.x >= c.x - 1.5 && tile.x < c.x + 1.5 && Math.abs(tile.y - c.y) <= 3) return s.open;
    }
    return null;
  }

  update(now: number): void {
    for (const seat of this.state.seats) {
      const facing = this.spots.get(seat.spot)!.facing;
      this.tissues.get(seat.spot)!.setVisible(seat.chopedBy !== null);
      this.food.get(seat.spot)!.setVisible(seat.occupant !== null && facing !== 'down');
    }
    if (reduceMotion() || now < this.nextSteam) return;
    this.nextSteam = now + STEAM_EVERY_MS;
    for (const s of this.state.stalls) if (s.open) this.steam(this.spots.get(s.cookSpot)!);
  }

  private steam(at: Spot): void {
    const f = frameOf('fx/steam');
    const puff = this.scene.add
      .image((at.x + 0.9 + Math.random() * 0.5) * TILE, (at.y + 0.8) * TILE, f.key, f.frame)
      .setAlpha(0.7)
      .setDepth(at.y * TILE + 40);
    this.scene.tweens.add({
      targets: puff,
      y: puff.y - 16,
      x: puff.x + (Math.random() * 6 - 3),
      alpha: 0,
      duration: 1100,
      onComplete: () => puff.destroy(),
    });
  }
}

/** From the seat's centre to its side of the table, in px. */
function offset(facing: Facing): [number, number] {
  if (facing === 'left') return [-12, 4];
  if (facing === 'right') return [12, 4];
  if (facing === 'up') return [0, -9];
  return [0, 16];
}
