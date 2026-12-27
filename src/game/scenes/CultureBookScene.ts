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

// Two cards across at the normal size; one across, four to a screen, when text is large.
const COLS = 2;
const CARD_W = 136;
const CARD_H = 86;
const ROW_W = GAME_W - 12;
const ROW_H = 80;
const ROWS_PER_PAGE = 4;
const TITLE_Y = 78;
const BODY_BOTTOM = GAME_H - 64;

interface Row {
  text: string;
  color: 'bone' | 'teal';
}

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
    this.pages = bookPages(this.session.content.cards, this.large ? ROWS_PER_PAGE : Infinity);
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

  private get large(): boolean {
    return textScale() === 3;
  }

  private get cols(): number {
    return this.large ? 1 : COLS;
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
      color,
      align: 'center',
      origin: [0.5, 0],
      maxWidth: GAME_W - 32,
    });
  }

  private button(x: number, w: number, label: string, onTap: () => void): void {
    panel(this, x, GAME_H - 44, w, 36);
    pixelText(this, x + w / 2, GAME_H - (this.large ? 23 : 26), label, {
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
    const all = content.cards.filter((c) => c.district === page.district);
    const got = all.filter((c) => cards.has(c.id)).length;
    const name = content.districts[page.district]!.meta.name;
    this.centred(10, t('book.title'), 'kaya');
    this.centred(
      14 + lineHeight(),
      t('book.page', { district: name, got, total: all.length }),
      'teal',
    );
    this.centred(
      GAME_H - 48 - lineHeight(),
      t('book.total', { got: cards.size, all: content.cards.length }),
    );
    page.cards.forEach((card, i) => this.drawEntry(card, i));
    this.button(4, 62, '<', () => this.turn(-1));
    this.button(72, GAME_W - 144, t('book.close'), () => this.close());
    this.button(GAME_W - 66, 62, '>', () => this.turn(1));
  }

  /** One card in the list: a tile two across, or a full-width row when text is large. */
  private drawEntry(card: Card, i: number): void {
    const has = this.session.cards.has(card.id);
    const icon = has ? `icon/${card.icon}` : 'icon/ui_lock';
    const label = has ? card.title : t('book.locked');
    const color = has ? 'bone' : 'sky';
    const [w, h] = this.large ? [ROW_W, ROW_H] : [CARD_W, CARD_H];
    const x = 6 + (i % this.cols) * (CARD_W + 4);
    const y = this.large ? 88 + i * (ROW_H + 4) : 62 + Math.floor(i / COLS) * (CARD_H + 4);
    panel(this, x, y, w, h, has ? 'night' : 'ink', i === this.selected ? 'kaya' : 'teal');
    if (this.large) {
      this.icon(x + 26, y + h / 2, icon, 2);
      pixelText(this, x + 52, y + h / 2 + 3, label, { color, origin: [0, 0.5], maxWidth: w - 56 });
    } else {
      this.icon(x + w / 2, y + 22, icon, 2);
      pixelText(this, x + w / 2, y + 42, label, {
        color,
        align: 'center',
        origin: [0.5, 0],
        maxWidth: w - 8,
      });
    }
    hitArea(this, x, y, w, h, () => this.show(i));
  }

  private drawCard(card: Card): void {
    const has = this.session.cards.has(card.id);
    panel(this, 4, 4, GAME_W - 8, GAME_H - 56, 'night', 'kaya');
    this.icon(GAME_W / 2, 46, has ? `icon/${card.icon}` : 'icon/ui_lock', 3);
    if (has) this.drawCollected(card);
    else this.drawLocked(card);
    const more = this.textPage < this.textPages - 1;
    this.button(72, GAME_W - 144, t(more ? 'book.more' : 'book.back'), () => this.forward());
  }

  private wrap(text: string, width: number, color: Row['color'] = 'bone'): Row[] {
    return wrapText(text, width, textScale()).map((line) => ({ text: line, color }));
  }

  /** Body text from `top` down, split over pages if it does not fit. */
  private drawRows(top: number, rows: Row[], centred: boolean): void {
    const pages = paginate(rows, Math.floor((BODY_BOTTOM - top) / lineHeight()));
    this.textPages = pages.length;
    pages[this.textPage]!.forEach((row, i) => {
      const y = top + i * lineHeight();
      if (centred) this.centred(y, row.text, row.color);
      else pixelText(this, 14, y, row.text, { color: row.color });
    });
  }

  private drawCollected(card: Card): void {
    this.centred(TITLE_Y, card.title, 'kaya');
    const title = wrapText(card.title, GAME_W - 32, textScale()).length * lineHeight();
    this.drawRows(
      TITLE_Y + title + 12,
      [
        ...this.wrap(card.body, GAME_W - 28),
        { text: '', color: 'bone' },
        { text: t('book.tryIt'), color: 'teal' },
        ...this.wrap(card.tryIt, GAME_W - 28),
      ],
      false,
    );
  }

  /** The hint, then who to go and find and where they are right now. */
  private drawLocked(card: Card): void {
    const { content } = this.session;
    const lead = findLead(card, this.session.guide());
    const who = content.residents.find((r) => r.id === lead.resident)!;
    // The hint describes the card's own teacher; anyone else is named as another who knows.
    const key = who.id === card.taughtBy ? 'book.ask' : 'book.also';
    const district = lead.district ? content.districts[lead.district]!.meta.name : '';
    this.centred(90, t('book.locked'), 'kaya');
    this.drawRows(
      90 + lineHeight() + 18,
      [
        ...this.wrap(card.hint, GAME_W - 32),
        { text: '', color: 'bone' },
        ...this.wrap(t(key, { name: who.name, title: who.title }), GAME_W - 32, 'teal'),
        ...this.wrap(t(`book.lead_${lead.state}`, { district }), GAME_W - 32),
      ],
      true,
    );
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
      ArrowUp: -this.cols,
      ArrowDown: this.cols,
      KeyA: -1,
      KeyD: 1,
      KeyW: -this.cols,
      KeyS: this.cols,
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
