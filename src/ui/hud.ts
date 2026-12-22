// The heads-up display: day and time, weather, district name, and the Culture Book button with
// the number of cards found.
import type Phaser from 'phaser';
import { frameOf } from '../art/textures';
import { GAME_W } from '../game/constants';
import type { GameSession } from '../game/session';
import { t } from '../i18n';
import { dayName, formatTime } from '../sim/clock';
import { pixelText, textWidth } from './text';
import { icon, panel } from './widgets';

const M = 6;
const BOOK_H = 40;

export class Hud {
  private readonly clock: Phaser.GameObjects.BitmapText;
  private readonly sky: Phaser.GameObjects.Image;
  private readonly count: Phaser.GameObjects.BitmapText;
  private readonly book: Phaser.GameObjects.Image;
  private last = '';

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly session: GameSession,
    districtName: string,
    on: { book: () => void; map: () => void },
  ) {
    // HUD text stays at 2×: it is glanceable, and 3× would cover the street.
    const nameW = textWidth(districtName, 2);
    const w = Math.max(136, nameW + 20);
    panel(scene, M, M, w, 52);
    this.sky = icon(scene, M + 9, M + 7, 'ui_sun');
    this.clock = pixelText(scene, M + 30, M + 9, '', { scale: 2 });
    pixelText(scene, M + 10, M + 29, districtName, { scale: 2, color: 'sky' });

    const total = session.content.cards.length;
    const label = t('hud.cards', { n: total, total });
    const bw = 16 + textWidth(label, 2) + 28;
    const x = GAME_W - M - bw;
    const button = panel(scene, x, M, bw, BOOK_H, 'button').setInteractive({ useHandCursor: true });
    button.on('pointerdown', on.book);
    this.book = icon(scene, x + 9, M + 11, 'ui_book');
    const mx = GAME_W - M - BOOK_H;
    const my = M + BOOK_H + 4;
    const map = panel(scene, mx, my, BOOK_H, BOOK_H, 'button').setInteractive({
      useHandCursor: true,
    });
    map.on('pointerdown', on.map);
    icon(scene, mx + 12, my + 11, 'ui_map');
    this.count = pixelText(scene, x + 30, M + 13, '', { scale: 2, color: 'ink' });
  }

  update(): void {
    const { state } = this.session.sim;
    // Show five-minute steps: a clock that flickers every frame is hard to read.
    const minute = Math.floor(state.minute / 5) * 5;
    const night = state.minute >= 19 * 60 || state.minute < 6 * 60;
    const sky =
      state.weather === 'rain'
        ? 'ui_rain'
        : state.weather === 'cloudy'
          ? 'ui_cloud'
          : night
            ? 'ui_moon'
            : 'ui_sun';
    const cards = this.session.cards.size;
    const key = `${state.day}|${minute}|${sky}|${cards}`;
    if (key === this.last) return;
    this.last = key;
    this.clock.setText(`${t(`day.${dayName(state.day)}`)} ${formatTime(minute)}`);
    this.sky.setFrame(frameOf(`icon/${sky}`).frame);
    this.count.setText(t('hud.cards', { n: cards, total: this.session.content.cards.length }));
  }

  /** A small hop when a card arrives. */
  celebrate(): void {
    this.scene.tweens.add({
      targets: this.book,
      y: this.book.y - 5,
      duration: 110,
      yoyo: true,
      repeat: 2,
    });
  }
}
