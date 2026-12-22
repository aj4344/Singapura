import Phaser from 'phaser';
import { t } from '../../i18n';
import { onKeyPress } from '../../ui/keys';
import { pixelText } from '../../ui/text';
import { panel } from '../../ui/widgets';
import { GAME_H, GAME_W } from '../constants';
import { FLAGS } from '../flags';
import { Onboarding } from '../onboarding';
import { runtime } from '../runtime';
import { GameSession } from '../session';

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
    const content = runtime.content!;
    const s = new GameSession(content, seed);
    runtime.session = s;
    // New players land at the airport; ?fresh goes straight to the neighbourhood.
    const [airport, d] = Object.entries(content.districts).find(([, x]) => x.meta.intro)!;
    const intro = d.meta.intro!;
    if (FLAGS.fresh) {
      s.transportCard = true;
      this.scene.start('District', { district: intro.nextDistrict });
      return;
    }
    s.onboarding = new Onboarding({ district: airport, ...intro });
    this.scene.start('District', { district: airport, spot: intro.start });
  }
}
