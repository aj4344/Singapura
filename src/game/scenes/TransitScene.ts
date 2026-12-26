// The train ride: a carriage window while the city runs on for the length of the trip and the
// destination district loads.
import Phaser from 'phaser';
import { col, hexToInt } from '../../art/palette';
import { t } from '../../i18n';
import { pixelText, setPixelText } from '../../ui/text';
import { panel } from '../../ui/widgets';
import { GAME_H, GAME_W } from '../constants';
import { runtime } from '../runtime';
import { reduceMotion } from '../settings';

interface Stop {
  at: number;
  line: string;
  text: string;
}

export class TransitScene extends Phaser.Scene {
  private stops: Stop[] = [];
  private duration = 0;
  private elapsed = 0;
  private arrived = false;
  private tunnel: Phaser.GameObjects.Rectangle[] = [];
  private band!: Phaser.GameObjects.Rectangle;
  private lineName!: Phaser.GameObjects.BitmapText;
  private next!: Phaser.GameObjects.BitmapText;

  constructor() {
    super('Transit');
  }

  create(data: { district: string }): void {
    const session = runtime.session!;
    const { content } = session;
    const route = session.routeTo(data.district);
    if (!route) {
      // Nowhere to ride (already there): go back to the street.
      session.paused = false;
      this.scene.start('District', {});
      return;
    }
    const name = (id: string) => content.mrt.stations.find((s) => s.id === id)!.name;
    const count = route.legs.reduce((n, l) => n + l.stops.length - 1, 0);
    this.duration = reduceMotion() ? 1200 : Phaser.Math.Clamp(1800 + count * 300, 2000, 4000);
    this.elapsed = 0;
    this.arrived = false;

    let done = 0;
    this.stops = route.legs.flatMap((leg, i) =>
      leg.stops.slice(1).map((stop) => {
        const last = stop === leg.stops[leg.stops.length - 1];
        const change = last && i < route.legs.length - 1;
        const end = last && !change;
        return {
          at: done++ / count,
          line: leg.line,
          text: t(change ? 'transit.change' : end ? 'transit.arriving' : 'transit.next', {
            station: name(stop),
          }),
        };
      }),
    );

    const bg = this.add.graphics();
    bg.fillStyle(col('floor')).fillRect(0, 0, GAME_W, GAME_H);
    bg.fillStyle(col('bone')).fillRect(0, 60, GAME_W, 330);
    bg.fillStyle(col('ink')).fillRect(16, 130, GAME_W - 32, 180);
    this.tunnel = Array.from({ length: 6 }, (_, i) =>
      this.add.rectangle(30 + i * 45, 220, 6, 150, col('night')),
    );
    const frame = this.add.graphics();
    frame
      .fillStyle(col('bone'))
      .fillRect(0, 130, 16, 180)
      .fillRect(GAME_W - 16, 130, 16, 180);
    frame.lineStyle(4, col('teal')).strokeRect(16, 130, GAME_W - 32, 180);
    frame.fillRect(GAME_W / 2 - 2, 130, 4, 180);
    for (const x of [48, 112, 176, 240]) {
      frame.fillStyle(col('night')).fillRect(x, 60, 3, 36);
      frame.lineStyle(4, col('kaya')).strokeRect(x - 7, 96, 16, 16);
    }
    for (let x = 12; x < GAME_W - 40; x += 68) {
      frame.fillStyle(col('teal')).fillRect(x, 330, 60, 30);
      frame.fillStyle(col('night')).fillRect(x, 360, 60, 26);
    }
    this.band = this.add.rectangle(0, 390, GAME_W, 10, 0xffffff).setOrigin(0);

    panel(this, 8, 420, GAME_W - 16, 80);
    this.lineName = pixelText(this, GAME_W / 2, 440, '', {
      scale: 2,
      color: 'teal',
      align: 'center',
      origin: [0.5, 0.5],
    });
    this.next = pixelText(this, GAME_W / 2, 472, '', {
      scale: 2,
      color: 'kaya',
      align: 'center',
      origin: [0.5, 0.5],
    });
    this.show(0);

    runtime.sound.play('chime');
    runtime.sound.loop('hum', 1);
    this.events.once('shutdown', () => runtime.sound.loop('hum', 0));

    void session.travelTo(data.district).then(() => {
      this.arrived = true;
    });
  }

  private show(progress: number): void {
    let stop = this.stops[0]!;
    for (const s of this.stops) if (s.at <= progress) stop = s;
    const line = runtime.content!.mrt.lines.find((l) => l.id === stop.line)!;
    this.band.setFillStyle(hexToInt(line.colour));
    setPixelText(this.lineName, line.name);
    setPixelText(this.next, stop.text, GAME_W - 32);
  }

  override update(_time: number, delta: number): void {
    this.elapsed += delta;
    this.show(Math.min(this.elapsed / this.duration, 1));
    if (!reduceMotion())
      for (const r of this.tunnel) {
        r.x -= delta * 0.4;
        if (r.x < 20) r.x += GAME_W - 40;
      }
    if (this.arrived && this.elapsed >= this.duration) {
      runtime.session!.paused = false;
      this.scene.start('District', { arrived: true });
    }
  }
}
