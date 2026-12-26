import Phaser from 'phaser';
import { buildTextures } from '../../art/textures';
import { loadStrings, t } from '../../i18n';
import { pixelText } from '../../ui/text';
import { loadContent } from '../content';
import { restoreSettings } from '../persist';
import { FLAGS } from '../flags';
import { installRotateHint } from '../rotate-hint';
import { runtime } from '../runtime';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    const { bundle, errors } = loadContent();
    buildTextures(this, { residents: bundle?.residents ?? [] });
    if (!bundle || errors.length > 0) {
      // Content errors are a developer problem: show them plainly instead of a broken game.
      console.error('Content errors', errors);
      pixelText(this, 8, 8, ['Content errors:', ...errors.slice(0, 12)].join('\n'), {
        color: 'red',
        maxWidth: 272,
        scale: 2,
      });
      return;
    }
    loadStrings(bundle.strings);
    runtime.content = bundle;
    restoreSettings();
    installRotateHint(t('rotate.hint'));
    this.scene.start(FLAGS.art ? 'ArtGallery' : 'Title');
  }
}
