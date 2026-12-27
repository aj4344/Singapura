// The developer panel, only with ?debug=1. Never part of normal play.
import Phaser from 'phaser';
import { t } from '../../i18n';
import { pixelText, setPixelText } from '../../ui/text';
import { hitArea, panel } from '../../ui/widgets';
import { hudLayout } from '../hud-layout';
import { runtime } from '../runtime';
import type { UIScene } from './UIScene';

const W = 150;
const ROW = 24;

export class DebugScene extends Phaser.Scene {
  private stats!: Phaser.GameObjects.BitmapText;
  private speed!: Phaser.GameObjects.BitmapText;

  constructor() {
    super('Debug');
  }

  create(): void {
    const session = runtime.session!;
    const top = hudLayout().below;
    panel(this, 2, top, W, 2 * ROW + 4 * ROW + 8, 'ink', 'pink');
    this.stats = pixelText(this, 8, top + 6, '', { scale: 2, color: 'mint' });
    const row = (i: number, label: string, run: () => void) => {
      const y = top + 6 + (i + 2) * ROW;
      const text = pixelText(this, 8, y, label, { scale: 2 });
      hitArea(this, 2, y - 3, W, ROW, run);
      return text;
    };
    this.speed = row(0, '', () => {
      session.speed = session.speed === 1 ? 4 : session.speed === 4 ? 16 : 1;
    });
    row(1, t('debug.district'), () => this.nextDistrict());
    row(2, t('debug.rain'), () => {
      const { sim } = session;
      sim.commands.forceWeather(sim.state.forcedWeather === 'rain' ? null : 'rain');
    });
    row(3, t('debug.cards'), () => {
      for (const c of session.content.cards) session.cards.add(c.id);
    });
  }

  private nextDistrict(): void {
    const session = runtime.session!;
    // Not over an open dialogue or menu: it would be left behind.
    if ((this.scene.get('UI') as UIScene).blocking) return;
    const ids = Object.keys(session.content.districts).sort();
    const to = ids[(ids.indexOf(session.district) + 1) % ids.length]!;
    this.scene.stop('UI');
    this.scene.stop('District');
    this.scene.start('Transit', { district: to });
  }

  override update(): void {
    const session = runtime.session!;
    const all = Object.values(session.sim.state.residents);
    const here = all.filter((r) => r.district === session.district && !r.hidden).length;
    setPixelText(
      this.stats,
      `${t('debug.fps', { value: Math.round(this.game.loop.actualFps) })}\n` +
        t('debug.residents', { here, all: all.length }),
    );
    setPixelText(this.speed, t('debug.speed', { value: session.speed }));
  }
}
