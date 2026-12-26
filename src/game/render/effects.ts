// Small polish: footstep dust, and slow clouds over the bay. Skipped with reduced motion.
import type Phaser from 'phaser';
import { col } from '../../art/palette';
import { GAME_W } from '../constants';
import { reduceMotion } from '../settings';
import { DEPTH } from './world';

export class Effects {
  private readonly clouds: Phaser.GameObjects.Container[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    parallaxSky: boolean,
  ) {
    if (!parallaxSky) return;
    for (const [x, y] of [
      [20, 72],
      [190, 118],
      [340, 88],
    ] as const) {
      const puff = (dx: number, dy: number, w: number, h: number) =>
        scene.add.rectangle(dx, dy, w, h, col('bone'), 0.7).setOrigin(0);
      this.clouds.push(
        scene.add
          .container(x, y, [puff(8, 0, 24, 6), puff(0, 6, 46, 8), puff(12, 14, 26, 4)])
          .setScrollFactor(0.6, 0.6)
          .setDepth(DEPTH.overhead),
      );
    }
  }

  dust(x: number, y: number): void {
    if (reduceMotion()) return;
    for (const dx of [-4, 3]) {
      const bit = this.scene.add.rectangle(x + dx, y - 1, 2, 2, col('floor')).setDepth(y - 1);
      this.scene.tweens.add({
        targets: bit,
        x: x + dx * 2,
        y: y - 5,
        alpha: 0,
        duration: 320,
        onComplete: () => bit.destroy(),
      });
    }
  }

  update(dt: number): void {
    if (reduceMotion()) return;
    for (const c of this.clouds) {
      c.x += dt * 4;
      if (c.x > GAME_W * 1.6) c.x = -60;
    }
  }
}
