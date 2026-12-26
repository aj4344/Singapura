import Phaser from 'phaser';
import { t } from '../../i18n';
import type { ContentBundle } from '../../shared/types';
import { pixelText } from '../../ui/text';
import { GAME_H, GAME_W } from '../constants';
import { FLAGS } from '../flags';
import { runtime } from '../runtime';
import { Session } from '../session';
import { hitArea } from '../../ui/widgets';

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

export class TitleScene extends Phaser.Scene {
  private starting = false;

  constructor() {
    super('Title');
  }

  create(): void {
    this.starting = false;
    const centred = (y: number, text: string, color: 'kaya' | 'bone' | 'teal', scale: 2 | 3 = 2) =>
      pixelText(this, GAME_W / 2, y, text, {
        scale,
        color,
        align: 'center',
        origin: [0.5, 0.5],
        maxWidth: 260,
      });
    centred(200, t('title.name'), 'kaya', 3);
    centred(240, t('title.tagline'), 'bone');
    centred(340, t('title.start'), 'teal');
    hitArea(this, 0, 0, GAME_W, GAME_H, () => void this.start());
    this.input.keyboard?.on('keydown-ENTER', () => void this.start());
    this.input.keyboard?.on('keydown-SPACE', () => void this.start());
  }

  private async start(): Promise<void> {
    if (this.starting) return;
    this.starting = true;
    const seed = FLAGS.seed ?? String(Date.now());
    runtime.session = await newGame(runtime.content!, seed);
    this.scene.start('District');
  }
}
