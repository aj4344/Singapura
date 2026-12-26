// The Culture Book: cards collected so far, and hints for the locked ones.
import Phaser from 'phaser';
import { frameOf } from '../../art/textures';
import { col } from '../../art/palette';
import { t } from '../../i18n';
import type { Card } from '../../shared/types';
import { onKeyDown } from '../../ui/keys';
import { pixelText } from '../../ui/text';
import { hitArea, panel } from '../../ui/widgets';
import { GAME_H, GAME_W } from '../constants';
import { runtime } from '../runtime';
import type { Session } from '../session';

const COLS = 2;
const CARD_W = 136;
const CARD_H = 90;

export class CultureBookScene extends Phaser.Scene {
  private session!: Session;
  private selected = 0;
  private open: Card | null = null;

  constructor() {
    super('Book');
  }

  create(): void {
    this.session = runtime.session!;
    this.selected = 0;
    this.open = null;
    this.draw();
    onKeyDown(this, (e) => this.key(e.code, e.repeat));
  }

  private get cards(): Card[] {
    return this.session.content.cards;
  }

  private icon(x: number, y: number, name: string, scale: number): void {
    const f = frameOf(name);
    this.add.image(x, y, f.key, f.frame).setScale(scale);
  }

  private centred(y: number, text: string, color: 'bone' | 'kaya' | 'teal' = 'bone'): void {
    pixelText(this, GAME_W / 2, y, text, {
      scale: 2,
      color,
      align: 'center',
      origin: [0.5, 0],
      maxWidth: GAME_W - 32,
    });
  }

  private button(label: string, onTap: () => void): void {
    panel(this, 72, GAME_H - 44, GAME_W - 144, 36);
    this.centred(GAME_H - 35, label, 'kaya');
    hitArea(this, 72, GAME_H - 44, GAME_W - 144, 36, onTap);
  }

  private draw(): void {
    this.children.removeAll(true);
    this.add.rectangle(0, 0, GAME_W, GAME_H, col('night')).setOrigin(0).setInteractive();
    if (this.open) this.drawCard(this.open);
    else this.drawGrid();
  }

  private drawGrid(): void {
    const meta = this.session.content.districts[this.session.district]!.meta;
    const got = this.session.cards.size;
    this.centred(10, t('book.title'), 'kaya');
    this.centred(
      36,
      t('book.count', { district: meta.name, got, total: this.cards.length }),
      'teal',
    );
    this.cards.forEach((card, i) => {
      const x = 6 + (i % COLS) * (CARD_W + 4);
      const y = 66 + Math.floor(i / COLS) * (CARD_H + 6);
      const has = this.session.cards.has(card.id);
      const on = i === this.selected;
      panel(this, x, y, CARD_W, CARD_H, has ? 'night' : 'ink', on ? 'kaya' : 'teal');
      this.icon(x + CARD_W / 2, y + 22, has ? `icon/${card.icon}` : 'icon/ui_lock', 2);
      pixelText(this, x + CARD_W / 2, y + 42, has ? card.title : t('book.locked'), {
        scale: 2,
        color: has ? 'bone' : 'sky',
        align: 'center',
        origin: [0.5, 0],
        maxWidth: CARD_W - 8,
      });
      hitArea(this, x, y, CARD_W, CARD_H, () => this.show(i));
    });
    this.button(t('book.close'), () => this.close());
  }

  private drawCard(card: Card): void {
    const has = this.session.cards.has(card.id);
    panel(this, 4, 4, GAME_W - 8, GAME_H - 56, 'night', 'kaya');
    this.icon(GAME_W / 2, 46, has ? `icon/${card.icon}` : 'icon/ui_lock', 3);
    if (!has) {
      this.centred(90, t('book.locked'), 'kaya');
      this.centred(130, card.hint);
    } else {
      this.centred(78, card.title, 'kaya');
      const body = pixelText(this, 14, 112, card.body, { scale: 2, maxWidth: GAME_W - 28 });
      const y = 112 + body.height + 14;
      pixelText(this, 14, y, t('book.tryIt'), { scale: 2, color: 'teal' });
      pixelText(this, 14, y + 24, card.tryIt, { scale: 2, maxWidth: GAME_W - 28 });
    }
    this.button(t('book.back'), () => this.back());
  }

  private show(i: number): void {
    this.selected = i;
    this.open = this.cards[i] ?? null;
    this.draw();
  }

  private back(): void {
    this.open = null;
    this.draw();
  }

  private close(): void {
    this.session.paused = false;
    this.scene.stop();
  }

  private key(code: string, repeat: boolean): void {
    if (code === 'KeyB' && !repeat) return this.close();
    if (code === 'Escape' && !repeat) return this.open ? this.back() : this.close();
    const ok = code === 'Enter' || code === 'Space' || code === 'KeyE';
    if (this.open) {
      if (ok && !repeat) this.back();
      return;
    }
    if (ok && !repeat) return this.show(this.selected);
    const step: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -COLS,
      ArrowDown: COLS,
      KeyA: -1,
      KeyD: 1,
      KeyW: -COLS,
      KeyS: COLS,
    };
    const d = step[code];
    if (d === undefined) return;
    this.selected = (this.selected + d + this.cards.length) % this.cards.length;
    this.draw();
  }
}
