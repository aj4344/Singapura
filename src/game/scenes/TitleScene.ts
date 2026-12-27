// The title: a skyline going through day and night, with Continue and New game.
import Phaser from 'phaser';
import { col } from '../../art/palette';
import { frameOf } from '../../art/textures';
import { t } from '../../i18n';
import type { ContentBundle } from '../../shared/types';
import { onKeyDown } from '../../ui/keys';
import { pixelText, setPixelText } from '../../ui/text';
import { hitArea, panel } from '../../ui/widgets';
import { GAME_H, GAME_W } from '../constants';
import { dayTint, lightLevel } from '../daylight';
import { FLAGS } from '../flags';
import { loadSave } from '../persist';
import { runtime } from '../runtime';
import type { SaveData } from '../../save/save';
import { reduceMotion } from '../settings';
import { Session } from '../session';

/** A new game starts in the arrival hall; ?fresh skips straight to where the train goes. */
function newGame(content: ContentBundle, seed: string): Promise<Session> {
  const intro = Object.values(content.districts).find((d) => d.meta.intro)!;
  if (FLAGS.fresh)
    return Session.start(content, { district: intro.meta.introTo!, seed, flags: ['intro_done'] });
  const at = intro.spots.find((s) => s.id === intro.meta.arrivalSpot)!;
  return Session.start(content, {
    district: intro.meta.id,
    seed,
    player: { x: at.x, y: at.y, facing: 'up' },
  });
}

function resume(content: ContentBundle, save: SaveData): Promise<Session> {
  const known = new Set(content.cards.map((c) => c.id));
  return Session.start(content, { ...save, cards: save.cards.filter((c) => known.has(c)) });
}

interface Button {
  label: Phaser.GameObjects.BitmapText;
  frame: Phaser.GameObjects.Graphics;
  y: number;
  run: () => void;
}

export class TitleScene extends Phaser.Scene {
  private starting = false;
  private save: SaveData | null = null;
  private buttons: Button[] = [];
  private selected = 0;
  private confirming = false;
  private tint!: Phaser.GameObjects.Rectangle;
  private windows: Phaser.GameObjects.Image[] = [];

  constructor() {
    super('Title');
  }

  create(): void {
    this.starting = false;
    this.confirming = false;
    this.selected = 0;
    this.buttons = [];
    const saved = loadSave();
    this.save = saved && runtime.content!.districts[saved.district] ? saved : null;
    this.skyline();

    const centred = (y: number, text: string, color: 'kaya' | 'bone', scale: 2 | 3) =>
      pixelText(this, GAME_W / 2, y, text, {
        scale,
        color,
        align: 'center',
        origin: [0.5, 0.5],
        maxWidth: 260,
        shadow: true,
      }).setDepth(20);
    centred(70, t('title.name'), 'kaya', 3);
    centred(110, t('title.tagline'), 'bone', 2);

    if (this.save) this.button(t('title.continue'), () => void this.start(false));
    this.button(t('title.new'), () => this.askNew());
    this.highlight();
    onKeyDown(this, (e) => this.key(e.code, e.repeat));
  }

  private skyline(): void {
    this.add.rectangle(0, 0, GAME_W, GAME_H, col('sky')).setOrigin(0);
    this.windows = [];
    const sky = frameOf('decor/skyline');
    const lit = frameOf('decor/skyline/lights');
    for (let x = 0; x < GAME_W; x += 96) {
      this.add.image(x, 240, sky.key, sky.frame).setOrigin(0);
      this.windows.push(this.add.image(x, 240, lit.key, lit.frame).setOrigin(0).setDepth(11));
    }
    this.add.rectangle(0, 304, GAME_W, GAME_H - 304, col('teal')).setOrigin(0);
    for (let y = 316; y < 340; y += 8)
      for (let x = (y % 16) * 3; x < GAME_W; x += 48)
        this.add.rectangle(x, y, 18, 2, col('cyan')).setOrigin(0);
    const boat = frameOf('decor/bumboat');
    this.add.image(40, 306, boat.key, boat.frame).setOrigin(0);
    this.tint = this.add
      .rectangle(0, 0, GAME_W, GAME_H, 0xffffff)
      .setOrigin(0)
      .setDepth(10)
      .setBlendMode(Phaser.BlendModes.MULTIPLY);
  }

  private button(label: string, run: () => void): void {
    const y = 366 + this.buttons.length * 56;
    const i = this.buttons.length;
    const frame = panel(this, 24, y, GAME_W - 48, 46).setDepth(19);
    const text = pixelText(this, GAME_W / 2, y + 23, label, {
      scale: 2,
      align: 'center',
      origin: [0.5, 0.5],
    }).setDepth(20);
    hitArea(this, 24, y, GAME_W - 48, 46, () => {
      this.selected = i;
      this.highlight();
      run();
    }).setDepth(21);
    this.buttons.push({ label: text, frame, y, run });
  }

  private highlight(): void {
    this.buttons.forEach((b, i) => b.label.setTint(col(i === this.selected ? 'kaya' : 'bone')));
  }

  /** Starting over throws the saved game away, so ask twice. */
  private askNew(): void {
    if (this.save && !this.confirming) {
      this.confirming = true;
      setPixelText(this.buttons[this.buttons.length - 1]!.label, t('title.confirm'));
      return;
    }
    void this.start(true);
  }

  private key(code: string, repeat: boolean): void {
    const n = this.buttons.length;
    if (code === 'ArrowDown' || code === 'KeyS') this.selected = (this.selected + 1) % n;
    else if (code === 'ArrowUp' || code === 'KeyW') this.selected = (this.selected + n - 1) % n;
    else if ((code === 'Enter' || code === 'Space') && !repeat) this.buttons[this.selected]!.run();
    this.highlight();
  }

  private async start(fresh: boolean): Promise<void> {
    if (this.starting) return;
    this.starting = true;
    const content = runtime.content!;
    runtime.session =
      !fresh && this.save
        ? await resume(content, this.save)
        : await newGame(content, FLAGS.seed ?? String(Date.now()));
    this.scene.start('District', {}); // replaces the last start data
  }

  override update(time: number): void {
    // A whole day passes in about twenty seconds; still if motion is reduced.
    const minute = reduceMotion() ? 19 * 60 : (7 * 60 + time * 0.072) % 1440;
    this.tint.setFillStyle(dayTint(minute, 0));
    const glow = lightLevel(minute, 0);
    for (const l of this.windows) l.setAlpha(glow);
  }
}
