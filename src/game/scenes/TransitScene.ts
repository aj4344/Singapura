// The ride between two stations (PRD §3.1): a few seconds on the viaduct while the city's clock
// runs ahead by the length of the trip. The strip at the bottom shows the stops going by.
import Phaser from 'phaser';
import { CAR_H, CAR_W, STRIPE } from '../../art/sprites/train';
import { DECOR } from '../../art/sprites/decor';
import { col, hexToInt } from '../../art/palette';
import { frameOf } from '../../art/textures';
import { t } from '../../i18n';
import { dayName, formatTime } from '../../sim/clock';
import type { Route } from '../../sim/transit/routing';
import { pixelText, setPixelText } from '../../ui/text';
import { panel } from '../../ui/widgets';
import { GAME_H, GAME_W } from '../constants';
import { loadMap } from '../content';
import { DEPTH } from '../render/depth';
import type { NightLight } from '../render/tilemap';
import { WeatherView } from '../render/weather';
import { session } from '../runtime';
import { reduceMotion } from '../settings';
import { rideSeconds, rideStops, rideTicks } from '../travel';

const GROUND_Y = 372;
const TRACK_Y = 332;
const TRAIN_Y = TRACK_Y - CAR_H + 1;
const STRIP_Y = 452;
const CARS = 3;
const RETRY_MS = 1500;
/** Pixels per second the near scenery moves past. */
const SPEED = 190;

interface Passing {
  image: Phaser.GameObjects.Image;
  speed: number;
  /** Distance after which it comes round again. */
  loop: number;
}

export class TransitScene extends Phaser.Scene {
  private route!: Route;
  private stops: { station: string; line: string }[] = [];
  private elapsed = 0;
  private seconds = 3;
  private ticksDone = 0;
  private ticksTotal = 0;
  private scenery: Passing[] = [];
  private stripes: Phaser.GameObjects.Rectangle[] = [];
  private train!: Phaser.GameObjects.Container;
  private weather!: WeatherView;
  private glows: NightLight[] = [];
  private marker!: Phaser.GameObjects.Arc;
  private title!: Phaser.GameObjects.BitmapText;
  private clock!: Phaser.GameObjects.BitmapText;
  private message = '';
  private mapReady = false;
  private left = false;

  constructor() {
    super('Transit');
  }

  init(data: { route: Route }): void {
    this.route = data.route;
    this.stops = rideStops(data.route);
    this.seconds = rideSeconds(data.route);
    this.ticksTotal = rideTicks(data.route);
    this.elapsed = 0;
    this.ticksDone = 0;
    this.scenery = [];
    this.glows = [];
    this.stripes = [];
    this.message = '';
    this.mapReady = false;
    this.left = false;
  }

  get destination(): string {
    return session().sim.world.mrt.districtOf(this.route.to)!;
  }

  create(): void {
    this.cameras.main.setBackgroundColor(col('sky'));
    this.paintScenery();
    this.paintTrain();
    this.weather = new WeatherView(this);
    this.paintStrip();
    if (!reduceMotion()) this.cameras.main.fadeIn(200, 5, 7, 15);
    this.fetchMap();
  }

  /**
   * Fetch the next district's map during the ride, so arriving is instant. If the connection
   * drops, the train keeps going and tries again.
   */
  private fetchMap(): void {
    loadMap(this.destination).then(
      () => (this.mapReady = true),
      () => this.time.delayedCall(RETRY_MS, () => this.fetchMap()),
    );
  }

  // ---------------------------------------------------------------- picture

  private pass(name: string, x: number, y: number, speed: number, loop: number) {
    const f = frameOf(name);
    const image = this.add.image(x, y, f.key, f.frame).setOrigin(0, 1);
    this.scenery.push({ image, speed, loop });
    return image;
  }

  /** Windows that light up at night, on a passing building or on the train itself. */
  private glow(name: string, x: number, y: number): Phaser.GameObjects.Image {
    const f = frameOf(name);
    const image = this.add.image(x, y, f.key, f.frame).setOrigin(0).setDepth(DEPTH.lights);
    this.glows.push({ image, strength: 0.8, tile: { x: 0, y: 0 }, kind: 'decor' });
    return image;
  }

  private paintScenery(): void {
    for (const [x, y] of [
      [30, 90],
      [150, 64],
      [270, 120],
    ] as const)
      this.pass('train/cloud', x, y, SPEED * 0.06, 340);
    // Far blocks, washed out by the haze, then nearer ones, then trees.
    const blocks = Object.keys(DECOR).filter((k) => k.startsWith('hdb_block_'));
    const w = DECOR[blocks[0]!]!.w;
    for (let i = 0; i < 4; i++)
      this.pass(
        `decor/${blocks[i % blocks.length]!}`,
        i * (w - 8),
        268,
        SPEED * 0.18,
        4 * (w - 8),
      ).setAlpha(0.45);
    const base = GROUND_Y - 30;
    for (let i = 0; i < 3; i++) {
      const name = `decor/${blocks[(i + 2) % blocks.length]!}`;
      const x = i * (w + 36);
      const [speed, loop] = [SPEED * 0.4, 3 * (w + 36)];
      const block = this.pass(name, x, base, speed, loop);
      // Only the windows above the train: the lower floors are behind it.
      const top = base - block.height;
      const lit = this.glow(`${name}/lights`, x, top).setCrop(0, 0, w, TRAIN_Y - top);
      this.scenery.push({ image: lit, speed, loop });
    }
    this.add.rectangle(0, GROUND_Y - 32, GAME_W, GAME_H, col('leaf')).setOrigin(0);
    for (let i = 0; i < 7; i++)
      this.pass('decor/tree_small', i * 56, GROUND_Y + (i % 2) * 6, SPEED * 0.7, 7 * 56);
    for (let i = 0; i < 8; i++) this.pass('train/viaduct', i * 48, TRACK_Y + 56, SPEED, 8 * 48);
    for (let i = 0; i < 6; i++)
      this.pass('decor/bush', i * 72, GROUND_Y + 38 + (i % 2) * 8, SPEED * 1.25, 6 * 72);
  }

