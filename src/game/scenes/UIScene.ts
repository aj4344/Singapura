// Runs above the district: HUD, dialogue box, card pop-ups, the arrival banner and short notices.
import Phaser from 'phaser';
import type { DialogueRunner } from '../../dialogue/runner';
import { t } from '../../i18n';
import type { Resident } from '../../shared/types';
import { DialogueBox } from '../../ui/dialogueBox';
import { Hud } from '../../ui/hud';
import { pixelText } from '../../ui/text';
import { icon, panel } from '../../ui/widgets';
import { textWidth } from '../../ui/text';
import { GAME_H, GAME_W } from '../constants';
import { session } from '../runtime';
import { reduceMotion } from '../settings';
import type { DistrictScene } from './DistrictScene';
import type { MrtMapData } from './MrtMapScene';

const CARD_MS = 3600;

export interface Arrival {
  name: string;
  subtitle: string;
  onMap: () => void;
  /** Offer to skip the introduction. */
  onSkip: (() => void) | null;
}

export class UIScene extends Phaser.Scene {
  private hud: Hud | null = null;
  private box: DialogueBox | null = null;
  private note: Phaser.GameObjects.Container | null = null;
  private card: Phaser.GameObjects.Container | null = null;
  private banner: Phaser.GameObjects.Container | null = null;
  /** A new player's next step: stays until it is done. */
  private tip: Phaser.GameObjects.Container | null = null;
  private tipHeight = 0;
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
    this.tip = null;
    this.tipHeight = 0;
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
    this.tip?.setVisible(false);
    this.box = new DialogueBox(this, resident, runner, () => {
      this.box?.destroy();
      this.box = null;
      this.tip?.setVisible(true);
      onClose();
    });
  }

  openBook(): void {
    if (this.box) return;
    this.scene.pause('District');
    this.scene.pause();
    this.scene.launch('CultureBook');
    this.events.once(Phaser.Scenes.Events.RESUME, () =>
      (this.scene.get('District') as DistrictScene).bookRead(),
    );
  }

  openMap(data: MrtMapData): void {
    if (this.box) return;
    this.scene.pause('District');
    this.scene.pause();
    this.scene.launch('MrtMap', data);
  }

  /** The district is ready: show the HUD, its name, then how to play (once). */
  arrive({ name, subtitle, onMap, onSkip }: Arrival): void {
    this.hud = new Hud(this, session(), name, { book: () => this.openBook(), map: onMap });
    if (onSkip) this.skipButton(onSkip);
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
      // New players are shown the ropes one step at a time instead.
      if (this.helped || session().onboarding) return;
      this.helped = true;
      this.toast(t(this.sys.game.device.input.touch ? 'hud.helpTouch' : 'hud.helpKeys'), 6000);
    });
  }

  private skipButton(onSkip: () => void): void {
    const label = t('hud.skipIntro');
    const w = textWidth(label, 2) + 20;
    const button = panel(this, 6, 62, w, 40, 'button_dark').setInteractive({ useHandCursor: true });
    button.on('pointerdown', onSkip);
    pixelText(this, 16, 74, label, { scale: 2 });
  }

  /** What a new player could try next, or null when there is nothing to suggest. */
  hint(text: string | null): void {
    this.tip?.destroy();
    this.tip = null;
    this.tipHeight = 0;
    if (!text) return;
    const label = pixelText(this, 44, 0, text, { scale: 2, maxWidth: GAME_W - 70 });
    const h = Math.max(38, label.height + 18);
    const top = GAME_H - 8 - h;
    label.setY(Math.round(top + (h - label.height) / 2 + 2));
    const back = panel(this, 8, top, GAME_W - 16, h);
    this.tip = this.add.container(0, 0, [
      back,
      icon(this, 18, top + h / 2 - 8, 'ui_sparkle'),
      label,
    ]);
    this.tipHeight = h + 6;
    this.tip.setVisible(!this.box);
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
    const top = GAME_H - 8 - h - this.tipHeight;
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
    this.popUp(card.icon, t('hud.newCard'), card.title, () => {
      if (s.cards.size === s.content.cards.length) this.toast(t('hud.allCards'), 5000);
    });
    this.hud?.celebrate();
  }

  /** Something was handed to the player. */
  showItem(iconName: string, heading: string, text: string): void {
    this.popUp(iconName, heading, text, () => undefined);
  }

  private popUp(iconName: string, heading: string, text: string, then: () => void): void {
    this.note?.destroy();
    this.note = null;
    this.card?.destroy();
    const w = GAME_W - 32;
    const title = pixelText(this, 60 - w / 2, 32, text, {
      scale: 2,
      color: 'ink',
      maxWidth: w - 74,
    });
    const h = Math.max(64, 32 + title.height + 14);
    const parts = [
      panel(this, -w / 2, 0, w, h, 'panel_light'),
      icon(this, 14 - w / 2, 14, iconName, 2),
      pixelText(this, 60 - w / 2, 12, heading, { scale: 2, color: 'orchid' }),
      title,
    ];
    const pop = this.add.container(GAME_W / 2, 64, parts);
    this.card = pop;
    if (!reduceMotion()) {
      pop.setScale(0.4);
      this.tweens.add({ targets: pop, scale: 1, duration: 380, ease: 'Back.easeOut' });
    }
    this.leave(pop, CARD_MS, () => {
      if (this.card === pop) this.card = null;
      then();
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
