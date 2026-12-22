// Speech bubbles for ambient chatter between residents (PRD §4).
import type Phaser from 'phaser';
import { frameOf } from '../art/textures';
import { GAME_H, GAME_W } from '../game/constants';
import { DEPTH } from '../game/render/depth';
import { pixelText } from './text';

const MAX_TEXT_W = 150;
const PAD = 7;
const HUD_H = 60;

export class SpeechBubble {
  private readonly parts: Phaser.GameObjects.Container;
  private readonly tail: Phaser.GameObjects.Image;
  private readonly w: number;
  private readonly h: number;

  constructor(
    scene: Phaser.Scene,
    text: string,
    /** World position (px) of the speaker's head, or null once they have gone. */
    private readonly anchor: () => { x: number; y: number } | null,
    private readonly until: number,
  ) {
    const label = pixelText(scene, PAD, PAD - 1, text, { color: 'ink', maxWidth: MAX_TEXT_W });
    this.w = Math.ceil(label.width) + PAD * 2;
    this.h = Math.ceil(label.height) + PAD * 2 - 4;
    const f = frameOf('ui/bubble');
    const box = scene.add.nineslice(0, 0, f.key, f.frame, this.w, this.h, 4, 4, 4, 4).setOrigin(0);
    const t = frameOf('ui/bubble_tail');
    this.tail = scene.add.image(this.w / 2, this.h - 1, t.key, t.frame).setOrigin(0.5, 0);
    this.parts = scene.add.container(0, 0, [box, this.tail, label]).setDepth(DEPTH.bubble);
  }

  /** Follow the speaker, staying on screen. Returns false when it is time to go. */
  update(now: number, cam: Phaser.Cameras.Scene2D.Camera): boolean {
    const a = this.anchor();
    if (!a || now >= this.until) return false;
    const left = cam.scrollX + 4;
    const right = cam.scrollX + GAME_W - this.w - 4;
    const x = Math.round(Math.min(right, Math.max(left, a.x - this.w / 2)));
    const y = Math.round(a.y - this.h - 4);
    this.parts.setPosition(x, y);
    this.tail.x = Math.min(this.w - 8, Math.max(8, Math.round(a.x - x)));
    const onScreen =
      a.x > cam.scrollX &&
      a.x < cam.scrollX + GAME_W &&
      a.y > cam.scrollY &&
      a.y < cam.scrollY + GAME_H;
    // Never slide under the HUD.
    this.parts.setVisible(onScreen && y > cam.scrollY + HUD_H);
    return true;
  }

  destroy(): void {
    this.parts.destroy();
  }
}
