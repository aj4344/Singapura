// The Culture Book (PRD §6): cards in a grid grouped by district. Locked cards are greyed out
// and give a hint; found cards open to their explanation and a tip to try.
import Phaser from 'phaser';
import { col } from '../../art/palette';
import { t } from '../../i18n';
import type { ColorName } from '../../shared/ids';
import type { Card } from '../../shared/types';
import { onKeyPress } from '../../ui/keys';
import { pixelText } from '../../ui/text';
import { icon, panel, setPanelStyle } from '../../ui/widgets';
import { GAME_H, GAME_W } from '../constants';
import { session } from '../runtime';

const M = 8;
const COLS = 4;
const CELL = 64;
const GAP = 5;
const HEADER_H = 60;

interface Cell {
  card: Card;
  box: Phaser.GameObjects.NineSlice;
  y: number;
}

/** Show only a card picture's outline, as a teaser for what is still to be found. */
function silhouette(pic: Phaser.GameObjects.Image, colour: ColorName, alpha: number): void {
  pic.setTint(col(colour)).setTintMode(Phaser.TintModes.FILL).setAlpha(alpha);
}

export class CultureBookScene extends Phaser.Scene {
  private cells: Cell[] = [];
  private selected = 0;
  private list!: Phaser.GameObjects.Container;
  private detail: Phaser.GameObjects.Container | null = null;
  private contentH = 0;
  private dragged = 0;

  constructor() {
    super('CultureBook');
  }

  create(): void {
    this.cells = [];
    this.selected = 0;
    this.detail = null;
    this.dragged = 0;
    const s = session();
    this.add.rectangle(0, 0, GAME_W, GAME_H, col('night')).setOrigin(0).setInteractive();
    this.list = this.add.container(0, 0);

    let y = HEADER_H + 10;
    for (const [id, d] of Object.entries(s.content.districts)) {
      const cards = s.content.cards.filter((c) => c.district === id);
      if (cards.length === 0) continue;
      this.list.add(pixelText(this, M + 2, y, d.meta.name, { scale: 2, color: 'sky' }));
      y += 24;
      cards.forEach((card, i) => {
        const cx = M + (i % COLS) * (CELL + GAP);
        const cy = y + Math.floor(i / COLS) * (CELL + GAP);
        this.addCell(card, cx, cy, s.cards.has(card.id));
      });
      y += Math.ceil(cards.length / COLS) * (CELL + GAP) + 12;
    }
    this.contentH = y;

    // The header is drawn over the list so long lists scroll underneath it.
    this.add.rectangle(0, 0, GAME_W, HEADER_H, col('night')).setOrigin(0);
    icon(this, M + 2, 10, 'ui_book', 2);
    pixelText(this, 48, 10, t('book.title'), { scale: 2, color: 'kaya' });
    pixelText(this, 48, 32, t('book.count', { n: s.cards.size, total: s.content.cards.length }), {
      scale: 2,
    });
    const close = panel(this, GAME_W - M - 40, 8, 40, 40, 'button').setInteractive({
      useHandCursor: true,
    });
    icon(this, GAME_W - M - 28, 20, 'ui_close').setTint(col('bone'));
    close.on('pointerdown', () => this.close());

    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.isDown || this.detail) return;
      this.dragged += Math.abs(p.y - p.prevPosition.y);
      this.scrollBy(p.y - p.prevPosition.y);
    });
    this.input.on('pointerdown', () => (this.dragged = 0));
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => {
      if (!this.detail) this.scrollBy(-dy * 0.4);
    });
    onKeyPress(this, (e) => this.key(e.code));
    this.select(0);
  }

  private addCell(card: Card, x: number, y: number, found: boolean): void {
    const i = this.cells.length;
    const box = panel(this, x, y, CELL, CELL, 'button_dark').setInteractive({
      useHandCursor: true,
    });
    const pic = icon(this, x + 16, y + 14, card.icon, 2);
    const parts: Phaser.GameObjects.GameObject[] = [box, pic];
    if (!found) {
      silhouette(pic, 'sky', 0.4);
      parts.push(icon(this, x + CELL - 24, y + CELL - 26, 'ui_lock'));
    }
    box.on('pointerup', () => {
      if (this.dragged > 8 || this.detail) return;
      this.select(i);
      this.open(card);
    });
    this.list.add(parts);
    this.cells.push({ card, box, y });
  }

  private scrollBy(dy: number): void {
    const min = Math.min(0, GAME_H - this.contentH - 8);
    this.list.y = Math.round(Math.max(min, Math.min(0, this.list.y + dy)));
  }

  private select(i: number): void {
    if (this.cells.length === 0) return;
    this.selected = Math.max(0, Math.min(this.cells.length - 1, i));
    this.cells.forEach((c, j) =>
      setPanelStyle(c.box, j === this.selected ? 'panel_light' : 'button_dark'),
    );
    const y = this.cells[this.selected]!.y + this.list.y;
    if (y < HEADER_H + 30) this.scrollBy(HEADER_H + 34 - y);
    if (y + CELL > GAME_H - 8) this.scrollBy(GAME_H - 12 - y - CELL);
  }

  private open(card: Card): void {
    const found = session().cards.has(card.id);
    const x = M + 14;
    const w = GAME_W - M * 2 - 28;
    const parts: Phaser.GameObjects.GameObject[] = [];
    const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => {
      parts.push(o);
      return o;
    };
    const top = 24;
    const shade = this.add.rectangle(0, 0, GAME_W, GAME_H, col('ink'), 0.72).setOrigin(0);
    shade.setInteractive().on('pointerdown', () => this.shut());
    const pic = add(icon(this, x, top + 14, card.icon, 2));
    if (!found) silhouette(pic, 'ink', 0.45);
    const title = add(
      pixelText(this, x + 44, top + 16, found ? card.title : t('book.locked'), {
        scale: 2,
        color: 'orchid',
        maxWidth: w - 44,
      }),
    );
    let y = Math.max(top + 56, title.y + title.height + 14);
    const section = (heading: string | null, text: string) => {
      if (heading) {
        add(pixelText(this, x, y, heading, { scale: 2, color: 'leaf' }));
        y += 22;
      }
      const b = add(pixelText(this, x, y, text, { scale: 2, color: 'ink', maxWidth: w }));
      y += b.height + 14;
    };
    if (found) {
      section(null, card.body);
      section(t('book.tryIt'), card.tryIt);
    } else section(t('book.hint'), card.hint);
    const back = panel(this, M, top, GAME_W - M * 2, y - top + 6, 'panel_light');
    this.detail = this.add.container(0, 0, [shade, back, ...parts]);
  }

  private shut(): void {
    this.detail?.destroy();
    this.detail = null;
  }

  private key(code: string): void {
    if (this.detail) {
      this.shut();
      return;
    }
    if (code === 'Escape' || code === 'KeyB') this.close();
    else if (code === 'ArrowRight' || code === 'KeyD') this.select(this.selected + 1);
    else if (code === 'ArrowLeft' || code === 'KeyA') this.select(this.selected - 1);
    else if (code === 'ArrowDown' || code === 'KeyS') this.select(this.selected + COLS);
    else if (code === 'ArrowUp' || code === 'KeyW') this.select(this.selected - COLS);
    else if (code === 'Enter' || code === 'Space' || code === 'KeyE')
      this.open(this.cells[this.selected]!.card);
  }

  private close(): void {
    this.scene.resume('UI');
    this.scene.resume('District');
    this.scene.stop();
  }
}