  private paintTrain(): void {
    const parts: Phaser.GameObjects.GameObject[] = [];
    const left = Math.round((GAME_W - CARS * CAR_W) / 2);
    for (let i = 0; i < CARS; i++) {
      const f = frameOf(i === CARS - 1 ? 'train/cab' : 'train/car');
      const x = i * CAR_W;
      const stripe = this.add
        .rectangle(x + 1, STRIPE[0], CAR_W - 3, STRIPE[1], 0xffffff)
        .setOrigin(0);
      this.stripes.push(stripe);
      parts.push(this.add.image(x, 0, f.key, f.frame).setOrigin(0), stripe);
      this.glow('train/windows', left + x, TRAIN_Y);
    }
    this.train = this.add.container(left, TRAIN_Y, parts);
  }

  private stopX(i: number): number {
    const n = this.stops.length - 1;
    return Math.round(40 + ((GAME_W - 80) * i) / n);
  }

  private paintStrip(): void {
    const { mrt } = session().sim.world;
    const above = DEPTH.rain + 2;
    panel(this, 8, 404, GAME_W - 16, 100).setDepth(above);
    this.title = pixelText(this, GAME_W / 2, 417, '', {
      scale: 2,
      color: 'kaya',
      origin: [0.5, 0],
    });
    const g = this.add.graphics().setDepth(above);
    this.stops.slice(0, -1).forEach((s, i) => {
      g.lineStyle(6, hexToInt(mrt.line(s.line)!.colour)).lineBetween(
        this.stopX(i),
        STRIP_Y,
        this.stopX(i + 1),
        STRIP_Y,
      );
    });
    this.stops.forEach((_s, i) => {
      this.add.circle(this.stopX(i), STRIP_Y, 7, col('ink')).setDepth(above);
      this.add.circle(this.stopX(i), STRIP_Y, 5, col('bone')).setDepth(above);
    });
    this.marker = this.add.circle(this.stopX(0), STRIP_Y, 5, col('red')).setDepth(above);
    this.title.setDepth(above);
    this.clock = pixelText(this, GAME_W / 2, 472, '', {
      scale: 2,
      color: 'sky',
      origin: [0.5, 0],
    }).setDepth(above);
  }

  // ---------------------------------------------------------------- frame

  override update(now: number, deltaMs: number): void {
    const dt = Math.min(deltaMs, 100) / 1000;
    this.elapsed += dt;
    const progress = Math.min(1, this.elapsed / this.seconds);
    this.runCity(progress);

    // Ease out of the first station and into the last.
    const pace = reduceMotion()
      ? 0
      : Math.min(1, progress * 6, this.mapReady ? (1 - progress) * 6 + 0.05 : 1);
    for (const s of this.scenery) {
      s.image.x -= s.speed * pace * dt;
      if (s.image.x + s.image.width < 0) s.image.x += s.loop;
    }
    const rattle = pace > 0.5 && Math.floor(this.elapsed * 6) % 2 === 1 ? 1 : 0;
    this.train.y = TRAIN_Y - rattle;

    const at = progress * (this.stops.length - 1);
    const i = Math.min(this.stops.length - 2, Math.floor(at));
    const along = reduceMotion() ? Math.round(at) : at;
    this.marker.x = this.stopX(0) + (this.stopX(1) - this.stopX(0)) * along;
    this.announce(i, at - i);

    const { state } = session().sim;
    this.weather.update(state.minute, state.rain, dt, now, this.glows, () => true);
    this.clock.setText(`${t(`day.${dayName(state.day)}`)} ${formatTime(state.minute)}`);
    if (progress >= 1 && this.mapReady) this.arrive();
  }

  private runCity(progress: number): void {
    const due = Math.round(this.ticksTotal * progress);
    if (due > this.ticksDone) session().fastForward(due - this.ticksDone);
    this.ticksDone = due;
  }

  private announce(i: number, part: number): void {
    const { mrt } = session().sim.world;
    const { line } = this.stops[i]!;
    const colour = hexToInt(mrt.line(line)!.colour);
    for (const s of this.stripes) s.setFillStyle(colour);
    const next = mrt.station(this.stops[i + 1]!.station)!.name;
    const changed = i > 0 && this.stops[i - 1]!.line !== line && part < 0.5;
    const text = changed
      ? t('transit.change', { line: mrt.line(line)!.name })
      : t('transit.next', { station: next });
    if (text === this.message) return;
    this.message = text;
    setPixelText(this.title, text);
  }

  private arrive(): void {
    if (this.left) return;
    this.left = true;
    this.scene.start('District', { district: this.destination });
  }
}
