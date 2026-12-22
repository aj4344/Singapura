// The dialogue box (PRD §5): portrait, name and role, typewriter text split into pages, and up to
// three choices. Works with taps, Space/E/Enter, arrow keys and number keys.
import type Phaser from 'phaser';
import type { DialogueRunner } from '../dialogue/runner';
import { frameOf } from '../art/textures';
import { col } from '../art/palette';
import { GAME_H, GAME_W } from '../game/constants';
import { reduceMotion, textScale } from '../game/settings';
import type { Resident } from '../shared/types';
import { paginate } from './paginate';
import { lineHeight, pixelText } from './text';
import { icon, panel, setPanelStyle } from './widgets';

const MARGIN = 6;
const PAD = 12;
const PORTRAIT = 64;
const CHARS_PER_SECOND = 48;
/** Smallest comfortable touch target, in game pixels. */
const MIN_BUTTON_H = 38;

interface Choice {
  box: Phaser.GameObjects.NineSlice;
  label: Phaser.GameObjects.BitmapText;
}

export class DialogueBox {
  private readonly root: Phaser.GameObjects.Container;
  private readonly body: Phaser.GameObjects.BitmapText;
  private readonly more: Phaser.GameObjects.Image;
  private readonly top: number;
  private readonly textW = GAME_W - MARGIN * 2 - PAD * 2;
  private readonly linesPerPage: number;
  private pages: string[] = [];
  private page = 0;
  private shown = 0;
  private choices: Choice[] = [];
  private selected = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    resident: Resident,
    private readonly runner: DialogueRunner,
    private readonly onClose: () => void,
  ) {
    const lh = lineHeight();
    this.linesPerPage = textScale() === 3 ? 3 : 4;
    const h = PAD + PORTRAIT + 8 + this.linesPerPage * lh + 8;
    this.top = GAME_H - MARGIN - h;

    // A full-screen catcher: a tap anywhere continues, and nothing reaches the world behind.
    const catcher = scene.add.zone(0, 0, GAME_W, GAME_H).setOrigin(0).setInteractive();
    catcher.on('pointerdown', () => this.confirm(false));

    const box = panel(scene, MARGIN, this.top, GAME_W - MARGIN * 2, h);
    const px = MARGIN + PAD - 2;
    const py = this.top + PAD - 2;
    const f = frameOf(`portrait/${resident.id}`);
    const face = scene.add.image(px, py, f.key, f.frame).setOrigin(0).setScale(2);
    const tx = px + PORTRAIT + 10;
    const tw = GAME_W - MARGIN - PAD - tx;
    const name = pixelText(scene, tx, py + 4, resident.name, { color: 'kaya', maxWidth: tw });
    const title = pixelText(scene, tx, name.y + name.height + 4, resident.title, {
      color: 'sky',
      scale: 2,
      maxWidth: tw,
    });
    this.body = pixelText(scene, MARGIN + PAD, py + PORTRAIT + 8, '');
    this.more = icon(scene, GAME_W - MARGIN - PAD - 14, GAME_H - MARGIN - 22, 'ui_arrow_down');
    this.root = scene.add.container(0, 0, [catcher, box, face, name, title, this.body, this.more]);
    if (!reduceMotion()) {
      this.root.y = 40;
      this.root.alpha = 0;
      scene.tweens.add({
        targets: this.root,
        y: 0,
        alpha: 1,
        duration: 160,
        ease: 'Quad.easeOut',
      });
    }
    this.show();
  }

  /** Typewriter progress; call every frame. */
  update(dt: number, now: number): void {
    const text = this.pages[this.page]!;
    if (this.shown < text.length) {
      this.shown = Math.min(text.length, this.shown + CHARS_PER_SECOND * dt);
      this.body.setText(text.slice(0, Math.floor(this.shown)));
      if (this.shown >= text.length) this.typed();
    }
    const waiting = this.isTyped() && this.choices.length === 0;
    this.more.setVisible(waiting && (reduceMotion() || Math.floor(now / 400) % 2 === 0));
  }

  key(code: string): void {
    const n = this.choices.length;
    if (code === 'Space' || code === 'KeyE' || code === 'Enter') this.confirm(true);
    else if (n > 0 && (code === 'ArrowDown' || code === 'KeyS')) this.select(this.selected + 1);
    else if (n > 0 && (code === 'ArrowUp' || code === 'KeyW')) this.select(this.selected - 1);
    else if (/^(Digit|Numpad)[1-3]$/.test(code)) this.pick(Number(code.slice(-1)) - 1);
  }

  /** What is on screen now (browser tests read this). */
  snapshot(): { text: string; typed: boolean; choices: string[] } {
    const choices = this.choices.length > 0 ? this.runner.view()!.choices.map((c) => c.text) : [];
    return { text: this.pages[this.page] ?? '', typed: this.isTyped(), choices };
  }

  destroy(): void {
    this.scene.tweens.killTweensOf(this.root);
    this.root.destroy();
  }

  private isTyped(): boolean {
    return this.shown >= (this.pages[this.page]?.length ?? 0);
  }

  private show(): void {
    const view = this.runner.view();
    if (!view) {
      this.onClose();
      return;
    }
    this.pages = paginate(view.text, this.textW, textScale(), this.linesPerPage);
    this.page = 0;
    this.startPage();
  }

  private startPage(): void {
    this.shown = 0;
    this.body.setText('');
  }

  /** Finish the typewriter, then turn the page or move on. Choices need a deliberate pick. */
  private confirm(fromKeyboard: boolean): void {
    if (!this.isTyped()) {
      this.shown = this.pages[this.page]!.length;
      this.body.setText(this.pages[this.page]!);
      this.typed();
    } else if (this.page < this.pages.length - 1) {
      this.page++;
      this.startPage();
    } else if (this.choices.length > 0) {
      if (fromKeyboard) this.pick(this.selected);
    } else {
      this.runner.advance();
      this.show();
    }
  }

  private typed(): void {
    if (this.page < this.pages.length - 1) return;
    const options = this.runner.view()?.choices ?? [];
    if (options.length === 0) return;
    const w = GAME_W - MARGIN * 2;
    let y = this.top - 4;
    // Built from the bottom up so the stack always sits on top of the box.
    for (let i = options.length - 1; i >= 0; i--) {
      const label = pixelText(this.scene, MARGIN + 14, 0, options[i]!.text, { maxWidth: w - 28 });
      const h = Math.max(MIN_BUTTON_H, Math.ceil(label.height) + 18);
      y -= h;
      label.setY(Math.round(y + (h - label.height) / 2));
      const box = panel(this.scene, MARGIN, y, w, h, 'button_dark');
      box.setInteractive();
      box.on('pointerdown', () => this.pick(i));
      box.on('pointerover', () => this.select(i));
      this.root.add([box, label]);
      this.choices.unshift({ box, label });
      y -= 2;
    }
    this.select(0);
  }

  private select(i: number): void {
    const n = this.choices.length;
    if (n === 0) return;
    this.selected = ((i % n) + n) % n;
    this.choices.forEach((c, j) => {
      const on = j === this.selected;
      setPanelStyle(c.box, on ? 'button' : 'button_dark');
      c.label.setTint(col(on ? 'ink' : 'bone'));
    });
  }

  private pick(i: number): void {
    if (i < 0 || i >= this.choices.length) return;
    for (const c of this.choices) {
      c.box.destroy();
      c.label.destroy();
    }
    this.choices = [];
    this.selected = 0;
    this.runner.choose(i);
    this.show();
  }
}
