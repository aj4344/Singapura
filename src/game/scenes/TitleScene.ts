import Phaser from 'phaser';
import { t } from '../../i18n';
import { onKeyPress } from '../../ui/keys';
import { pixelText } from '../../ui/text';
import { panel } from '../../ui/widgets';
import { GAME_H, GAME_W } from '../constants';
import { FLAGS } from '../flags';
import { runtime } from '../runtime';
import { GameSession } from '../session';

/** Until the airport arrival exists (M3), a new game starts at Teck Lim station. */
const FIRST_DISTRICT = 'teck_lim';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    pixelText(this, GAME_W / 2, 200, t('title.name'), {
      scale: 3,
      color: 'kaya',
      align: 'center',
      origin: [0.5, 0.5],
    });
    pixelText(this, GAME_W / 2, 240, t('title.tagline'), {
      color: 'bone',
      align: 'center',
      origin: [0.5, 0.5],
      maxWidth: 260,
    });
    panel(this, GAME_W / 2 - 60, 296, 120, 44, 'button');
    pixelText(this, GAME_W / 2, 317, t('title.start'), {
      color: 'ink',
      origin: [0.5, 0.5],
    });
    const touch = this.sys.game.device.input.touch;
    pixelText(this, GAME_W / 2, 360, t(touch ? 'title.startHintTouch' : 'title.startHintKeys'), {
      color: 'sky',
      origin: [0.5, 0.5],
    });
    this.add.zone(0, 0, GAME_W, GAME_H).setOrigin(0).setInteractive();
    this.input.once('pointerdown', () => this.begin());
    onKeyPress(this, (e) => {
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') this.begin();
    });
  }

  private begin(): void {
    if (this.scene.isActive('District')) return;
    const seed = FLAGS.seed ?? String(Math.floor(Math.random() * 1e9));
    runtime.session = new GameSession(runtime.content!, seed);
    this.scene.start('District', { district: FIRST_DISTRICT });
  }
}
