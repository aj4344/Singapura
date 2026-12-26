// Day/night tint, window lights, rain and lightning. The look only; the sim owns the weather.
import Phaser from 'phaser';
import { col } from '../../art/palette';
import { frameOf } from '../../art/textures';
import { GAME_H, GAME_W } from '../constants';
import { dayTint, lightLevel } from '../daylight';
import { reduceMotion } from '../settings';
import { DEPTH } from './world';

export class Sky {
  private readonly tint: Phaser.GameObjects.Rectangle;
  private readonly flash: Phaser.GameObjects.Rectangle;
  private readonly drops: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly splashes: Phaser.GameObjects.Particles.ParticleEmitter;
  private nextFlash = 4;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly lights: readonly Phaser.GameObjects.Image[],
  ) {
    const full = (color: number, depth: number) =>
      scene.add
        .rectangle(0, 0, GAME_W, GAME_H, color)
        .setOrigin(0)
        .setScrollFactor(0)
        .setDepth(depth)
        .setAlpha(0);
    this.tint = full(0xffffff, DEPTH.tint).setAlpha(1).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.flash = full(col('bone'), DEPTH.rain + 1);

    const rain = frameOf('fx/rain');
    this.drops = scene.add.particles(0, 0, rain.key, {
      frame: rain.frame,
      x: { min: 0, max: GAME_W + 60 },
      y: -10,
      lifespan: 750,
      speedY: { min: 640, max: 760 },
      speedX: -90,
      frequency: 12,
      quantity: 3,
      emitting: false,
    });
    const splash = frameOf('fx/splash');
    this.splashes = scene.add.particles(0, 0, splash.key, {
      frame: splash.frame,
      x: { min: 0, max: GAME_W },
      y: { min: 0, max: GAME_H },
      lifespan: 180,
      frequency: 25,
      quantity: 2,
      emitting: false,
    });
    this.drops.setScrollFactor(0).setDepth(DEPTH.rain);
    this.splashes.setScrollFactor(0).setDepth(DEPTH.rain);
  }

  /** Returns true on a frame where lightning strikes. */
  update(minute: number, rain: number, dt: number): boolean {
    this.tint.setFillStyle(dayTint(minute, rain));
    const glow = lightLevel(minute, rain);
    for (const l of this.lights) l.setAlpha(glow).setVisible(glow > 0);

    const raining = rain > 0.05;
    if (raining !== this.drops.emitting) {
      if (raining) {
        this.drops.start();
        this.splashes.start();
      } else {
        this.drops.stop();
        this.splashes.stop();
      }
    }
    if (rain < 0.7) return false;
    this.nextFlash -= dt;
    if (this.nextFlash > 0) return false;
    this.nextFlash = 5 + Math.random() * 7;
    // Thunder is still heard with reduced motion; only the flash is left out.
    if (!reduceMotion()) {
      this.flash.setAlpha(0.6);
      this.scene.tweens.add({ targets: this.flash, alpha: 0, duration: 260 });
    }
    return true;
  }
}
