// Screen-space UI over the district: HUD, dialogue box, new-card popup and the book button.
// All UI words come from content/strings via t(); dialogue and card text from their files.
import Phaser from 'phaser';
import { wrapText } from '../../art/font';
import { frameOf } from '../../art/textures';
import type { ChatTurn } from '../../dialogue/providers';
import { Conversation } from '../../dialogue/runner';
import { t } from '../../i18n';
import type { Card, Dialogue, Resident } from '../../shared/types';
import { dayName, formatTime, isWeekend, timeOfDay } from '../../sim/clock';
import { hitArea, panel } from '../../ui/widgets';
import { onKeyDown } from '../../ui/keys';
import { lineHeight, pixelText, setPixelText, textWidth } from '../../ui/text';
import { paginate } from '../book';
import { canSleep } from '../night';
import { GAME_H, GAME_W } from '../constants';
import { FLAGS } from '../flags';
import { hudLayout } from '../hud-layout';
import { saveNow } from '../persist';
import { runtime } from '../runtime';
import { reduceMotion, textScale } from '../settings';
import type { Session } from '../session';
import type { DistrictScene } from './DistrictScene';

const BOX_TOP = 292;
const TEXT_TOP = BOX_TOP + 82;
const TEXT_WIDTH = 264;
const CHARS_PER_SECOND = 45;

interface Talk {
  resident: Resident;
  conversation: Conversation;
  pages: string[];
  page: number;
  typed: number;
  selected: number;
  /** Free-text chat so far (only with a chat endpoint). */
  history: ChatTurn[];
  /** Showing a typed reply rather than a scripted node. */
  free: boolean;
}

