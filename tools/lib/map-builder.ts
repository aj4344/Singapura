// Build a Tiled-compatible district map: paint tiles, place decor, derive collision from the
// decor footprints, and mirror spots.json into the "spots" layer.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DECOR } from '../../src/art/sprites/decor';
import { gid, TILE, TILESET_NAME } from '../../src/art/tiles/tiles';
import { SpotsFileSchema } from '../../src/shared/schemas';
import type { TiledMap } from '../../src/shared/types';
import { CONTENT_DIR } from './load-content';

export class MapBuilder {
  private readonly ground: number[];
  private readonly overhead: number[];
  private readonly blocked: number[];
  private readonly decor: { key: string; tx: number; ty: number }[] = [];

  constructor(
    readonly district: string,
    readonly w: number,
    readonly h: number,
    base: string,
  ) {
    this.ground = new Array<number>(w * h).fill(gid(base));
    this.overhead = new Array<number>(w * h).fill(0);
    this.blocked = new Array<number>(w * h).fill(0);
  }

  private each(x: number, y: number, w: number, h: number, fn: (i: number) => void): void {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++)
        if (i >= 0 && j >= 0 && i < this.w && j < this.h) fn(j * this.w + i);
  }

  fill(tile: string, x: number, y: number, w: number, h: number): void {
    this.each(x, y, w, h, (i) => (this.ground[i] = gid(tile)));
  }

  roof(tile: string, x: number, y: number, w: number): void {
    this.each(x, y, w, 1, (i) => (this.overhead[i] = gid(tile)));
  }

  block(x: number, y: number, w: number, h: number): void {
    this.each(x, y, w, h, (i) => (this.blocked[i] = gid('block')));
  }

  /** Place a decor piece with its image's top-left at tile (tx, ty). */
  place(key: string, tx: number, ty: number): void {
    const def = DECOR[key];
    if (!def) throw new Error(`Unknown decor "${key}"`);
    this.decor.push({ key, tx, ty });
    for (const [x, y, w, h] of def.footprint) this.block(tx + x, ty + y, w, h);
  }

  build(): TiledMap {
    const spots = SpotsFileSchema.parse(
      JSON.parse(readFileSync(join(CONTENT_DIR, 'districts', this.district, 'spots.json'), 'utf8')),
    );
    let id = 1;
    const tiles = (name: string, data: number[]) => ({
      type: 'tilelayer' as const,
      name,
      width: this.w,
      height: this.h,
      data,
    });
    return {
      type: 'map',
      orientation: 'orthogonal',
      width: this.w,
      height: this.h,
      tilewidth: TILE,
      tileheight: TILE,
      tilesets: [{ firstgid: 1, name: TILESET_NAME }],
      layers: [
        tiles('ground', this.ground),
        tiles('collision', this.blocked),
        tiles('overhead', this.overhead),
        {
          type: 'objectgroup',
          name: 'objects',
          objects: this.decor.map((d) => ({
            id: id++,
            name: d.key,
            type: 'decor',
            x: d.tx * TILE,
            y: d.ty * TILE,
            width: DECOR[d.key]!.w,
            height: DECOR[d.key]!.h,
          })),
        },
        {
          type: 'objectgroup',
          name: 'spots',
          objects: spots.map((s) => ({
            id: id++,
            name: s.id,
            type: s.kind,
            x: s.x * TILE + TILE / 2,
            y: s.y * TILE + TILE / 2,
            width: 0,
            height: 0,
            point: true,
          })),
        },
      ],
    };
  }
}
