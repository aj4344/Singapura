// Screen-space UI over the district: HUD, dialogue box, new-card popup and the book button.
// All UI words come from content/strings via t(); dialogue and card text from their files.
import Phaser from 'phaser';
import { wrapText } from '../../art/font';
import { frameOf } from '../../art/textures';
import { Conversation } from '../../dialogue/runner';
import { t } from '../../i18n';
import type { Card, Dialogue, Resident } from '../../shared/types';
import { dayName, formatTime, isWeekend, timeOfDay } from '../../sim/clock';
import { hitArea, panel } from '../../ui/widgets';
import { onKeyDown } from '../../ui/keys';
import { lineHeight, pixelText, setPixelText } from '../../ui/text';
import { GAME_H, GAME_W } from '../constants';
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
  private hintBox: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('UI');
  }

  /** True while the world should not take input. */
  get blocking(): boolean {
    return (
      !!this.talk || !!this.popup || this.scene.isActive('Book') || this.scene.isActive('MrtMap')
    );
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

  create(): void {
    this.session = runtime.session!;
    this.talk = null;
    this.popup = null;
    this.box = null;
    this.choiceLayer = null;
    this.body = null;
    this.hintBox = null;

    panel(this, 2, 2, GAME_W - 4, 34);
    hitArea(this, 0, 0, GAME_W, 38, () => {}); // taps on the bar are not walks
    this.clock = pixelText(this, 10, 10, '', { scale: 2 });
    this.weather = this.icon(128, 19, 'icon/ui_sun');
    this.weatherLabel = pixelText(this, 140, 10, '', { scale: 2, color: 'sky' });
    this.icon(220, 19, 'icon/ui_card');
    this.count = pixelText(this, 234, 10, '', { scale: 2, color: 'kaya' });

    panel(this, GAME_W - 48, GAME_H - 46, 44, 42);
    this.icon(GAME_W - 26, GAME_H - 25, 'icon/ui_book').setScale(2);
    hitArea(this, GAME_W - 48, GAME_H - 46, 44, 42, () => this.openBook());

    panel(this, GAME_W - 96, GAME_H - 46, 44, 42);
    this.icon(GAME_W - 74, GAME_H - 25, 'icon/ui_map').setScale(2);
    hitArea(this, GAME_W - 96, GAME_H - 46, 44, 42, () => this.district.openMap());

    if (this.inIntro()) this.skipButton();
    this.banner();
    // The arrival hall opens with a conversation, so its hint waits until that is over.
    if (!this.inIntro() && !this.session.flags.has('hint_controls')) {
      this.session.flags.add('hint_controls');
      this.hint(t(this.touch ? 'hint.touch' : 'hint.keys'));
    }

    onKeyDown(this, (e) => this.key(e.code, e.repeat));
  }

  private icon(x: number, y: number, name: string): Phaser.GameObjects.Image {
    const f = frameOf(name);
    return this.add.image(x, y, f.key, f.frame);
  }

  private banner(): void {
    const meta = this.session.content.districts[this.session.district]!.meta;
    const box = this.add.container(0, 0, [
      panel(this, 44, 56, GAME_W - 88, 56, 'night', 'kaya'),
      pixelText(this, GAME_W / 2, 74, meta.name, {
        scale: 2,
        color: 'kaya',
        align: 'center',
        origin: [0.5, 0.5],
      }),
      pixelText(this, GAME_W / 2, 96, meta.subtitle, {
        scale: 2,
        align: 'center',
        origin: [0.5, 0.5],
      }),
    ]);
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

  /** Still in the arrival hall on a new game. */
  private inIntro(): boolean {
    const meta = this.session.content.districts[this.session.district]!.meta;
    return !!meta.intro && !this.session.flags.has('intro_done');
  }

  private skipButton(): void {
    const w = 140;
    const x = GAME_W - w - 4;
    panel(this, x, 40, w, 30, 'night', 'kaya');
    pixelText(this, x + w / 2, 55, t('button.skip'), {
      scale: 2,
      align: 'center',
      origin: [0.5, 0.5],
    });
    hitArea(this, x, 40, w, 30, () => this.skipIntro());
  }

  private skipIntro(): void {
    if (this.blocking) return;
    const to = this.session.content.districts[this.session.district]!.meta.introTo!;
    this.session.flags.add('intro_done');
    this.scene.stop('District');
    this.scene.start('Transit', { district: to });
  }

  private hint(text: string): void {
    this.hintBox?.destroy();
    const rows = wrapText(text, GAME_W - 32, 2).length;
    const h = rows * lineHeight(2) + 16;
    const y = GAME_H - 54 - h;
    const box = this.add.container(0, 0, [
      panel(this, 8, y, GAME_W - 16, h),
      pixelText(this, 18, y + 9, text, { scale: 2, maxWidth: GAME_W - 36 }),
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
    this.talk = { resident, conversation, pages: [], page: 0, typed: 0, selected: 0 };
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
  }

  private showNode(): void {
    const talk = this.talk!;
    // One line of dialogue per page; long lines split so they never leave the box.
    const scale = textScale();
    const perPage = Math.floor((GAME_H - 8 - TEXT_TOP) / lineHeight(scale));
    talk.pages = talk.conversation.lines.flatMap((line) => {
      const rows = wrapText(line, TEXT_WIDTH, scale);
      const out: string[] = [];
      for (let i = 0; i < rows.length; i += perPage) out.push(rows.slice(i, i + perPage).join(' '));
      return out;
    });
    talk.page = 0;
    talk.typed = 0;
    talk.selected = 0;
    this.clearChoices();
  }

  private clearChoices(): void {
    this.choiceLayer?.destroy();
    this.choiceLayer = null;
  }

  private drawChoices(): void {
    const talk = this.talk!;
    const choices = talk.conversation.choices;
    this.clearChoices();
    const h = 30;
    const top = BOX_TOP - choices.length * h - 2;
    this.choiceLayer = this.add.container(
      0,
      0,
      choices.flatMap((choice, i) => {
        const y = top + i * h;
        const on = i === talk.selected;
        return [
          panel(this, 8, y, GAME_W - 16, h - 2, on ? 'kaya' : 'night', on ? 'bone' : 'teal'),
          pixelText(this, 18, y + 6, choice, { scale: 2, color: on ? 'ink' : 'bone' }),
          hitArea(this, 8, y, GAME_W - 16, h - 2, () => this.choose(i)),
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
    this.session.sim.commands.talkEnd(this.talk.resident.id);
    this.talk = null;
    this.clearChoices();
    this.box?.destroy();
    this.box = null;
    this.body = null;
    if (this.inIntro()) {
      const meta = this.session.content.districts[this.session.district]!.meta;
      const to = this.session.content.districts[meta.introTo!]!.meta.name;
      this.hint(`${t('intro.toTrain')} ${t('intro.pick', { station: to })}`);
    }
  }

  private showCard(card: Card): void {
    const icon = this.icon(GAME_W / 2, 208, `icon/${card.icon}`).setScale(4);
    this.popup = this.add.container(0, 0, [
      panel(this, 24, 130, GAME_W - 48, 190, 'night', 'kaya'),
      pixelText(this, GAME_W / 2, 154, t('card.new'), {
        scale: 2,
        color: 'kaya',
        align: 'center',
        origin: [0.5, 0.5],
      }),
      icon,
      pixelText(this, GAME_W / 2, 266, card.title, {
        scale: 2,
        align: 'center',
        origin: [0.5, 0.5],
        maxWidth: GAME_W - 72,
      }),
      pixelText(this, GAME_W / 2, 300, t('card.close'), {
        scale: 2,
        color: 'teal',
        align: 'center',
        origin: [0.5, 0.5],
      }),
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

  private closeCard(): void {
    if (this.time.now - this.openedAt < 250) return;
    this.popup?.destroy();
    this.popup = null;
  }

  private key(code: string, repeat: boolean): void {
    if (this.scene.isActive('Book') || this.scene.isActive('MrtMap')) return;
    const ok = code === 'KeyE' || code === 'Space' || code === 'Enter';
    if (this.popup) {
      if (!repeat && (ok || code === 'Escape')) this.closeCard();
      return;
    }
    if (!this.talk) {
      if (repeat) return;
      if (ok) this.district.talkNearby();
      else if (code === 'KeyB') this.openBook();
      else if (code === 'KeyM') this.district.openMap();
      return;
    }
    const n = this.choiceLayer ? this.talk.conversation.choices.length : 0;
    if (code === 'Escape') this.leave();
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
      talk.typed = Math.min(page.length, talk.typed + (delta / 1000) * CHARS_PER_SECOND);
      // Wrap the whole page first so words don't jump lines while typing.
      const wrapped = wrapText(page, TEXT_WIDTH, textScale()).join('\n');
      setPixelText(this.body, wrapped.slice(0, Math.floor(talk.typed)));
      if (this.typedOut() && this.lastPage() && talk.conversation.choices.length > 0) {
        if (!this.choiceLayer) this.drawChoices();
      }
    }
  }
}
