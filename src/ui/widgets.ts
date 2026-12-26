// Flat pixel panels and buttons in palette colours.
import type Phaser from 'phaser';
import { col } from '../art/palette';
import type { ColorName } from '../shared/ids';

export function panel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: ColorName = 'night',
  border: ColorName = 'teal',
): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(col('ink')).fillRect(x + 2, y, w - 4, h);
  g.fillRect(x, y + 2, w, h - 4);
  g.fillStyle(col(border)).fillRect(x + 2, y + 2, w - 4, h - 4);
  g.fillStyle(col(fill)).fillRect(x + 4, y + 4, w - 8, h - 8);
  return g;
}

/** An invisible click/tap area. */
export function hitArea(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  onTap: () => void,
): Phaser.GameObjects.Zone {
  const zone = scene.add.zone(x, y, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
  zone.on('pointerdown', onTap);
  return zone;
}
