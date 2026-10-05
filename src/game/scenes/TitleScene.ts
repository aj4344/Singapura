import Phaser from 'phaser';
import { t } from '../../i18n';
import { pixelText } from '../../ui/text';
import { GAME_W } from '../constants';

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
  }
}
