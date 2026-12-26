// The Culture Book: one page per district, with cards collected so far and hints for the rest.
import Phaser from 'phaser';
import { wrapText } from '../../art/font';
import { frameOf } from '../../art/textures';
import { col } from '../../art/palette';
import { t } from '../../i18n';
import type { Card } from '../../shared/types';
import { onKeyDown } from '../../ui/keys';
import { lineHeight, pixelText } from '../../ui/text';
import { hitArea, panel } from '../../ui/widgets';
import { bookPages, paginate, type BookPage } from '../book';
import { findLead } from '../guide';
import { GAME_H, GAME_W } from '../constants';
import { runtime } from '../runtime';
import { textScale } from '../settings';
import type { Session } from '../session';

const COLS = 2;
const CARD_W = 136;
const CARD_H = 86;
const BODY_TOP = 112;
const BODY_BOTTOM = GAME_H - 64;

export class CultureBookScene extends Phaser.Scene {
  private session!: Session;
  private pages: BookPage[] = [];
  private page = 0;
  private selected = 0;
  private open: Card | null = null;
  private textPage = 0;
  private textPages = 1;

  constructor() {
    super('Book');
  }

  create(): void {
    this.session = runtime.session!;
    this.pages = bookPages(this.session.content.cards);
    // Open at the district the player is standing in.
    this.page = Math.max(
      0,
      this.pages.findIndex((p) => p.district === this.session.district),
    );
    this.selected = 0;
    this.open = null;
    this.draw();
    onKeyDown(this, (e) => this.key(e.code, e.repeat));
  }

  private get cards(): Card[] {
    return this.pages[this.page]!.cards;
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

  private button(x: number, w: number, label: string, onTap: () => void): void {
    panel(this, x, GAME_H - 44, w, 36);
    pixelText(this, x + w / 2, GAME_H - 26, label, {
      scale: 2,
      color: 'kaya',
      align: 'center',
      origin: [0.5, 0.5],
    });
    hitArea(this, x, GAME_H - 44, w, 36, onTap);
  }

  private draw(): void {
    this.children.removeAll(true);
    this.add.rectangle(0, 0, GAME_W, GAME_H, col('night')).setOrigin(0).setInteractive();
    if (this.open) this.drawCard(this.open);
    else this.drawGrid();
  }

  private drawGrid(): void {
    const { content, cards } = this.session;
    const page = this.pages[this.page]!;
    const got = page.cards.filter((c) => cards.has(c.id)).length;
    const name = content.districts[page.district]!.meta.name;
    this.centred(10, t('book.title'), 'kaya');
    this.centred(36, t('book.page', { district: name, got, total: page.cards.length }), 'teal');
    this.centred(
      GAME_H - 70,
      t('book.total', { got: cards.size, all: content.cards.length }),
      'bone',
    );
    page.cards.forEach((card, i) => {
      const x = 6 + (i % COLS) * (CARD_W + 4);
      const y = 62 + Math.floor(i / COLS) * (CARD_H + 4);
      const has = cards.has(card.id);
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
    this.button(4, 62, '<', () => this.turn(-1));
    this.button(72, GAME_W - 144, t('book.close'), () => this.close());
    this.button(GAME_W - 66, 62, '>', () => this.turn(1));
  }

  private drawCard(card: Card): void {
    const has = this.session.cards.has(card.id);
    panel(this, 4, 4, GAME_W - 8, GAME_H - 56, 'night', 'kaya');
    this.icon(GAME_W / 2, 46, has ? `icon/${card.icon}` : 'icon/ui_lock', 3);
    this.textPages = 1;
    if (!has) {
      this.centred(90, t('book.locked'), 'kaya');
      this.centred(130, card.hint);
      this.drawLead(card, 130 + wrapText(card.hint, GAME_W - 32, 2).length * lineHeight(2) + 20);
    } else {
      this.centred(78, card.title, 'kaya');
      // Body and tip as one column of rows, split over pages when the text is large.
      const scale = textScale();
      const rows = [
        ...wrapText(card.body, GAME_W - 28, scale).map((text) => ({ text, tip: false })),
        { text: '', tip: false },
        { text: t('book.tryIt'), tip: true },
        ...wrapText(card.tryIt, GAME_W - 28, scale).map((text) => ({ text, tip: false })),
      ];
      const pages = paginate(rows, Math.floor((BODY_BOTTOM - BODY_TOP) / lineHeight(scale)));
      this.textPages = pages.length;
      pages[this.textPage]!.forEach((row, i) =>
        pixelText(this, 14, BODY_TOP + i * lineHeight(scale), row.text, {
          scale,
          color: row.tip ? 'teal' : 'bone',
        }),
      );
    }
    const more = this.textPage < this.textPages - 1;
    this.button(72, GAME_W - 144, t(more ? 'book.more' : 'book.back'), () => this.forward());
  }

  /** Who to go and find for a locked card, and where they are right now. */
  private drawLead(card: Card, y: number): void {
    const { content } = this.session;
    const lead = findLead(card, this.session.guide());
    const who = content.residents.find((r) => r.id === lead.resident)!;
    // The hint describes the card's own teacher; anyone else is named as another who knows.
    const key = who.id === card.taughtBy ? 'book.ask' : 'book.also';
    const ask = t(key, { name: who.name, title: who.title });
    const district = lead.district ? content.districts[lead.district]!.meta.name : '';
    this.centred(y, ask, 'teal');
    const rows = wrapText(ask, GAME_W - 32, 2).length;
    this.centred(y + rows * lineHeight(2) + 8, t(`book.lead_${lead.state}`, { district }));
  }

  private turn(d: number): void {
    this.page = (this.page + d + this.pages.length) % this.pages.length;
    this.selected = 0;
    this.draw();
  }

  private show(i: number): void {
    this.selected = i;
    this.open = this.cards[i] ?? null;
    this.textPage = 0;
    this.draw();
  }

  /** Next page of a long card, then back to the grid. */
  private forward(): void {
    if (this.textPage < this.textPages - 1) this.textPage++;
    else this.open = null;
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
      if (ok && !repeat) this.forward();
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
    const next = this.selected + d;
    if (next >= 0 && next < this.cards.length) {
      this.selected = next;
      return this.draw();
    }
    // Stepping past either end turns the page.
    this.turn(Math.sign(d));
    if (d < 0) {
      this.selected = this.cards.length - 1;
      this.draw();
    }
  }
}
