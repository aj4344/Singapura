// Day/night tint, rain and lightning (PRD §3.3), drawn over the world but under the UI.
import Phaser from 'phaser';
import { col } from '../../art/palette';
import { frameOf } from '../../art/textures';
import { GAME_H, GAME_W } from '../constants';
import { reduceMotion } from '../settings';
import { daylight } from './daylight';
import { DEPTH } from './depth';
import type { NightLight } from './tilemap';

const DROPS = 140;
const FALL_SPEED = 430;
const INDOOR_TINT = 0.35;
const INDOOR_GLOW = 0.7;

export class WeatherView {
  private readonly tint: Phaser.GameObjects.Rectangle;
  private readonly flash: Phaser.GameObjects.Rectangle;
  private readonly drops: Phaser.GameObjects.Image[] = [];
  private nextSplash = 0;
  private nextFlash = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    /** Under a roof: no rain, and the hall lights keep the day and night mild. */
    private readonly indoor = false,
  ) {
    const full = (depth: number) =>
      scene.add
        .rectangle(0, 0, GAME_W, GAME_H, 0xffffff)
        .setOrigin(0)
        .setScrollFactor(0)
        .setDepth(depth)
        .setAlpha(0);
    // Multiply keeps contrast and colour at night, where a plain overlay would go grey.
    this.tint = full(DEPTH.tint).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.flash = full(DEPTH.rain + 1).setFillStyle(col('bone'));
    const f = frameOf('fx/rain');
    for (let i = 0; i < (indoor ? 0 : DROPS); i++)
      this.drops.push(
        scene.add
          .image(Math.random() * GAME_W, Math.random() * GAME_H, f.key, f.frame)
          .setScrollFactor(0)
          .setDepth(DEPTH.rain)
          .setVisible(false),
      );
  }

  update(
    minute: number,
    rain: number,
    dt: number,
    now: number,
    lights: readonly NightLight[],
    lit: (l: NightLight) => boolean,
  ): void {
    const day = daylight(minute, rain);
    if (this.indoor) {
      day.alpha *= INDOOR_TINT;
      day.glow = Math.max(day.glow, INDOOR_GLOW);
      rain = 0;
    }
    this.tint.setFillStyle(day.tint).setAlpha(day.alpha);
    for (const l of lights) {
      const a = lit(l) ? day.glow * l.strength : 0;
      l.image.setAlpha(a).setVisible(a > 0.01);
    }
    const active = Math.round(DROPS * rain);
    this.drops.forEach((d, i) => {
      d.setVisible(i < active);
      if (i >= active) return;
      const speed = FALL_SPEED * (0.8 + (i % 5) * 0.1);
      d.y += speed * dt;
      d.x -= speed * 0.18 * dt;
      if (d.y > GAME_H + 8) {
        d.y = -8;
        d.x = Math.random() * (GAME_W + 90);
      }
      if (d.x < -4) d.x += GAME_W + 8;
      d.setAlpha(0.55 + (i % 3) * 0.2);
    });
    if (rain > 0.2 && now > this.nextSplash) {
      this.nextSplash = now + 45 / rain;
      this.splash();
    }
    if (rain > 0.5) {
      if (this.nextFlash === 0) this.nextFlash = now + 2500;
      if (now > this.nextFlash) {
        this.nextFlash = now + 7000 + Math.random() * 9000;
        this.lightning();
      }
    }
  }

  private splash(): void {
    const cam = this.scene.cameras.main;
    const f = frameOf('fx/splash');
    const s = this.scene.add
      .image(
        cam.scrollX + Math.random() * GAME_W,
        cam.scrollY + Math.random() * GAME_H,
        f.key,
        f.frame,
      )
      .setAlpha(0.7)
      .setDepth(DEPTH.ground + 1);
    this.scene.tweens.add({
      targets: s,
      alpha: 0,
      duration: 260,
      onComplete: () => s.destroy(),
    });
  }

  private lightning(): void {
    if (reduceMotion()) return;
    this.scene.tweens.add({
      targets: this.flash,
      alpha: { from: 0.45, to: 0 },
      duration: 420,
      ease: 'Quad.easeOut',
    });
  }
}
