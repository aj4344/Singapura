// The MRT map (PRD §3.1): a stylised network, where you are, and the way to anywhere else.
// Travelling needs a transport card and standing at the station; otherwise it is only for looking.
import Phaser from 'phaser';
import { col, hexToInt } from '../../art/palette';
import { t } from '../../i18n';
import type { Route } from '../../sim/transit/routing';
import { onKeyPress } from '../../ui/keys';
import { lineHeight, pixelText, textWidth } from '../../ui/text';
import { icon, panel } from '../../ui/widgets';
import { GAME_H, GAME_W } from '../constants';
import { hasMap } from '../content';
import { session } from '../runtime';
import { reduceMotion } from '../settings';
import { destinations, type Destination } from '../travel';

const M = 8;
const PANEL_Y = 376;
const TRACK = 6;

export interface MrtMapData {
  /** Station the player is nearest to (the one in this district). */
  from: string;
  canBoard: boolean;
  onTravel: (route: Route) => void;
}

export class MrtMapScene extends Phaser.Scene {
  private from = '';
  private canBoard = false;
  private onTravel: (route: Route) => void = () => undefined;
  private places: Destination[] = [];
  private selected = 0;
  private tracks!: Phaser.GameObjects.Graphics;
  private ring!: Phaser.GameObjects.Arc;
  private info: Phaser.GameObjects.Container | null = null;
  private leaving = false;

  constructor() {
    super('MrtMap');
  }

  init(data: MrtMapData): void {
    this.from = data.from;
    this.canBoard = data.canBoard;
    this.onTravel = data.onTravel;
    this.info = null;
    this.leaving = false;
  }

  create(): void {
    const { mrt } = session().sim.world;
    this.places = destinations(session().sim.world, this.from, hasMap);
    this.add.rectangle(0, 0, GAME_W, GAME_H, col('night')).setOrigin(0).setInteractive();
    icon(this, M + 2, 10, 'ui_map', 2);
    pixelText(this, 48, 10, t('map.title'), { scale: 2, color: 'kaya' });
    const here = mrt.station(this.from)!;
    pixelText(this, 48, 32, here.name, { scale: 2, color: 'sky' });
    const close = panel(this, GAME_W - M - 40, 8, 40, 40, 'button').setInteractive({
      useHandCursor: true,
    });
    icon(this, GAME_W - M - 28, 20, 'ui_close').setTint(col('bone'));
    close.on('pointerdown', () => this.close());
    pixelText(this, GAME_W / 2, 62, t('map.disclaimer'), {
      scale: 2,
      origin: [0.5, 0],
      align: 'center',
    });

    this.tracks = this.add.graphics();
    this.ring = this.add.circle(0, 0, 13).setStrokeStyle(3, col('kaya'));
    this.drawStations();
    this.drawHere(here.map.x, here.map.y);
    this.drawBadges();

    onKeyPress(this, (e) => this.key(e.code));
    const first = this.places.findIndex((p) => p.open);
    this.select(Math.max(0, first));
  }

  // ---------------------------------------------------------------- the network

  /** All lines, with the chosen route bright and everything else dimmed. */
  private drawTracks(route: Route): void {
    const { mrt } = session().sim.world;
    const g = this.tracks.clear();
    const run = (stops: readonly string[], width: number, colour: number, alpha: number) => {
      g.lineStyle(width, colour, alpha).beginPath();
      stops.forEach((id, i) => {
        const { x, y } = mrt.station(id)!.map;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      });
      g.strokePath();
    };
    for (const l of mrt.net.lines) run(l.stops, TRACK, hexToInt(l.colour), 0.5);
    for (const leg of route.legs) run(leg.stops, TRACK + 6, col('bone'), 1);
    for (const leg of route.legs) run(leg.stops, TRACK, hexToInt(mrt.line(leg.line)!.colour), 1);
  }

