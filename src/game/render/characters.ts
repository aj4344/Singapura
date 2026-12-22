// Draw the player and the residents from simulation state: which frame or animation suits what
// they are doing, plus their shadow and the tray they carry.
import type Phaser from 'phaser';
import { CHAR_FOOT_Y, CHAR_H, CHAR_W, POSES, type Pose } from '../../art/sprites/characters';
import { frameOf } from '../../art/textures';
import type { Facing } from '../../shared/ids';
import type { Action } from '../../sim';
import { TILE } from '../constants';

/** Pixels from a tile's top edge to the feet of someone standing in the middle of it. */
const FOOT = 12;
const SHADOW_ALPHA = 0.28;
const POSE_SET: ReadonlySet<string> = new Set(POSES);

export interface Look {
  /** Tile units. */
  x: number;
  y: number;
  facing: Facing;
  walking: boolean;
  jogging?: boolean;
  seated?: boolean;
  action?: Action;
  tray?: boolean;
}

export const footX = (x: number) => (x + 0.5) * TILE;
export const footY = (y: number) => y * TILE + FOOT;

export class CharacterView {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly tray: Phaser.GameObjects.Image;
  private showing = '';
  private readonly phase: number;

  constructor(
    scene: Phaser.Scene,
    readonly id: string,
  ) {
    const f = frameOf(`char/${id}/walk/down/0`);
    const s = frameOf('shadow');
    const t = frameOf('tray');
    this.shadow = scene.add.image(0, 0, s.key, s.frame).setAlpha(SHADOW_ALPHA);
    this.sprite = scene.add.sprite(0, 0, f.key, f.frame).setOrigin(0.5, CHAR_FOOT_Y / CHAR_H);
    this.tray = scene.add.image(0, 0, t.key, t.frame);
    // Everyone breathes and gestures at their own moment.
    this.phase = [...id].reduce((a, c) => a + c.charCodeAt(0), 0) * 137;
  }

  setVisible(v: boolean): void {
    this.sprite.setVisible(v);
    this.shadow.setVisible(v);
    if (!v) this.tray.setVisible(false);
  }

  /** Fade the whole character, e.g. walking through the station doors. */
  setAlpha(a: number): void {
    this.sprite.setAlpha(a);
    this.shadow.setAlpha(SHADOW_ALPHA * a);
  }

  get visible(): boolean {
    return this.sprite.visible;
  }

  /** Is a world position (px) on this character? Generous, for fingers. */
  hit(px: number, py: number): boolean {
    const { x, y } = this.sprite;
    return Math.abs(px - x) <= CHAR_W / 2 + 6 && py <= y + 6 && py >= y - CHAR_H - 4;
  }

  destroy(): void {
    this.sprite.destroy();
    this.shadow.destroy();
    this.tray.destroy();
  }

  update(look: Look, now: number): void {
    const px = Math.round(footX(look.x));
    const py = Math.round(footY(look.y));
    const beat = Math.floor((now + this.phase) / 700) % 2;
    let bob = 0;
    if (look.walking) {
      this.play(`${this.id}/walk/${look.facing}`, look.jogging ? 1.6 : 1);
    } else if (look.seated) {
      // The eating and reading poses are drawn from the front; other sides use the seated frame.
      if (look.facing === 'down' && (look.action === 'eat' || look.action === 'read'))
        this.play(`${this.id}/pose/${look.action}`);
      else {
        this.frame(`char/${this.id}/sit/${look.facing}`);
        bob = beat;
      }
    } else if (look.action && POSE_SET.has(look.action) && look.action !== 'eat') {
      this.play(`${this.id}/pose/${look.action as Pose}`);
    } else {
      this.frame(`char/${this.id}/walk/${look.facing}/0`);
      bob = beat;
    }
    this.sprite.setPosition(px, py - bob).setDepth(py);
    this.shadow
      .setPosition(px, py)
      .setDepth(py - 0.5)
      .setVisible(this.sprite.visible && !look.seated);
    const tray = look.tray === true && look.facing !== 'up' && !look.seated;
    this.tray.setVisible(tray && this.sprite.visible);
    if (tray) {
      const dx = look.facing === 'left' ? -5 : look.facing === 'right' ? 5 : 0;
      this.tray.setPosition(px + dx, py - 7).setDepth(py + 0.5);
    }
  }

  private play(key: string, rate = 1): void {
    if (this.showing !== key) {
      this.showing = key;
      this.sprite.play({ key, startFrame: 0 });
    }
    this.sprite.anims.timeScale = rate;
  }

  private frame(name: string): void {
    if (this.showing === name) return;
    this.showing = name;
    this.sprite.anims.stop();
    this.sprite.setFrame(frameOf(name).frame);
    this.sprite.setTexture(frameOf(name).key, frameOf(name).frame);
  }
}