export class UIScene extends Phaser.Scene {
  private session!: Session;
  private talk: Talk | null = null;
  private popup: Phaser.GameObjects.Container | null = null;
  private box: Phaser.GameObjects.Container | null = null;
  private choiceLayer: Phaser.GameObjects.Container | null = null;
  private body: Phaser.GameObjects.BitmapText | null = null;
  private clock!: Phaser.GameObjects.BitmapText;
  private count!: Phaser.GameObjects.BitmapText;
  private weather!: Phaser.GameObjects.Image;
  private weatherLabel!: Phaser.GameObjects.BitmapText;
  private openedAt = 0;
  private quiet = false;
  private typing: HTMLInputElement | null = null;
  private hintBox: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('UI');
  }

  /** True while the world should not take input. */
  get blocking(): boolean {
    return !!this.talk || !!this.popup || !!this.typing || this.overlayOpen();
  }

  private overlayOpen(): boolean {
    return ['Book', 'MrtMap', 'Pause'].some((key) => this.scene.isActive(key));
  }

  /** What the dialogue box is showing, for the e2e test. */
  get talking(): { resident: string; text: string; choices: string[] } | null {
    if (!this.talk) return null;
    return {
      resident: this.talk.resident.id,
      text: this.talk.pages[this.talk.page] ?? '',
      choices: this.talk.conversation.choices,
    };
  }

  /** `quiet`: the HUD is only being redrawn, so no arrival banner. */
  create(data: { quiet?: boolean } = {}): void {
    this.quiet = !!data.quiet;
    this.session = runtime.session!;
    this.talk = null;
    this.popup = null;
    this.box = null;
    this.choiceLayer = null;
    this.body = null;
    this.hintBox = null;
    this.typing = null;
    this.events.once('shutdown', () => this.stopTyping());

    this.drawTopBar();

    panel(this, GAME_W - 48, GAME_H - 46, 44, 42);
    this.icon(GAME_W - 26, GAME_H - 25, 'icon/ui_book').setScale(2);
    hitArea(this, GAME_W - 48, GAME_H - 46, 44, 42, () => this.openBook());

    panel(this, GAME_W - 96, GAME_H - 46, 44, 42);
    this.icon(GAME_W - 74, GAME_H - 25, 'icon/ui_map').setScale(2);
    hitArea(this, GAME_W - 96, GAME_H - 46, 44, 42, () => this.district.openMap());

    panel(this, 4, GAME_H - 46, 44, 42);
    this.icon(26, GAME_H - 25, 'icon/ui_pause').setScale(2);
    hitArea(this, 4, GAME_H - 46, 44, 42, () => this.openPause());

    if (FLAGS.debug) {
      this.scene.launch('Debug');
      this.scene.bringToTop('Debug');
    }
    if (this.session.inIntro) this.skipButton();
    if (!this.quiet) this.banner();
    // The arrival hall opens with a conversation, so its hint waits until that is over.
    if (!this.session.inIntro && !this.session.flags.has('hint_controls')) {
      this.session.flags.add('hint_controls');
      this.hint(t(this.touch ? 'hint.touch' : 'hint.keys'));
    }

    onKeyDown(this, (e) => this.key(e.code, e.repeat));
  }

  /** Clock, weather and card count, with the district's name under them. */
  private drawTopBar(): void {
    const hud = hudLayout();
    panel(this, 2, 2, GAME_W - 4, hud.barHeight);
    // taps on the bar are not walks
    hitArea(this, 0, 0, GAME_W, hud.barHeight + 4, () => {});
    if (hud.large) {
      this.clock = pixelText(this, 10, 6, '');
      this.icon(20, 54, 'icon/ui_card').setScale(2);
      this.count = pixelText(this, 34, 38, '', { color: 'kaya' });
      this.weather = this.icon(152, 54, 'icon/ui_sun').setScale(2);
      this.weatherLabel = pixelText(this, 168, 38, '', { color: 'sky' });
    } else {
      this.clock = pixelText(this, 10, 10, '');
      this.weather = this.icon(128, 19, 'icon/ui_sun');
      this.weatherLabel = pixelText(this, 140, 10, '', { color: 'sky' });
      this.icon(220, 19, 'icon/ui_card');
      this.count = pixelText(this, 234, 10, '', { color: 'kaya' });
    }
    const place = this.session.content.districts[this.session.district]!.meta.name;
    panel(this, 2, hud.stripY, textWidth(place) + 14, hud.stripHeight);
    pixelText(this, 9, hud.stripY + 3, place, { color: 'sky' });
  }

  private icon(x: number, y: number, name: string): Phaser.GameObjects.Image {
    const f = frameOf(name);
    return this.add.image(x, y, f.key, f.frame);
  }

  private banner(): void {
    const meta = this.session.content.districts[this.session.district]!.meta;
    const hud = hudLayout();
    const w = GAME_W - (hud.large ? 16 : 88);
    const y = hud.large ? hud.below + (this.session.inIntro ? 40 : 4) : 98;
    const centred = (text: string, color: 'kaya' | 'bone') =>
      pixelText(this, GAME_W / 2, 0, text, {
        color,
        align: 'center',
        origin: [0.5, 0],
        maxWidth: w - 16,
      });
    const name = centred(meta.name, 'kaya').setY(y + 9);
    const sub = centred(meta.subtitle, 'bone').setY(y + 13 + name.height);
    const back = panel(
      this,
      (GAME_W - w) / 2,
      y,
      w,
      name.height + sub.height + 22,
      'night',
      'kaya',
    );
    const box = this.add.container(0, 0, [back, name, sub]);
    this.tweens.add({
      targets: box,
      alpha: 0,
      delay: 2500,
      duration: 500,
      onComplete: () => box.destroy(),
    });
  }

  private get district(): DistrictScene {
    return this.scene.get('District') as DistrictScene;
  }

  private get touch(): boolean {
    return this.sys.game.device.input.touch;
  }

  private skipButton(): void {
    const w = textWidth(t('button.skip')) + 22;
    const x = GAME_W - w - 4;
    const { large, below } = hudLayout();
    const h = large ? 40 : 30;
    panel(this, x, below, w, h, 'night', 'kaya');
    pixelText(this, x + w / 2, below + h / 2, t('button.skip'), {
      align: 'center',
      origin: [0.5, 0.5],
    });
    hitArea(this, x, below, w, h, () => this.skipIntro());
  }

  private skipIntro(): void {
    if (this.blocking) return;
    const to = this.session.content.districts[this.session.district]!.meta.introTo!;
    this.session.flags.add('intro_done');
    this.scene.stop('District');
    this.scene.start('Transit', { district: to });
  }

  /** A short explanation, shown the first time it becomes useful. */
  tip(kind: 'talk' | 'book' | 'map' | 'sleep'): void {
    const flag = `hint_${kind}`;
    if (this.session.flags.has(flag) || this.hintBox?.active || this.blocking) return;
    this.session.flags.add(flag);
    this.hint(t(`hint.${kind}_${this.touch ? 'touch' : 'keys'}`));
  }

  private hint(text: string): void {
    this.hintBox?.destroy();
    const rows = wrapText(text, GAME_W - 32, textScale()).length;
    const h = rows * lineHeight() + 16;
    const y = GAME_H - 54 - h;
    const box = this.add.container(0, 0, [
      panel(this, 8, y, GAME_W - 16, h),
      pixelText(this, 18, y + 9, text, { maxWidth: GAME_W - 36 }),
    ]);
    this.hintBox = box;
    this.time.delayedCall(8000, () => box.destroy());
  }

  openBook(): void {
    if (this.blocking) return;
    this.session.paused = true;
    this.scene.launch('Book');
    this.scene.bringToTop('Book');
  }

  openPause(): void {
    if (this.blocking) return;
    this.session.paused = true;
    this.scene.launch('Pause');
    this.scene.bringToTop('Pause');
  }

  openDialogue(id: string): void {
    if (this.blocking) return;
    const { sim, content, cards, met, district } = this.session;
    const resident = content.residents.find((r) => r.id === id)!;
    const dialogue: Dialogue = content.dialogues[resident.dialogueId]!;
    const conversation = new Conversation(dialogue, {
      time: timeOfDay(sim.state.minute),
      weather: sim.state.weather,
      district,
      weekend: isWeekend(sim.state.day),
      cards,
      met: met.has(id),
    });
    if (conversation.done) return;
    met.add(id);
    sim.commands.talkStart(id);
    this.talk = {
      resident,
      conversation,
      pages: [],
      page: 0,
      typed: 0,
      selected: 0,
      history: [],
      free: false,
    };
    this.openedAt = this.time.now;
    this.drawBox();
    this.showNode();
  }

  private drawBox(): void {
    const r = this.talk!.resident;
    const face = this.icon(44, BOX_TOP + 44, `portrait/${r.id}`).setScale(2);
    this.body = pixelText(this, 12, TEXT_TOP, '', { maxWidth: TEXT_WIDTH });
    this.box = this.add.container(0, 0, [
      panel(this, 2, BOX_TOP, GAME_W - 4, GAME_H - BOX_TOP - 2),
      face,
      pixelText(this, 84, BOX_TOP + 10, r.name, { scale: 2, color: 'kaya' }),
      pixelText(this, 84, BOX_TOP + 34, r.title, { scale: 2, color: 'teal', maxWidth: 196 }),
      this.body,
      hitArea(this, 0, 0, GAME_W, GAME_H, () => this.advance()),
    ]);
    this.box.bringToTop(this.body);
    if (runtime.chat.freeText) {
      this.box.add([
        panel(this, GAME_W - 60, BOX_TOP + 54, 52, 26, 'night', 'kaya'),
        pixelText(this, GAME_W - 34, BOX_TOP + 67, t('chat.button'), {
          scale: 2,
          align: 'center',
          origin: [0.5, 0.5],
        }),
        hitArea(this, GAME_W - 60, BOX_TOP + 54, 52, 26, () => this.startTyping()),
      ]);
    }
  }

  /** A real text field over the canvas; game keys are released while it has focus. */
  private startTyping(): void {
    if (this.typing || !this.talk) return;
    const input = document.createElement('input');
    input.id = 'chat';
    input.maxLength = 200;
    input.placeholder = t('chat.placeholder');
    input.style.cssText =
      'position:fixed;left:8px;right:8px;bottom:8px;font-size:16px;padding:10px;z-index:10';
    document.body.appendChild(input);
    this.input.keyboard!.disableGlobalCapture();
    this.typing = input;
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') this.stopTyping();
      else if (e.key === 'Enter' && input.value.trim()) void this.send(input.value.trim());
    });
    input.focus();
  }

  private stopTyping(): void {
    if (!this.typing) return;
    this.typing.remove();
    this.typing = null;
    this.input.keyboard?.enableGlobalCapture();
    // Enter or Escape in the field must not also advance the dialogue.
    this.openedAt = this.time.now;
  }

  private async send(message: string): Promise<void> {
    const talk = this.talk;
    this.stopTyping();
    if (!talk) return;
    const { id, name, title, bio, dialogueId } = talk.resident;
    this.showReply(t('chat.thinking'));
    const reply = await runtime.chat.reply({
      resident: { id, name, title, bio },
      chatter: this.session.content.dialogues[dialogueId]!.chatter,
      history: talk.history.slice(-10),
      message,
    });
    talk.history.push({ from: 'player', text: message }, { from: 'resident', text: reply });
    if (this.talk === talk) this.showReply(reply);
  }

  private showReply(text: string): void {
    const talk = this.talk!;
    talk.free = true;
    talk.pages = this.pagesOf([text]);
    talk.page = 0;
    talk.typed = 0;
    this.clearChoices();
  }

  private showNode(): void {
    const talk = this.talk!;
    talk.free = false;
    talk.pages = this.pagesOf(talk.conversation.lines);
    talk.page = 0;
    talk.typed = 0;
    talk.selected = 0;
    this.clearChoices();
  }

  /** One line of dialogue per page; long lines split so they never leave the box. */
  private pagesOf(lines: readonly string[]): string[] {
    const scale = textScale();
    const perPage = Math.floor((GAME_H - 8 - TEXT_TOP) / lineHeight(scale));
    return lines.flatMap((line) =>
      paginate(wrapText(line, TEXT_WIDTH, scale), perPage).map((rows) => rows.join(' ')),
    );
  }

  private clearChoices(): void {
    this.choiceLayer?.destroy();
    this.choiceLayer = null;
  }

  private drawChoices(): void {
    const talk = this.talk!;
    const choices = talk.conversation.choices;
    this.clearChoices();
    // Each choice is as tall as its text needs (large text can take two rows).
    const scale = textScale();
    const heights = choices.map(
      (c) => wrapText(c, GAME_W - 36, scale).length * lineHeight(scale) + 8,
    );
    let y = BOX_TOP - heights.reduce((a, b) => a + b, 0) - 2;
    this.choiceLayer = this.add.container(
      0,
      0,
      choices.flatMap((choice, i) => {
        const h = heights[i]!;
        const at = y;
        y += h;
        const on = i === talk.selected;
        return [
          panel(this, 8, at, GAME_W - 16, h - 2, on ? 'kaya' : 'night', on ? 'bone' : 'teal'),
          pixelText(this, 18, at + 6, choice, {
            color: on ? 'ink' : 'bone',
            maxWidth: GAME_W - 36,
          }),
          hitArea(this, 8, at, GAME_W - 16, h - 2, () => this.choose(i)),
        ];
      }),
    );
  }

  private lastPage(): boolean {
    return !!this.talk && this.talk.page >= this.talk.pages.length - 1;
  }

  private typedOut(): boolean {
    return !!this.talk && this.talk.typed >= (this.talk.pages[this.talk.page]?.length ?? 0);
  }

  /** Card for the node being left, if it is new. */
  private collect(): Card | null {
    const id = this.talk?.conversation.unlock;
    if (!id || this.session.cards.has(id)) return null;
    this.session.cards.add(id);
    return this.session.content.cards.find((c) => c.id === id) ?? null;
  }

  advance(): void {
    const talk = this.talk;
    if (this.typing) return this.stopTyping(); // a tap outside the field closes it
    if (!talk || this.popup || this.time.now - this.openedAt < 120) return;
    if (!this.typedOut()) {
      talk.typed = talk.pages[talk.page]!.length;
      return;
    }
    if (!this.lastPage()) {
      talk.page++;
      talk.typed = 0;
      return;
    }
    if (talk.free) {
      this.showNode(); // back to the scripted conversation
      return;
    }
    if (talk.conversation.choices.length > 0) {
      this.choose(talk.selected);
      return;
    }
    const card = this.collect();
    talk.conversation.advance();
    this.afterStep(card);
  }

  choose(i: number): void {
    const talk = this.talk;
    if (!talk || this.popup) return;
    const card = this.collect();
    talk.conversation.choose(i);
    this.afterStep(card);
  }

  private afterStep(card: Card | null): void {
    if (this.talk!.conversation.done) this.closeDialogue();
    else this.showNode();
    if (card) this.showCard(card);
  }

  /** Walk away mid-conversation. A card being explained right now still counts. */
  private leave(): void {
    const card = this.collect();
    this.closeDialogue();
    if (card) this.showCard(card);
  }

  private closeDialogue(): void {
    if (!this.talk) return;
    this.stopTyping();
    this.session.sim.commands.talkEnd(this.talk.resident.id);
    this.talk = null;
    this.clearChoices();
    this.box?.destroy();
    this.box = null;
    this.body = null;
    if (this.session.inIntro) {
      const meta = this.session.content.districts[this.session.district]!.meta;
      const to = this.session.content.districts[meta.introTo!]!.meta.name;
      this.hint(`${t('intro.toTrain')} ${t('intro.pick', { station: to })}`);
    }
  }

  private showCard(card: Card): void {
    runtime.sound.play('unlock');
    saveNow();
    const centred = this.centredText(GAME_W - 64);
    const heading = centred(146, t('card.new'), 'kaya');
    const icon = this.icon(GAME_W / 2, 214, `icon/${card.icon}`).setScale(4);
    const title = centred(254, card.title, 'bone');
    const close = centred(title.y + title.height + 16, t('card.close'), 'teal');
    this.popup = this.add.container(0, 0, [
      panel(this, 24, 130, GAME_W - 48, close.y + close.height + 14 - 130, 'night', 'kaya'),
      heading,
      icon,
      title,
      close,
      hitArea(this, 0, 0, GAME_W, GAME_H, () => this.closeCard()),
    ]);
    this.openedAt = this.time.now;
    if (!reduceMotion())
      this.tweens.add({
        targets: icon,
        scale: { from: 1, to: 4 },
        duration: 350,
        ease: 'Back.out',
      });
  }

  /** Centred, wrapped popup text at the player's text size, placed by its top edge. */
  private centredText(maxWidth: number) {
    return (y: number, text: string, color: 'kaya' | 'bone' | 'teal') =>
      pixelText(this, GAME_W / 2, y, text, {
        color,
        align: 'center',
        origin: [0.5, 0],
        maxWidth,
      });
  }

  private closeCard(): void {
    if (this.time.now - this.openedAt < 250) return;
    this.popup?.destroy();
    this.popup = null;
    if (!this.checkClosing()) this.tip('book');
  }

  /** The warm closing card, once, when the last card is collected. */
  private checkClosing(): boolean {
    const { cards, content, flags } = this.session;
    if (this.popup || cards.size < content.cards.length || flags.has('closing_shown')) return false;
    flags.add('closing_shown');
    saveNow();
    runtime.sound.play('unlock');
    const centred = this.centredText(GAME_W - 56);
    const title = centred(100, t('closing.title'), 'kaya');
    const body = centred(title.y + title.height + 18, t('closing.body'), 'bone');
    const close = centred(body.y + body.height + 18, t('card.close'), 'teal');
    this.popup = this.add.container(0, 0, [
      panel(this, 14, 80, GAME_W - 28, close.y + close.height + 16 - 80, 'night', 'kaya'),
      title,
      body,
      close,
      hitArea(this, 0, 0, GAME_W, GAME_H, () => this.closeCard()),
    ]);
    this.openedAt = this.time.now;
    return true;
  }

  private key(code: string, repeat: boolean): void {
    if (this.typing || this.overlayOpen()) return;
    const ok = code === 'KeyE' || code === 'Space' || code === 'Enter';
    if (this.popup) {
      if (!repeat && (ok || code === 'Escape')) this.closeCard();
      return;
    }
    if (!this.talk) {
      if (repeat) return;
      if (code === 'Escape' || code === 'KeyP') this.openPause();
      else if (ok) this.district.talkNearby();
      else if (code === 'KeyB') this.openBook();
      else if (code === 'KeyM') this.district.openMap();
      return;
    }
    const n = this.choiceLayer ? this.talk.conversation.choices.length : 0;
    if (code === 'KeyT' && runtime.chat.freeText && !repeat) this.startTyping();
    else if (code === 'Escape') this.leave();
    else if (n && (code === 'ArrowUp' || code === 'KeyW')) this.select(this.talk.selected - 1, n);
    else if (n && (code === 'ArrowDown' || code === 'KeyS')) this.select(this.talk.selected + 1, n);
    else if (n && /^Digit[1-3]$/.test(code)) {
      const i = Number(code.slice(-1)) - 1;
      if (i < n) this.choose(i);
    } else if (ok && !repeat) this.advance();
  }

  private select(i: number, n: number): void {
    this.talk!.selected = (i + n) % n;
    this.drawChoices();
  }

  override update(_time: number, delta: number): void {
    const { sim, cards, content } = this.session;
    const { day, minute, weather } = sim.state;
    // Also covers cards that arrive without a popup to close (a loaded save, the debug panel).
    if (!this.blocking) this.checkClosing();
    if (!this.session.inIntro && canSleep(minute)) this.tip('sleep');
    setPixelText(
      this.clock,
      t('hud.time', { day: t(`day.${dayName(day)}`), time: formatTime(minute) }),
    );
    setPixelText(this.count, t('hud.cards', { got: cards.size, total: content.cards.length }));
    const night = minute < 6.5 * 60 || minute >= 19.5 * 60;
    const icon =
      weather === 'rain'
        ? 'icon/ui_rain'
        : weather === 'cloudy'
          ? 'icon/ui_cloud'
          : night
            ? 'icon/ui_moon'
            : 'icon/ui_sun';
    const f = frameOf(icon);
    this.weather.setTexture(f.key, f.frame);
    // Rain is named as well as drawn (never by colour or effect alone).
    setPixelText(this.weatherLabel, weather === 'clear' ? '' : t(`weather.${weather}`));

    const talk = this.talk;
    if (talk && this.body) {
      const page = talk.pages[talk.page] ?? '';
      const before = Math.floor(talk.typed / 4);
      talk.typed = Math.min(page.length, talk.typed + (delta / 1000) * CHARS_PER_SECOND);
      if (Math.floor(talk.typed / 4) > before)
        runtime.sound.play('blip', talk.resident.voice.pitch);
      // Wrap the whole page first so words don't jump lines while typing.
      const wrapped = wrapText(page, TEXT_WIDTH, textScale()).join('\n');
      setPixelText(this.body, wrapped.slice(0, Math.floor(talk.typed)));
      if (
        !talk.free &&
        this.typedOut() &&
        this.lastPage() &&
        talk.conversation.choices.length > 0
      ) {
        if (!this.choiceLayer) this.drawChoices();
      }
    }
  }
}