  private drawStations(): void {
    const { mrt } = session().sim.world;
    for (const s of mrt.net.stations) {
      const { x, y, label } = s.map;
      const change = mrt.isInterchange(s.id);
      this.add.circle(x, y, change ? 9 : 7, col('ink'));
      this.add.circle(x, y, change ? 7 : 5, col('bone'));
      if (change) this.add.circle(x, y, 3, col('ink'));
      const at = this.places.findIndex((p) => p.station === s.id);
      const open = s.id === this.from || (at >= 0 && this.places[at]!.open);
      const text = pixelText(this, x + label.dx, y + label.dy, s.name, {
        scale: 2,
        color: open ? 'bone' : 'sky',
        align: label.align,
        origin: [label.align === 'right' ? 1 : 0, 0.5],
        ...(label.width ? { maxWidth: label.width } : {}),
      });
      if (!open) text.setAlpha(0.8);
      if (at < 0) continue;
      // One generous touch target over the dot and its name.
      const b = text.getBounds();
      const left = Math.min(b.left, x - 14);
      const right = Math.max(b.right, x + 14);
      const top = Math.min(b.top, y - 14);
      const bottom = Math.max(b.bottom, y + 14);
      this.add
        .zone(left, top, right - left, bottom - top)
        .setOrigin(0)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.select(at));
    }
  }

  private drawHere(x: number, y: number): void {
    const dot = this.add.circle(x, y, 5, col('red'));
    if (reduceMotion()) return;
    this.tweens.add({ targets: dot, scale: 1.5, duration: 520, yoyo: true, repeat: -1 });
  }

  /** Line codes at the first stop of each line, so lines are never told apart by colour alone. */
  private drawBadges(): void {
    const { mrt } = session().sim.world;
    for (const l of mrt.net.lines) {
      const [a, b] = [mrt.station(l.stops[0]!)!.map, mrt.station(l.stops[1]!)!.map];
      this.badge((a.x + b.x) / 2 - 14, (a.y + b.y) / 2 - 10, l.id);
    }
  }

  private badge(x: number, y: number, lineId: string): Phaser.GameObjects.GameObject[] {
    const line = session().sim.world.mrt.line(lineId)!;
    const box = this.add.rectangle(Math.round(x), Math.round(y), 28, 20, hexToInt(line.colour));
    box.setOrigin(0).setStrokeStyle(2, col('ink'));
    const w = textWidth(line.short, 2);
    return [box, pixelText(this, x + (28 - w) / 2, y + 2, line.short, { scale: 2 })];
  }

  // ---------------------------------------------------------------- choosing

  private get choice(): Destination {
    return this.places[this.selected]!;
  }

  private select(i: number): void {
    const n = this.places.length;
    this.selected = ((i % n) + n) % n;
    const { route, station } = this.choice;
    this.drawTracks(route);
    const at = session().sim.world.mrt.station(station)!.map;
    this.ring.setPosition(at.x, at.y);
    this.showInfo();
  }

  private showInfo(): void {
    this.info?.destroy();
    const { mrt } = session().sim.world;
    const { station, district, open, route } = this.choice;
    const name = mrt.station(station)!.name;
    const place = session().content.districts[district]!.meta.name;
    const x = M + 12;
    const parts: Phaser.GameObjects.GameObject[] = [
      panel(this, M, PANEL_Y, GAME_W - M * 2, GAME_H - PANEL_Y - M),
      pixelText(this, x, PANEL_Y + 11, name, { scale: 2, color: 'kaya' }),
    ];
    const minutes = t('map.minutes', { n: route.minutes });
    const about = place === name ? minutes : `${minutes} ${t('map.serves', { district: place })}`;
    parts.push(pixelText(this, x, PANEL_Y + 32, about, { scale: 2, color: 'sky' }));
    route.legs.forEach((leg, i) => {
      const y = PANEL_Y + 56 + i * 22;
      parts.push(...this.badge(x, y, leg.line));
      const to = mrt.station(leg.stops[leg.stops.length - 1]!)!.name;
      parts.push(pixelText(this, x + 36, y + 2, t('map.legTo', { station: to }), { scale: 2 }));
    });
    if (open && this.canBoard) {
      const w = 60;
      const bx = GAME_W - M - 8 - w;
      const by = GAME_H - M - 8 - 40;
      const go = panel(this, bx, by, w, 40, 'button').setInteractive({ useHandCursor: true });
      go.on('pointerdown', () => this.travel());
      const label = pixelText(this, bx + w / 2, by + 20, t('map.go'), {
        scale: 2,
        color: 'ink',
        origin: [0.5, 0.5],
      });
      parts.push(go, label);
    } else if (!open) {
      const label = t('map.closed');
      parts.push(
        pixelText(this, GAME_W - M - 12 - textWidth(label, 2), PANEL_Y + 11, label, {
          scale: 2,
          color: 'pink',
        }),
      );
    }
    this.info = this.add.container(0, 0, parts);
    if (!this.canBoard) this.info.add(this.lookOnly());
  }

  private lookOnly(): Phaser.GameObjects.BitmapText {
    return pixelText(this, GAME_W / 2, PANEL_Y - 6 - lineHeight(2), t('map.walkFirst'), {
      scale: 2,
      color: 'kaya',
      origin: [0.5, 0],
    });
  }

  private key(code: string): void {
    if (code === 'Escape' || code === 'KeyM') this.close();
    else if (['ArrowRight', 'ArrowDown', 'KeyD', 'KeyS'].includes(code))
      this.select(this.selected + 1);
    else if (['ArrowLeft', 'ArrowUp', 'KeyA', 'KeyW'].includes(code))
      this.select(this.selected - 1);
    else if (['Enter', 'Space', 'KeyE'].includes(code)) this.travel();
  }

  private travel(): void {
    if (this.leaving || !this.canBoard || !this.choice.open) return;
    this.leaving = true;
    this.onTravel(this.choice.route);
    this.scene.stop();
  }

  private close(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.scene.resume('UI');
    this.scene.resume('District');
    this.scene.stop();
  }
}
