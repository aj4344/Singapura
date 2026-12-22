// Draw a district's map.json: ground and roof tile layers, decor sorted by its ground line, and
// the night lights that shine through the tint.
import type Phaser from 'phaser';
import { DECOR } from '../../art/sprites/decor';
import { TILESET_KEY, frameOf, hasFrame } from '../../art/textures';
import { TILESET_NAME } from '../../art/tiles/tiles';
import type { TiledMap, TiledObject } from '../../shared/types';
import { TILE } from '../constants';
import { DEPTH } from './depth';

export interface NightLight {
  image: Phaser.GameObjects.Image;
  /** Brightness when fully lit. */
  strength: number;
  /** Tile position, so stall lights can follow whether the stall is open. */
  tile: { x: number; y: number };
  kind: 'decor' | 'glow';
}

export class MapView {
  readonly lights: NightLight[] = [];
  readonly width: number;
  readonly height: number;
  /** Top edge of the picture in px: negative when rows were added there. */
  readonly top: number;

  /** `headroom` adds rows above the map, so the HUD does not cover what is at its top edge. */
  constructor(scene: Phaser.Scene, map: TiledMap, headroom = 0) {
    this.width = map.width * TILE;
    this.height = map.height * TILE;
    this.top = headroom > 0 ? -headroom * TILE : 0;
    this.tiles(scene, map, 'ground', DEPTH.ground);
    if (headroom > 0) this.extend(scene, map, headroom);
    this.tiles(scene, map, 'overhead', DEPTH.roof);
    for (const o of objectsOf(map, 'objects')) this.decor(scene, o);
    for (const o of objectsOf(map, 'lights')) {
      const f = frameOf('fx/glow');
      const image = scene.add
        .image(o.x + o.width / 2, o.y + o.height / 2, f.key, f.frame)
        .setDisplaySize(o.width, o.height)
        .setDepth(DEPTH.lights);
      const tile = { x: (o.x + o.width / 2) / TILE - 0.5, y: (o.y + o.height / 2) / TILE - 0.5 };
      this.lights.push({ image, strength: 0.22, tile, kind: 'glow' });
    }
  }

  /** Repeat the first row of ground upwards. */
  private extend(scene: Phaser.Scene, map: TiledMap, rows: number): void {
    const ground = map.layers.find((l) => l.name === 'ground');
    if (!ground || ground.type !== 'tilelayer') return;
    const row = ground.data.slice(0, ground.width).map((gid) => gid - 1);
    this.layer(scene, Array<number[]>(rows).fill(row), this.top, DEPTH.ground);
  }

  private tiles(scene: Phaser.Scene, map: TiledMap, name: string, depth: number): void {
    const layer = map.layers.find((l) => l.name === name);
    if (!layer || layer.type !== 'tilelayer') return;
    const data: number[][] = [];
    for (let y = 0; y < layer.height; y++)
      data.push(layer.data.slice(y * layer.width, (y + 1) * layer.width).map((gid) => gid - 1));
    this.layer(scene, data, 0, depth);
  }

  private layer(scene: Phaser.Scene, data: number[][], y: number, depth: number): void {
    const tilemap = scene.make.tilemap({ data, tileWidth: TILE, tileHeight: TILE });
    const tileset = tilemap.addTilesetImage(TILESET_NAME, TILESET_KEY, TILE, TILE);
    if (!tileset) throw new Error('tileset texture missing');
    tilemap.createLayer(0, tileset, 0, y)?.setDepth(depth);
  }

  private decor(scene: Phaser.Scene, o: TiledObject): void {
    const def = DECOR[o.name];
    if (!def) throw new Error(`map uses unknown decor "${o.name}"`);
    const f = frameOf(`decor/${o.name}`);
    scene.add
      .image(o.x, o.y, f.key, f.frame)
      .setOrigin(0)
      .setDepth(o.y + def.baseY);
    if (!hasFrame(`decor/${o.name}/lights`)) return;
    const l = frameOf(`decor/${o.name}/lights`);
    const image = scene.add.image(o.x, o.y, l.key, l.frame).setOrigin(0).setDepth(DEPTH.lights);
    this.lights.push({
      image,
      strength: 0.9,
      tile: { x: o.x / TILE, y: o.y / TILE },
      kind: 'decor',
    });
  }
}

function objectsOf(map: TiledMap, name: string): TiledObject[] {
  const layer = map.layers.find((l) => l.name === name);
  return layer && layer.type === 'objectgroup' ? layer.objects : [];
}
