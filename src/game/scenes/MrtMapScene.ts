// The MRT map: a schematic drawn from content/transit/mrt.json. Travel is only offered when the
// player is at a station; otherwise it is a map to look at. A card and a number beside a station
// say how many cards are still to find there.
import Phaser from 'phaser';
import { col, hexToInt } from '../../art/palette';
import { t } from '../../i18n';
import { frameOf } from '../../art/textures';
import { onKeyDown } from '../../ui/keys';
import { pixelText, setPixelText } from '../../ui/text';
import { hitArea, panel } from '../../ui/widgets';
import { GAME_H, GAME_W } from '../constants';
import { cardsLeft } from '../guide';
import { runtime } from '../runtime';
import type { Session } from '../session';

const LINE_W = 6;
// High enough for four lines above the buttons (the longest trip), low enough to clear the
// southernmost name.
const INFO_TOP = 376;
/** The drawn part of the card icon, and the gap before its count. */
const MARK_W = 10;
const MARK_H = 14;
const MARK_GAP = 2;

export class MrtMapScene extends Phaser.Scene {
  private session!: Session;
  private canTravel = false;
  private selected: string | null = null;
  private boarded = false;
  private left: Record<string, number> = {};
  /** Where the cards-to-find marks are drawn. */
  cardMarks: { station: string; count: number; x: number; y: number; w: number; h: number }[] = [];
  private ring!: Phaser.GameObjects.Graphics;
  private info!: Phaser.GameObjects.BitmapText;
  private go!: Phaser.GameObjects.Container;

  constructor() {
    super('MrtMap');
  }

