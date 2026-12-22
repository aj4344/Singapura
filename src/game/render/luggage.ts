// The suitcase a new arrival pulls along: it trails a step behind, wherever the player walks.
import type Phaser from 'phaser';
import { frameOf } from '../../art/textures';
import { footX, footY } from './characters';

/** Length of the player's arm plus the handle, in tiles. */
const REACH = 0.8;

export class LuggageView {
  private readonly image: Phaser.GameObjects.Image;
  private x: number;
  private y: number;

  constructor(scene: Phaser.Scene, owner: { x: number; y: number }) {
    const f = frameOf('prop/suitcase');
    this.image = scene.add.image(0, 0, f.key, f.frame).setOrigin(0.5, 1);
    this.x = owner.x + REACH;
    this.y = owner.y;
    this.update(owner);
  }

  update(owner: { x: number; y: number }): void {
    const dx = this.x - owner.x;
    const dy = this.y - owner.y;
    const d = Math.hypot(dx, dy);
    if (d > REACH) {
      this.x = owner.x + (dx / d) * REACH;
      this.y = owner.y + (dy / d) * REACH;
    }
    const py = Math.round(footY(this.y));
    this.image.setPosition(Math.round(footX(this.x)), py + 1).setDepth(py - 0.25);
  }
}
