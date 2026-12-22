// MapBuilder: a small helper the district generators use to paint tiles, place decor and name
// spots, then export Tiled-compatible JSON (PRD §11.4). Decor footprints become collision.
import { DECOR } from '../../src/art/sprites/decor';
import { gid, TILE_NAMES, TILESET_COLUMNS, TILESET_NAME } from '../../src/art/tiles/tiles';
import type { Facing, SpotKind } from '../../src/shared/ids';
import type { Spot } from '../../src/shared/types';

const TILE = 16;

export interface MapFiles {
  id: string;
  map: unknown;
  spots: Spot[];
}

interface MapObject {
  id: number;
  name: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: 0;
  visible: true;
  point?: true;
}

export class MapBuilder {
  private readonly ground: number[];
  private readonly overhead: number[];
  private readonly blocked: number[];
  private readonly objects: MapObject[] = [];
  private readonly lights: MapObject[] = [];
  private readonly spots: Spot[] = [];
  private nextId = 1;

  constructor(
    readonly id: string,
    readonly w: number,
    readonly h: number,
    base: string,
  ) {
    this.ground = new Array<number>(w * h).fill(gid(base));
    this.overhead = new Array<number>(w * h).fill(0);
    this.blocked = new Array<number>(w * h).fill(0);
  }

  private each(x: number, y: number, w: number, h: number, fn: (i: number) => void): void {
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        if (i < 0 || j < 0 || i >= this.w || j >= this.h)
          throw new Error(`${this.id}: tile (${i},${j}) is outside the map`);
        fn(j * this.w + i);
      }
    }
  }

  /** Fill a rectangle of ground; several names are scattered deterministically. */
  fill(x: number, y: number, w: number, h: number, ...tiles: string[]): this {
    this.each(x, y, w, h, (i) => {
      const n = (Math.imul(i + 7, 2654435761) >>> 16) % tiles.length;
      this.ground[i] = gid(tiles[n]!);
    });
    return this;
  }

  /** Tiles drawn above the characters (walkway roofs). */
  roof(x: number, y: number, w: number, h: number, tile: string): this {
    this.each(x, y, w, h, (i) => (this.overhead[i] = gid(tile)));
    return this;
  }

  block(x: number, y: number, w = 1, h = 1): this {
    this.each(x, y, w, h, (i) => (this.blocked[i] = gid('block')));
    return this;
  }

  /** Place a decor piece with its image's top-left corner on tile (x, y). */
  decor(name: string, x: number, y: number): this {
    const def = DECOR[name];
    if (!def) throw new Error(`${this.id}: unknown decor "${name}"`);
    this.objects.push({
      id: this.nextId++,
      name,
      type: 'decor',
      x: x * TILE,
      y: y * TILE,
      width: def.w,
      height: def.h,
      rotation: 0,
      visible: true,
    });
    for (const [fx, fy, fw, fh] of def.footprint) this.block(x + fx, y + fy, fw, fh);
    return this;
  }

  /** A pool of light on the ground at night, centred on tile (x, y), `size` tiles wide. */
  light(x: number, y: number, size: number): this {
    const px = size * TILE;
    this.lights.push({
      id: this.nextId++,
      name: 'glow',
      type: 'light',
      x: (x + 0.5) * TILE - px / 2,
      y: (y + 0.5) * TILE - px / 4,
      width: px,
      height: px / 2,
      rotation: 0,
      visible: true,
    });
    return this;
  }

  spot(
    id: string,
    x: number,
    y: number,
    kind: SpotKind,
    opts: { shelter?: boolean; facing?: Facing } = {},
  ): this {
    this.spots.push({
      id,
      x,
      y,
      kind,
      ...(opts.shelter ? { shelter: true } : {}),
      ...(opts.facing ? { facing: opts.facing } : {}),
    });
    return this;
  }

  export(): MapFiles {
    const tileLayer = (id: number, name: string, data: number[], visible = true) => ({
      id,
      type: 'tilelayer',
      name,
      x: 0,
      y: 0,
      width: this.w,
      height: this.h,
      opacity: 1,
      visible,
      data,
    });
    const objectLayer = (id: number, name: string, objects: MapObject[]) => ({
      id,
      type: 'objectgroup',
      name,
      x: 0,
      y: 0,
      opacity: 1,
      visible: true,
      draworder: 'topdown',
      objects,
    });
    const spotObjects: MapObject[] = this.spots.map((s) => ({
      id: this.nextId++,
      name: s.id,
      type: s.kind,
      x: (s.x + 0.5) * TILE,
      y: (s.y + 0.5) * TILE,
      width: 0,
      height: 0,
      rotation: 0,
      visible: true,
      point: true,
    }));
    const rows = Math.ceil(TILE_NAMES.length / TILESET_COLUMNS);
    const map = {
      type: 'map',
      version: '1.10',
      tiledversion: '1.11.0',
      orientation: 'orthogonal',
      renderorder: 'right-down',
      infinite: false,
      width: this.w,
      height: this.h,
      tilewidth: TILE,
      tileheight: TILE,
      nextlayerid: 7,
      nextobjectid: this.nextId,
      layers: [
        tileLayer(1, 'ground', this.ground),
        objectLayer(2, 'objects', this.objects),
        tileLayer(3, 'overhead', this.overhead),
        tileLayer(4, 'collision', this.blocked, false),
        objectLayer(5, 'spots', spotObjects),
        objectLayer(6, 'lights', this.lights),
      ],
      tilesets: [
        {
          firstgid: 1,
          name: TILESET_NAME,
          image: `${TILESET_NAME}.png`,
          tilewidth: TILE,
          tileheight: TILE,
          columns: TILESET_COLUMNS,
          tilecount: TILE_NAMES.length,
          imagewidth: TILESET_COLUMNS * TILE,
          imageheight: rows * TILE,
          margin: 0,
          spacing: 0,
        },
      ],
    };
    return { id: this.id, map, spots: this.spots };
  }
}