  create(data: { canTravel: boolean }): void {
    this.session = runtime.session!;
    this.canTravel = data.canTravel;
    this.selected = null;
    this.boarded = false;
    this.left = cardsLeft(this.session.content.cards, this.session.cards);
    this.cardMarks = [];
    const { mrt } = this.session.content;
    const here = this.session.content.districts[this.session.district]!.meta.station;

    this.add.rectangle(0, 0, GAME_W, GAME_H, col('ink')).setOrigin(0).setAlpha(0.6);
    hitArea(this, 0, 0, GAME_W, GAME_H, () => {}); // keep taps off the world underneath
    panel(this, 2, 40, GAME_W - 4, GAME_H - 42);
    pixelText(this, GAME_W / 2, 60, t('mrt.title'), {
      scale: 3,
      color: 'kaya',
      align: 'center',
      origin: [0.5, 0.5],
    });
    pixelText(this, GAME_W / 2, 90, t('mrt.note'), {
      scale: 2,
      color: 'teal',
      align: 'center',
      origin: [0.5, 0.5],
      maxWidth: GAME_W - 24,
    });

    const at = new Map(mrt.stations.map((s) => [s.id, s.map]));
    const lines = this.add.graphics();
    for (const line of mrt.lines) {
      lines.fillStyle(hexToInt(line.colour));
      for (let i = 1; i < line.stops.length; i++) {
        const a = at.get(line.stops[i - 1]!)!;
        const b = at.get(line.stops[i]!)!;
        const steps = Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) / 2);
        for (let k = 0; k <= steps; k++) {
          const x = Math.round(a.x + ((b.x - a.x) * k) / steps);
          const y = Math.round(a.y + ((b.y - a.y) * k) / steps);
          lines.fillRect(x - LINE_W / 2, y - LINE_W / 2, LINE_W, LINE_W);
        }
      }
    }

    this.ring = this.add.graphics();
    for (const s of mrt.stations) {
      const { x, y } = s.map;
      const size = mrt.lines.filter((l) => l.stops.includes(s.id)).length > 1 ? 14 : 10;
      const dot = this.add.graphics();
      dot.fillStyle(col('ink')).fillRect(x - size / 2 - 2, y - size / 2 - 2, size + 4, size + 4);
      dot
        .fillStyle(col(s.id === here ? 'kaya' : 'bone'))
        .fillRect(x - size / 2, y - size / 2, size, size);
      this.label(s.name, x, y, s.label, s.id === here ? 'kaya' : 'bone');
      const count = s.district ? this.left[s.district] : undefined;
      if (count) this.mark(s.id, count, x, y, s.label);
      hitArea(this, x - 16, y - 16, 32, 32, () => this.select(s.id));
    }

    this.info = pixelText(this, 14, INFO_TOP, '', { scale: 2 });
    this.go = this.button(14, GAME_H - 46, 120, t('mrt.go'), 'kaya', () => this.travel());
    this.button(GAME_W - 134, GAME_H - 46, 120, t('mrt.close'), 'teal', () => this.close());
    this.select(null);

    onKeyDown(this, (e) => this.key(e.code));
  }

  private label(
    name: string,
    x: number,
    y: number,
    side: 'above' | 'below' | 'left' | 'right',
    color: 'bone' | 'kaya',
  ): void {
    // Names beside a dot take two lines so they stay clear of the other lines.
    const body = side === 'left' ? name.replace(' ', '\n') : name;
    const text = pixelText(this, 0, 0, body, { scale: 2, color, shadow: true });
    const w = text.width;
    const h = text.height;
    const px = side === 'right' ? x + 14 : side === 'left' ? x - 14 - w : x - w / 2;
    const top = { above: y - 14 - h, below: y + 14, left: y - 4, right: y - h / 2 };
    const py = top[side];
    text.setPosition(Math.round(Phaser.Math.Clamp(px, 8, GAME_W - 8 - w)), Math.round(py));
  }

  /** A card and a count beside the dot, on the side its name does not use. */
  private mark(station: string, count: number, x: number, y: number, label: string): void {
    const number = pixelText(this, 0, 0, String(count), {
      scale: 2,
      color: 'kaya',
      shadow: true,
      origin: [0, 0.5],
    });
    const w = MARK_W + MARK_GAP + number.width;
    const left = label === 'right' ? x - 10 - w : x + 10;
    const f = frameOf('icon/ui_card');
    this.add.image(left + MARK_W / 2, y, f.key, f.frame);
    number.setPosition(left + MARK_W + MARK_GAP, y);
    const h = Math.max(MARK_H, number.height);
    this.cardMarks.push({ station, count, x: left, y: y - h / 2, w, h });
  }

  private button(
    x: number,
    y: number,
    w: number,
    label: string,
    border: 'kaya' | 'teal',
    onTap: () => void,
  ): Phaser.GameObjects.Container {
    return this.add.container(0, 0, [
      panel(this, x, y, w, 34, 'night', border),
      pixelText(this, x + w / 2, y + 17, label, {
        scale: 2,
        align: 'center',
        origin: [0.5, 0.5],
      }),
      hitArea(this, x, y, w, 34, onTap),
    ]);
  }

  private select(id: string | null): void {
    const { content, district } = this.session;
    const station = content.mrt.stations.find((s) => s.id === id);
    this.selected = id;
    this.ring.clear();
    let text = t(this.canTravel ? 'mrt.pick' : 'mrt.walk');
    let route = null;
    if (station) {
      this.ring
        .lineStyle(2, col('kaya'))
        .strokeRect(station.map.x - 12, station.map.y - 12, 24, 24);
      const name = (s: string) => content.mrt.stations.find((x) => x.id === s)!.name;
      if (station.district === district) text = `${station.name}\n${t('mrt.here')}`;
      else if (!station.district) text = `${station.name}\n${t('mrt.closed')}`;
      else {
        route = this.session.routeTo(station.district);
        if (route) {
          const changes = route.transfers.map((s) => t('mrt.change', { station: name(s) }));
          text = [
            t('mrt.trip', { station: station.name, minutes: route.minutes }),
            ...(changes.length ? changes : [t('mrt.direct')]),
            ...(this.canTravel ? [] : [t('mrt.walk')]),
          ].join('\n');
        }
      }
    }
    setPixelText(this.info, text, GAME_W - 28);
    this.go.setVisible(!!route && this.canTravel);
  }

  private travel(): void {
    // Scene changes wait for the next frame, so a second press could board twice.
    if (this.boarded) return;
    const station = this.session.content.mrt.stations.find((s) => s.id === this.selected);
    if (!this.canTravel || !station?.district || !this.session.routeTo(station.district)) return;
    this.boarded = true;
    this.scene.stop('UI');
    this.scene.stop('District');
    this.scene.start('Transit', { district: station.district });
  }

  private close(): void {
    this.session.paused = false;
    this.scene.stop();
  }

  private key(code: string): void {
    const ids = this.session.content.mrt.stations.map((s) => s.id);
    const step = (d: number) => {
      const i = this.selected ? ids.indexOf(this.selected) : -1;
      this.select(ids[(i + d + ids.length) % ids.length]!);
    };
    if (code === 'Escape' || code === 'KeyM') this.close();
    else if (code === 'ArrowRight' || code === 'ArrowDown') step(1);
    else if (code === 'ArrowLeft' || code === 'ArrowUp') step(-1);
    else if (code === 'Enter' || code === 'Space') this.travel();
  }
}
