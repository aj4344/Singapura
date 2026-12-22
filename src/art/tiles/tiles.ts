// The tileset. Order matters: a tile's Tiled gid is its index + 1, and the map generators and
// committed map.json files depend on it. Only ever APPEND new tiles to the end of TILE_NAMES.
import type { PixelGrid } from '../grid';
import { draw } from '../grid';

export const TILE = 16;

/** Deterministic per-pixel noise for texture specks (no Math.random in art either). */
function hash(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function specks(g: PixelGrid, c: string, density: number, seed: number): void {
  for (let y = 0; y < TILE; y++)
    for (let x = 0; x < TILE; x++) if (hash(x, y, seed) < density) g.set(x, y, c);
}

const t = (fn: (g: PixelGrid) => void): PixelGrid => draw(TILE, TILE, fn);

const grass = (seed: number) =>
  t((g) => {
    g.rect(0, 0, 16, 16, 'l');
    specks(g, 'm', 0.08, seed);
    for (let i = 0; i < 4; i++) {
      const x = Math.floor(hash(i, seed, 7) * 14) + 1;
      const y = Math.floor(hash(seed, i, 9) * 13) + 2;
      g.set(x, y, 'm').set(x + 1, y - 1, 'm');
    }
  });

const water = (seed: number) =>
  t((g) => {
    g.rect(0, 0, 16, 16, 's');
    const y1 = 3 + (seed % 3);
    g.hline(2, 5, y1, 'b').set(6, y1 + 1, 'b');
    g.hline(9, 12, y1 + 7, 'b').set(13, y1 + 8, 'b');
    specks(g, 'c', 0.03, seed + 40);
  });

export const TILE_DEFS: ReadonlyArray<[string, PixelGrid]> = [
  ['grass', grass(1)],
  ['grass2', grass(2)],
  [
    'grass_flowers',
    t((g) => {
      g.stamp(grass(3), 0, 0);
      for (const [x, y, c] of [
        [3, 4, 'p'],
        [11, 3, 'y'],
        [7, 9, 'b'],
        [13, 12, 'p'],
        [2, 12, 'y'],
      ] as const) {
        g.set(x, y, c)
          .set(x - 1, y, c)
          .set(x + 1, y, c)
          .set(x, y - 1, c)
          .set(x, y + 1, c)
          .set(x, y, 'y');
      }
    }),
  ],
  [
    'pave',
    t((g) => {
      g.rect(0, 0, 16, 16, 'f');
      g.hline(0, 15, 0, 'b').vline(0, 0, 15, 'b').hline(0, 15, 8, 'b').vline(8, 0, 15, 'b');
      specks(g, 'b', 0.04, 11);
    }),
  ],
  [
    'pave2',
    t((g) => {
      g.rect(0, 0, 16, 16, 'b');
      g.hline(0, 15, 0, 'f').vline(0, 0, 15, 'f');
      specks(g, 'f', 0.05, 12);
    }),
  ],
  [
    'road',
    t((g) => {
      g.rect(0, 0, 16, 16, 'n');
      specks(g, 'k', 0.06, 13);
    }),
  ],
  [
    'road_line_h',
    t((g) => {
      g.rect(0, 0, 16, 16, 'n');
      specks(g, 'k', 0.06, 14);
      g.rect(3, 7, 10, 2, 'b');
    }),
  ],
  [
    'road_line_v',
    t((g) => {
      g.rect(0, 0, 16, 16, 'n');
      specks(g, 'k', 0.06, 15);
      g.rect(7, 3, 2, 10, 'b');
    }),
  ],
  [
    'zebra_h',
    t((g) => {
      g.rect(0, 0, 16, 16, 'n');
      for (const x of [1, 6, 11]) g.rect(x, 1, 4, 14, 'b');
    }),
  ],
  [
    'zebra_v',
    t((g) => {
      g.rect(0, 0, 16, 16, 'n');
      for (const y of [1, 6, 11]) g.rect(1, y, 14, 4, 'b');
    }),
  ],
  ['water', water(1)],
  ['water2', water(2)],
  [
    'water_edge',
    t((g) => {
      g.stamp(water(3), 0, 0);
      g.rect(0, 0, 16, 3, 'b');
      g.hline(0, 15, 3, 'n');
      g.hline(0, 15, 4, 'c');
    }),
  ],
  [
    'deck',
    t((g) => {
      g.rect(0, 0, 16, 16, 'y');
      for (const y of [3, 7, 11, 15]) g.hline(0, 15, y, '3');
      for (const [x, y] of [
        [2, 1],
        [13, 5],
        [6, 9],
        [10, 13],
      ] as const)
        g.set(x, y, 'f');
    }),
  ],
  [
    'hawker_floor',
    t((g) => {
      g.rect(0, 0, 16, 16, 'b');
      g.rect(0, 0, 8, 8, 'f');
      g.rect(8, 8, 8, 8, 'f');
    }),
  ],
  [
    'peranakan',
    t((g) => {
      g.rect(0, 0, 16, 16, 'b');
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 16; x++)
          if (Math.abs(x - 7.5) + Math.abs(y - 7.5) === 7) g.set(x, y, 't');
      g.rect(6, 6, 4, 4, 'p');
      g.set(7, 7, 'y').set(8, 8, 'y').set(8, 7, 'r').set(7, 8, 'r');
      for (const [x, y] of [
        [0, 0],
        [15, 0],
        [0, 15],
        [15, 15],
      ] as const)
        g.set(x, y, 't');
      g.set(7, 2, 'l')
        .set(8, 2, 'l')
        .set(7, 13, 'l')
        .set(8, 13, 'l')
        .set(2, 7, 'l')
        .set(2, 8, 'l')
        .set(13, 7, 'l')
        .set(13, 8, 'l');
    }),
  ],
  [
    'void_floor',
    t((g) => {
      g.rect(0, 0, 16, 16, 'f');
      g.dither(0, 0, 16, 2, 'f', 'b');
      g.hline(0, 15, 15, 'b').vline(15, 0, 15, 'b');
    }),
  ],
  [
    'brick',
    t((g) => {
      g.rect(0, 0, 16, 16, 'r');
      for (const y of [3, 7, 11, 15]) g.hline(0, 15, y, 'p');
      for (const [y, off] of [
        [0, 0],
        [4, 4],
        [8, 0],
        [12, 4],
      ] as const)
        for (let x = off; x < 16; x += 8) g.vline(x, y, y + 2, 'p');
    }),
  ],
  [
    'plaza',
    t((g) => {
      g.rect(0, 0, 16, 16, 'b');
      g.hline(0, 15, 0, 's').vline(0, 0, 15, 's');
      g.set(5, 5, 'f').set(11, 10, 'f');
    }),
  ],
  [
    'airport_floor',
    t((g) => {
      g.rect(0, 0, 16, 16, 'b');
      g.line(2, 14, 6, 10, 's');
      g.line(9, 6, 11, 4, 's');
      g.hline(0, 15, 0, 'f');
    }),
  ],
  [
    'sand',
    t((g) => {
      g.rect(0, 0, 16, 16, 'f');
      specks(g, 'y', 0.12, 21);
    }),
  ],
  [
    'rubber',
    t((g) => {
      g.rect(0, 0, 16, 16, 'p');
      specks(g, 'r', 0.15, 22);
    }),
  ],
  [
    'track',
    t((g) => {
      g.rect(0, 0, 16, 16, 'r');
      specks(g, 'p', 0.1, 23);
      g.vline(0, 0, 15, 'b');
    }),
  ],
  [
    'hedge',
    t((g) => {
      g.rect(0, 0, 16, 16, 'l');
      specks(g, 'm', 0.25, 24);
      g.hline(0, 15, 0, 'm');
      g.rect(0, 13, 16, 3, 'n');
      g.hline(0, 15, 12, 'l');
    }),
  ],
  [
    'fence',
    t((g) => {
      g.stamp(grass(5), 0, 0);
      g.hline(0, 15, 5, 'b').hline(0, 15, 9, 'b');
      for (const x of [1, 8]) g.rect(x, 2, 2, 11, 'b');
      g.hline(0, 15, 13, 'n');
    }),
  ],
  [
    'walkway',
    t((g) => {
      g.rect(0, 0, 16, 16, 'b');
      g.dither(0, 0, 16, 4, 'f', 'b');
      g.hline(0, 15, 15, 'f');
    }),
  ],
  [
    'stairs_down',
    t((g) => {
      g.rect(0, 0, 16, 16, 'n');
      for (const y of [2, 6, 10, 14]) g.hline(1, 14, y, 'b');
      g.vline(0, 0, 15, 'b').vline(15, 0, 15, 'b');
    }),
  ],
  [
    'roof_walk',
    t((g) => {
      g.rect(0, 0, 16, 5, 't');
      g.hline(0, 15, 0, 'b');
      g.hline(0, 15, 5, 'n');
      for (const x of [3, 7, 11, 15]) g.vline(x, 1, 4, 'm');
    }),
  ],
  [
    'roof_walk_red',
    t((g) => {
      g.rect(0, 0, 16, 5, 'r');
      g.hline(0, 15, 0, 'b');
      g.hline(0, 15, 5, 'n');
      for (const x of [3, 7, 11, 15]) g.vline(x, 1, 4, 'p');
    }),
  ],
  [
    'shade',
    t((g) => {
      g.dither(0, 0, 16, 16, 'f', 'b');
    }),
  ],
  [
    'drain',
    t((g) => {
      g.rect(0, 0, 16, 16, 'n');
      for (const x of [2, 5, 8, 11, 14]) g.vline(x, 2, 13, 'k');
      g.hline(0, 15, 0, 'b').hline(0, 15, 15, 'b');
    }),
  ],
  [
    'block',
    t((g) => {
      g.frame(0, 0, 16, 16, 'r');
      g.line(0, 0, 15, 15, 'r');
      g.line(15, 0, 0, 15, 'r');
    }),
  ],
  [
    'red_carpet',
    t((g) => {
      g.rect(0, 0, 16, 16, 'r');
      g.vline(0, 0, 15, 'y').vline(15, 0, 15, 'y');
    }),
  ],
  [
    'mosaic',
    t((g) => {
      g.rect(0, 0, 16, 16, 'b');
      for (let y = 0; y < 16; y += 4)
        for (let x = 0; x < 16; x += 4) g.rect(x + 1, y + 1, 2, 2, (x + y) % 8 === 0 ? 'y' : 't');
    }),
  ],
  [
    // the hedge seen from above, for rows that run north to south
    'hedge_side',
    t((g) => {
      g.rect(0, 0, 16, 16, 'l');
      specks(g, 'm', 0.25, 25);
      g.vline(0, 0, 15, 'n').vline(15, 0, 15, 'n');
      g.vline(1, 0, 15, 'm');
    }),
  ],
  [
    // floor-to-ceiling windows of the arrival hall, upper half (sky) and lower half (ledge)
    'glass_wall',
    t((g) => {
      g.rect(0, 0, 16, 16, 's');
      g.line(3, 13, 12, 4, 'b').line(6, 14, 13, 7, 'b');
      g.vline(0, 0, 15, 't').hline(0, 15, 0, 't');
    }),
  ],
  [
    'glass_ledge',
    t((g) => {
      g.rect(0, 0, 16, 16, 's');
      g.vline(0, 0, 9, 't');
      g.rect(0, 9, 16, 7, 'b');
      g.hline(0, 15, 9, 't').hline(0, 15, 15, 'n').hline(0, 15, 14, 'f');
    }),
  ],
  [
    // indoor walls seen from above, for the sides and the south edge of the hall
    'hall_wall',
    t((g) => {
      g.rect(0, 0, 16, 16, 'n');
      g.rect(2, 2, 12, 12, 't');
      g.rect(4, 4, 8, 8, 'n');
    }),
  ],
  [
    'hall_carpet',
    t((g) => {
      g.rect(0, 0, 16, 16, 't');
      for (const [x, y] of [
        [3, 3],
        [11, 3],
        [7, 7],
        [15, 7],
        [3, 11],
        [11, 11],
        [7, 15],
        [15, 15],
      ] as const)
        g.set(x, y, 'm').set((x + 1) % 16, y, 'm');
      g.set(7, 3, 'y').set(15, 11, 'y');
    }),
  ],
];

export const TILE_NAMES: readonly string[] = TILE_DEFS.map(([name]) => name);

/** gid (1-based, as stored in Tiled layers) for a tile name. */
export function gid(name: string): number {
  const i = TILE_NAMES.indexOf(name);
  if (i < 0) throw new Error(`Unknown tile "${name}"`);
  return i + 1;
}

export const TILESET_COLUMNS = 8;
export const TILESET_NAME = 'chope-tiles';
