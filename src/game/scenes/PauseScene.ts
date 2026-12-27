// Pause and settings. The city is stopped while this is open.
import Phaser from 'phaser';
import { col } from '../../art/palette';
import { t } from '../../i18n';
import { onKeyDown } from '../../ui/keys';
import { pixelText } from '../../ui/text';
import { hitArea, panel } from '../../ui/widgets';
import { GAME_H, GAME_W } from '../constants';
import { canSleep } from '../night';
import { eraseSave, saveNow } from '../persist';
import { runtime } from '../runtime';
import { settings, textScale, updateSettings } from '../settings';

const ROWS = [
  'resume',
  'sleep',
  'sound',
  'volume',
  'music',
  'text',
  'motion',
  'controls',
  'reset',
] as const;
type RowId = (typeof ROWS)[number];
const ROW_H = 40;
const TOP = 96;

export class PauseScene extends Phaser.Scene {
  private selected = 0;
  private confirming = false;
  private help = false;
  private openedScale = 2;

  constructor() {
    super('Pause');
  }

  create(): void {
    this.selected = 0;
    this.confirming = false;
    this.help = false;
    this.openedScale = textScale();
    saveNow();
    this.draw();
    onKeyDown(this, (e) => this.key(e.code, e.repeat));
  }

  /** Sleeping is only offered at night, and never during the introduction. */
  private get rows(): RowId[] {
    const session = runtime.session!;
    const night = canSleep(session.sim.state.minute) && !session.inIntro;
    return ROWS.filter((row) => row !== 'sleep' || night);
  }

  private value(row: RowId): string {
    const s = settings();
    const onOff = (v: boolean) => t(v ? 'pause.on' : 'pause.off');
    if (row === 'sound') return t('pause.sound', { value: onOff(s.sound) });
    if (row === 'volume') return t('pause.volume', { value: Math.round(s.volume * 100) });
    if (row === 'music') return t('pause.music', { value: onOff(s.music) });
    if (row === 'text') return t('pause.text', { value: t(`pause.${s.textSize}`) });
    if (row === 'motion') return t('pause.motion', { value: onOff(s.reduceMotion) });
    if (row === 'reset') return t(this.confirming ? 'pause.confirm' : 'pause.reset');
    return t(`pause.${row}`);
  }

  private text(x: number, y: number, body: string, color: 'bone' | 'kaya' | 'ink' = 'bone') {
    return pixelText(this, x, y, body, {
      color,
      align: 'center',
      origin: [0.5, 0.5],
    });
  }

  private draw(): void {
    this.children.removeAll(true);
    this.add.rectangle(0, 0, GAME_W, GAME_H, col('ink')).setOrigin(0).setAlpha(0.6);
    hitArea(this, 0, 0, GAME_W, GAME_H, () => {}); // nothing reaches the world below
    panel(this, 2, 40, GAME_W - 4, GAME_H - 80, 'night', 'kaya');
    this.text(GAME_W / 2, 68, t('pause.title'), 'kaya');
    if (this.help) return this.drawHelp();
    this.rows.forEach((row, i) => {
      const y = TOP + i * ROW_H;
      const on = i === this.selected;
      panel(this, 14, y, GAME_W - 28, ROW_H - 6, 'night', on ? 'kaya' : 'teal');
      this.text(GAME_W / 2, y + 19, this.value(row), on ? 'kaya' : 'bone');
      hitArea(this, 14, y, GAME_W - 28, ROW_H - 6, () => {
        this.selected = i;
        this.run(row, 1);
      });
      if (row !== 'volume') return;
      for (const [x, sign, mark] of [
        [20, -1, '-'],
        [GAME_W - 52, 1, '+'],
      ] as const) {
        this.text(x + 16, y + 19, mark, 'kaya');
        hitArea(this, x, y, 32, ROW_H - 6, () => this.volume(sign));
      }
    });
  }

  private drawHelp(): void {
    const touch = this.sys.game.device.input.touch;
    pixelText(this, 18, 100, t(touch ? 'pause.help_touch' : 'pause.help_keys'), {
      maxWidth: GAME_W - 36,
    });
    panel(this, 72, GAME_H - 96, GAME_W - 144, 40);
    this.text(GAME_W / 2, GAME_H - 76, t('book.back'), 'kaya');
    hitArea(this, 72, GAME_H - 96, GAME_W - 144, 40, () => this.showHelp(false));
  }

  private showHelp(on: boolean): void {
    this.help = on;
    this.draw();
  }

  private volume(sign: number): void {
    const v = Math.round((settings().volume + sign * 0.1) * 10) / 10;
    this.change({ volume: Phaser.Math.Clamp(v, 0, 1) });
    runtime.sound.play('blip');
  }

  private change(patch: Parameters<typeof updateSettings>[0]): void {
    updateSettings(patch);
    saveNow();
    this.draw();
  }

  private run(row: RowId, direction: number): void {
    const s = settings();
    if (row !== 'reset') this.confirming = false;
    if (row === 'resume') return this.close();
    if (row === 'sleep') return this.sleep();
    if (row === 'sound') return this.change({ sound: !s.sound });
    if (row === 'volume') return this.volume(direction);
    if (row === 'music') return this.change({ music: !s.music });
    if (row === 'text')
      return this.change({ textSize: s.textSize === 'normal' ? 'large' : 'normal' });
    if (row === 'motion') return this.change({ reduceMotion: !s.reduceMotion });
    if (row === 'controls') return this.showHelp(true);
    if (!this.confirming) {
      this.confirming = true;
      return this.draw();
    }
    eraseSave();
    this.leaveWorld('Title');
  }

  private sleep(): void {
    const session = runtime.session!;
    session.sleep();
    session.paused = false;
    this.leaveWorld('District');
  }

  /** Tear the world down and start again at the title or in the street. */
  private leaveWorld(to: 'Title' | 'District'): void {
    this.scene.stop('Debug');
    this.scene.stop('UI');
    this.scene.stop('District');
    this.scene.start(to, {}); // not a train arrival, whatever the last start was
  }

  private close(): void {
    runtime.session!.paused = false;
    // The top bar is drawn once, so redraw it if the text size changed.
    if (textScale() !== this.openedScale) {
      this.scene.stop('Debug');
      this.scene.stop('UI');
      this.scene.launch('UI', { quiet: true });
    }
    this.scene.stop();
  }

  private key(code: string, repeat: boolean): void {
    if ((code === 'Escape' || code === 'KeyP') && !repeat)
      return this.help ? this.showHelp(false) : this.close();
    const ok = (code === 'Enter' || code === 'Space' || code === 'KeyE') && !repeat;
    if (this.help) {
      if (ok) this.showHelp(false);
      return;
    }
    const rows = this.rows;
    const n = rows.length;
    if (ok) return this.run(rows[this.selected]!, 1);
    if (code === 'ArrowDown' || code === 'KeyS') this.selected = (this.selected + 1) % n;
    else if (code === 'ArrowUp' || code === 'KeyW') this.selected = (this.selected + n - 1) % n;
    else if (code === 'ArrowLeft' || code === 'KeyA') return this.run(rows[this.selected]!, -1);
    else if (code === 'ArrowRight' || code === 'KeyD') return this.run(rows[this.selected]!, 1);
    else return;
    this.confirming = false;
    this.draw();
  }
}
