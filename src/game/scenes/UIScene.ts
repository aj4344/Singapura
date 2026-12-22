// Runs above the district: HUD, dialogue box, card pop-ups, the arrival banner and short notices.
import Phaser from 'phaser';
import type { DialogueRunner } from '../../dialogue/runner';
import { t } from '../../i18n';
import type { Resident } from '../../shared/types';
import { DialogueBox } from '../../ui/dialogueBox';
import { Hud } from '../../ui/hud';
import { pixelText } from '../../ui/text';
import { icon, panel } from '../../ui/widgets';
import { GAME_H, GAME_W } from '../constants';
import { session } from '../runtime';
import { reduceMotion } from '../settings';

const CARD_MS = 3600;

export class UIScene extends Phaser.Scene {
  private hud: Hud | null = null;
  private box: DialogueBox | null = null;
  private note: Phaser.GameObjects.Container | null = null;
  private card: Phaser.GameObjects.Container | null = null;
  private banner: Phaser.GameObjects.Container | null = null;
  private helped = false;

  constructor() {
    super('UI');
  }

  create(): void {
    this.hud = null;
    this.box = null;
    this.note = null;
    this.card = null;
    this.banner = null;
    this.events.once(
      Phaser.Scenes.Events.SHUTDOWN,
      session().onCard((id) => this.showCard(id)),
    );
  }

  get dialogueOpen(): boolean {
    return this.box !== null;
  }

  dialogueKey(code: string): void {
    this.box?.key(code);
  }

  dialogueSnapshot(): ReturnType<DialogueBox['snapshot']> | null {
    return this.box?.snapshot() ?? null;
  }

  openDialogue(resident: Resident, runner: DialogueRunner, onClose: () => void): void {
    this.note?.destroy();
    this.note = null;
    this.banner?.destroy();
    this.banner = null;
    this.box = new DialogueBox(this, resident, runner, () => {
      this.box?.destroy();
      this.box = null;
      onClose();
    });
  }

  openBook(): void {
    if (this.box) return;
    this.scene.pause('District');
    this.scene.pause();
    this.scene.launch('CultureBook');
  }

  /** The district is ready: show the HUD, its name, then how to play (once). */
  arrive(name: string, subtitle: string): void {
    this.hud = new Hud(this, session(), name, () => this.openBook());
    const title = pixelText(this, GAME_W / 2, 130, name, {
      scale: 3,
      color: 'kaya',
      origin: [0.5, 0],
      align: 'center',
    });
    const sub = pixelText(this, GAME_W / 2, 166, subtitle, {
      scale: 2,
      origin: [0.5, 0],
      align: 'center',
    });
    const w = Math.max(title.width, sub.width) + 36;
    const back = panel(this, (GAME_W - w) / 2, 116, w, 82);
    const banner = this.add.container(0, 0, [back, title, sub]);
    this.banner = banner;
    this.leave(banner, 2300, () => {
      this.banner = null;
      if (this.helped) return;
      this.helped = true;
      this.toast(t(this.sys.game.device.input.touch ? 'hud.helpTouch' : 'hud.helpKeys'), 6000);
    });
  }

  /** A short notice at the bottom of the screen, clear of the HUD and the action. */
  toast(text: string, ms = 3200): void {
    this.note?.destroy();
    const label = pixelText(this, GAME_W / 2, 0, text, {
      scale: 2,
      maxWidth: GAME_W - 44,
      align: 'center',
      origin: [0.5, 0],
    });
    const h = label.height + 18;
    const top = GAME_H - 8 - h;
    label.setY(Math.round(top + 11));
    const back = panel(this, 8, top, GAME_W - 16, h);
    const note = this.add.container(0, 0, [back, label]);
    this.note = note;
    this.leave(note, ms, () => {
      if (this.note === note) this.note = null;
    });
  }

  private showCard(id: string): void {
    const s = session();
    const card = s.content.cards.find((c) => c.id === id);
    if (!card) return;
    this.note?.destroy();
    this.note = null;
    this.card?.destroy();
    const w = GAME_W - 32;
    const title = pixelText(this, 60 - w / 2, 32, card.title, {
      scale: 2,
      color: 'ink',
      maxWidth: w - 74,
    });
    const h = Math.max(64, 32 + title.height + 14);
    const parts = [
      panel(this, -w / 2, 0, w, h, 'panel_light'),
      icon(this, 14 - w / 2, 14, card.icon, 2),
      pixelText(this, 60 - w / 2, 12, t('hud.newCard'), { scale: 2, color: 'orchid' }),
      title,
    ];
    const pop = this.add.container(GAME_W / 2, 64, parts);
    this.card = pop;
    this.hud?.celebrate();
    if (!reduceMotion()) {
      pop.setScale(0.4);
      this.tweens.add({ targets: pop, scale: 1, duration: 380, ease: 'Back.easeOut' });
    }
    this.leave(pop, CARD_MS, () => {
      if (this.card === pop) this.card = null;
      if (s.cards.size === s.content.cards.length) this.toast(t('hud.allCards'), 5000);
    });
  }

  /** Fade something out after a while, then remove it. */
  private leave(target: Phaser.GameObjects.Container, ms: number, then: () => void): void {
    this.time.delayedCall(ms, () => {
      if (!target.active) return;
      this.tweens.add({
        targets: target,
        alpha: 0,
        duration: reduceMotion() ? 1 : 260,
        onComplete: () => {
          target.destroy();
          then();
        },
      });
    });
  }

  override update(now: number, deltaMs: number): void {
    this.hud?.update();
    this.box?.update(Math.min(deltaMs, 100) / 1000, now);
  }
}
