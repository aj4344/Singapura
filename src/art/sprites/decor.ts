// Decor: buildings, furniture, trees and landmarks, painted in code. Each entry knows its size,
// the y (from its top) where it meets the ground (for depth sorting against characters), the
// tiles it blocks (relative to its top-left tile), and optional night lights drawn above the
// night tint (windows, lamps, lanterns).
import type { PixelGrid } from '../grid';
import { draw } from '../grid';
import { NAME_TO_KEY } from '../palette';
import type { ColorName, Facing } from '../../shared/ids';
import type { SpriteVariant } from '../../shared/types';
import { COMPANION_PROPS, sitFrame, walkFrame } from './characters';

export interface DecorDef {
  w: number;
  h: number;
  /** Ground line in px from the top of the image; characters below it draw in front. */
  baseY: number;
  /** Blocked tiles as [x, y, w, h] in tiles, relative to the top-left tile of the image. */
  footprint: readonly (readonly [number, number, number, number])[];
  paint: () => PixelGrid;
  lights?: () => PixelGrid;
  /** Gentle idle animation (sway/breathe) applied by the renderer. */
  idle?: 'breathe' | 'sway';
}

function hash(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 2654435761) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const key = (c: ColorName) => NAME_TO_KEY[c];

// ---------------------------------------------------------------- HDB block

const HDB_WINDOW_X = [4, 20, 36, 80, 96, 112];
function hdbWindows(each: (x0: number, y0: number, i: number, f: number) => void): void {
  for (let f = 0; f < 6; f++) HDB_WINDOW_X.forEach((x0, i) => each(x0, 10 + f * 12, i, f));
}

function hdbBlock(wall: ColorName, seed: number): DecorDef {
  const W = key(wall);
  return {
    w: 128,
    h: 96,
    baseY: 96,
    footprint: [[0, 0, 8, 6]],
    paint: () =>
      draw(128, 96, (g) => {
        g.rect(0, 0, 128, 82, W);
        // parapet and roof edge
        g.rect(0, 0, 128, 6, 'b');
        g.hline(0, 127, 6, 'n');
        g.dither(0, 7, 128, 1, W, 'b');
        // central stair/lift core
        g.rect(54, 6, 20, 76, 'b');
        for (let y = 10; y < 78; y += 12) g.rect(60, y, 8, 6, 'n');
        g.rect(57, 7, 14, 3, 'n');
        g.hline(59, 68, 8, 'b');
        hdbWindows((x0, y0, i, f) => {
          g.rect(x0, y0, 12, 7, 's');
          g.hline(x0, x0 + 11, y0, 'b');
          g.vline(x0 + 6, y0, y0 + 6, 'b');
          g.hline(x0 - 1, x0 + 12, y0 + 7, 'b');
          // laundry poles on some windows
          if (hash(i, f, seed) < 0.45) {
            for (const px of [x0 + 1, x0 + 5, x0 + 9]) g.vline(px, y0 + 8, y0 + 10, 'y');
            const clothes = ['p', 't', 'f', 'r', 'o', 'm'];
            g.rect(x0 + 2, y0 + 8, 2, 3, clothes[(i + f + seed) % 6]!);
            g.rect(x0 + 6, y0 + 8, 3, 2, clothes[(i * 2 + f + seed) % 6]!);
          } else if (hash(f, i, seed + 3) < 0.3) {
            g.rect(x0 + 1, y0 + 8, 10, 2, 'l');
            g.set(x0 + 3, y0 + 8, 'p').set(x0 + 8, y0 + 8, 'y');
          }
        });
        // floor bands
        for (let f = 1; f < 6; f++) g.dither(0, 9 + f * 12 - 1, 54, 1, W, 'b');
        for (let f = 1; f < 6; f++) g.dither(74, 9 + f * 12 - 1, 54, 1, W, 'b');
        // ground floor (void deck back wall)
        g.rect(0, 82, 128, 14, 'n');
        g.hline(0, 127, 82, 'k');
        g.rect(58, 84, 12, 12, 'b');
        g.vline(63, 84, 95, 'n');
        g.rect(14, 85, 20, 8, 'r');
        for (let x = 14; x < 34; x += 4) g.vline(x, 85, 92, 'n');
        g.hline(14, 33, 89, 'n');
        g.rect(92, 85, 16, 8, 'f');
        g.hline(94, 105, 87, 'k').hline(94, 102, 89, 'k').set(96, 91, 'r');
        g.frame(0, 0, 128, 96, 'k');
      }),
    lights: () =>
      draw(128, 96, (g) => {
        hdbWindows((x0, y0, i, f) => {
          if (hash(i * 3 + 1, f * 7 + 2, seed + 11) < 0.6) {
            g.rect(x0 + 1, y0 + 1, 5, 6, 'f');
            g.rect(x0 + 7, y0 + 1, 5, 6, hash(i, f, seed + 5) < 0.5 ? 'f' : 'y');
          }
        });
        for (let y = 10; y < 78; y += 12) g.rect(61, y + 1, 6, 4, 'f');
        g.hline(2, 125, 83, 'b');
      }),
  };
}

// ---------------------------------------------------------------- hawker stalls

function stallBack(c: ColorName): DecorDef {
  const C = key(c);
  return {
    w: 48,
    h: 32,
    baseY: 18,
    // The row behind the counters stays open so hawkers can walk to their stalls.
    footprint: [[0, 0, 3, 1]],
    paint: () =>
      draw(48, 32, (g) => {
        g.rect(0, 10, 48, 20, 'n');
        g.hline(3, 44, 15, 'b');
        g.rect(4, 12, 6, 3, 'y').rect(12, 12, 4, 3, 'p').rect(36, 12, 6, 3, 'l');
        g.rect(28, 17, 15, 9, 'f');
        for (let y = 19; y < 25; y += 2) g.hline(30, 41, y, 'k');
        g.rect(5, 20, 9, 6, 'b');
        g.hline(5, 13, 20, 'f');
        g.rect(16, 21, 7, 5, 'n');
        g.frame(16, 21, 7, 5, 'b');
        g.rect(0, 0, 48, 10, C);
        g.rect(3, 2, 42, 7, 'b');
        for (let x = 0; x < 48; x += 4) g.rect(x, 10, 2, 2, C);
        g.vline(0, 0, 31, 'b').vline(47, 0, 31, 'b');
        g.rect(46, 10, 2, 22, C);
        g.frame(0, 0, 48, 32, 'k');
      }),
    lights: () =>
      draw(48, 32, (g) => {
        for (const x of [10, 24, 38]) g.rect(x, 11, 2, 2, 'b');
        g.dither(2, 13, 44, 6, 'f', '.');
        g.rect(3, 2, 42, 7, 'f');
      }),
  };
}

function stallCounter(c: ColorName): DecorDef {
  const C = key(c);
  return {
    w: 48,
    h: 24,
    baseY: 24,
    footprint: [[0, 1, 3, 1]],
    paint: () =>
      draw(48, 24, (g) => {
        g.rect(0, 8, 48, 4, 'b');
        g.hline(0, 47, 8, 'f');
        g.rect(0, 12, 48, 12, C);
        g.hline(0, 47, 12, 'b');
        g.rect(4, 14, 14, 6, 's');
        g.frame(4, 14, 14, 6, 'b');
        g.rect(6, 16, 3, 2, 'y').rect(11, 16, 4, 2, 'r');
        g.ellipse(24, 4, 8, 5, 'b');
        g.hline(25, 30, 5, 'y');
        g.ellipse(34, 5, 6, 4, 'b');
        g.hline(35, 38, 6, '3');
        g.rect(42, 4, 3, 5, 'l');
        g.frame(0, 8, 48, 16, 'k');
      }),
  };
}

/** Food pictogram on a stall's signboard: tells stalls apart without any text or brand. */
function stallSign(paint: (g: PixelGrid) => void): DecorDef {
  const board = () =>
    draw(48, 16, (g) => {
      paint(g);
      // the same picture on both ends of the board
      g.stamp(g.crop(6, 0, 12, 10), 30, 0);
    });
  // Drawn again among the lights, so the picture stays readable on the lit board at night.
  return { w: 48, h: 16, baseY: 19, footprint: [], paint: board, lights: board };
}

const STALL_SIGNS: Record<string, DecorDef> = {
  // a cup of kopi with a saucer
  sign_kopi: stallSign((g) => {
    g.rect(9, 3, 5, 4, '3').hline(9, 13, 3, 'k').set(14, 4, '3').set(15, 5, '3').set(14, 6, '3');
    g.hline(7, 15, 7, 'k');
  }),
  // a plate of rice and dishes
  sign_rice: stallSign((g) => {
    g.ellipse(7, 3, 10, 5, 'y').rect(9, 3, 3, 2, 'l').rect(12, 4, 3, 2, 'r');
    g.hline(8, 15, 7, 'k');
  }),
  // a noodle bowl with chopsticks
  sign_noodle: stallSign((g) => {
    g.hline(7, 15, 4, 'y').rect(8, 5, 7, 2, 'r').hline(9, 13, 7, 'r');
    g.line(12, 3, 16, 2, '3');
  }),
  // coconut rice in a leaf
  sign_coconut: stallSign((g) => {
    g.rect(7, 5, 9, 3, 'l').ellipse(9, 2, 5, 4, 'f').set(14, 4, 'r').set(13, 5, 'r');
  }),
  // folded flatbread and curry
  sign_prata: stallSign((g) => {
    g.rect(7, 3, 5, 5, 'y').line(7, 7, 11, 3, '2').rect(13, 5, 4, 3, 'r');
  }),
  // shaved ice
  sign_dessert: stallSign((g) => {
    g.rect(10, 2, 3, 1, 'r').rect(9, 3, 5, 1, 'p').rect(8, 4, 7, 1, 't').rect(8, 5, 7, 1, 's');
    g.hline(9, 13, 6, 'n').hline(10, 12, 7, 'n');
  }),
};

// ---------------------------------------------------------------- nature

const treeRain: DecorDef = {
  w: 48,
  h: 48,
  baseY: 46,
  footprint: [[1, 2, 1, 1]],
  idle: 'sway',
  paint: () =>
    draw(48, 48, (g) => {
      g.rect(21, 24, 6, 22, '3');
      g.vline(22, 26, 44, '2');
      g.rect(18, 44, 12, 3, '3');
      g.ellipse(0, 2, 48, 28, 'l');
      g.ellipse(6, 0, 24, 14, 'l');
      g.ellipse(22, 1, 22, 14, 'l');
      for (let y = 0; y < 30; y++)
        for (let x = 0; x < 48; x++)
          if (g.get(x, y) === 'l' && hash(x, y, 4) < 0.18) g.set(x, y, y < 14 ? 'm' : 'n');
      g.outline('k');
    }),
};

const treeSmall: DecorDef = {
  w: 32,
  h: 32,
  baseY: 30,
  footprint: [[0, 1, 2, 1]],
  idle: 'sway',
  paint: () =>
    draw(32, 32, (g) => {
      g.rect(14, 16, 4, 14, '3');
      g.vline(15, 18, 28, '2');
      g.ellipse(2, 0, 28, 20, 'l');
      for (let y = 0; y < 20; y++)
        for (let x = 0; x < 32; x++)
          if (g.get(x, y) === 'l' && hash(x, y, 8) < 0.2) g.set(x, y, y < 9 ? 'm' : 'n');
      g.outline('k');
    }),
};

const palm: DecorDef = {
  w: 16,
  h: 48,
  baseY: 46,
  footprint: [[0, 2, 1, 1]],
  idle: 'sway',
  paint: () =>
    draw(16, 48, (g) => {
      for (let y = 12; y < 47; y++) {
        const x = 7 + Math.round(Math.sin(y / 9) * 1.2);
        g.rect(x, y, 3, 1, y % 4 === 0 ? '3' : 'y');
      }
      for (const [dx, dy] of [
        [-7, 3],
        [7, 3],
        [-6, -4],
        [6, -4],
        [0, -8],
        [-3, 6],
        [3, 6],
      ] as const)
        g.line(8, 10, 8 + dx, 10 + dy, 'l');
      g.line(8, 9, 1, 13, 'm').line(8, 9, 15, 13, 'm');
      g.rect(7, 11, 3, 2, '3');
      g.outline('k');
    }),
};

const bush: DecorDef = {
  w: 16,
  h: 16,
  baseY: 15,
  footprint: [[0, 0, 1, 1]],
  paint: () =>
    draw(16, 16, (g) => {
      g.ellipse(1, 3, 14, 12, 'l');
      g.set(4, 5, 'm')
        .set(9, 4, 'm')
        .set(11, 8, 'm')
        .set(5, 9, 'p')
        .set(10, 11, 'p')
        .set(7, 7, 'y');
      g.outline('k');
    }),
};

const planter: DecorDef = {
  w: 32,
  h: 16,
  baseY: 16,
  footprint: [[0, 0, 2, 1]],
  paint: () =>
    draw(32, 16, (g) => {
      g.ellipse(1, 0, 14, 10, 'l');
      g.ellipse(14, 1, 16, 9, 'l');
      g.set(5, 3, 'p')
        .set(9, 2, 'y')
        .set(19, 4, 'p')
        .set(24, 2, 'b')
        .set(27, 5, 'p')
        .set(12, 5, 'm')
        .set(22, 6, 'm');
      g.rect(0, 8, 32, 8, 'b');
      g.hline(0, 31, 8, 'f');
      g.hline(0, 31, 15, 'f');
      g.outline('k');
    }),
};

// ---------------------------------------------------------------- street furniture

const lampPost: DecorDef = {
  w: 16,
  h: 48,
  baseY: 46,
  footprint: [[0, 2, 1, 1]],
  paint: () =>
    draw(16, 48, (g) => {
      g.rect(7, 8, 2, 37, 'n');
      g.rect(5, 44, 6, 3, 'n');
      g.rect(4, 4, 8, 4, 'n');
      g.rect(5, 7, 6, 2, 'f');
      g.outline('k');
    }),
  lights: () =>
    draw(16, 48, (g) => {
      g.ellipse(1, 3, 14, 12, 'f');
      g.dither(0, 12, 16, 6, 'f', '.');
      g.rect(5, 7, 6, 2, 'b');
    }),
};

const bench: DecorDef = {
  w: 32,
  h: 16,
  baseY: 4,
  footprint: [],
  paint: () =>
    draw(32, 16, (g) => {
      g.rect(1, 3, 30, 3, 'y');
      g.hline(1, 30, 3, 'f');
      g.rect(1, 7, 30, 3, 'y');
      g.hline(1, 30, 9, '3');
      g.rect(3, 10, 2, 5, 'n').rect(27, 10, 2, 5, 'n');
      g.outline('k');
    }),
};

const stoneTable: DecorDef = {
  w: 16,
  h: 16,
  baseY: 14,
  footprint: [[0, 0, 1, 1]],
  paint: () =>
    draw(16, 16, (g) => {
      g.rect(6, 8, 4, 6, 'b');
      g.ellipse(1, 1, 14, 9, 'b');
      g.hline(3, 12, 8, 'f');
      g.frame(4, 3, 8, 4, 'n');
      g.vline(8, 3, 6, 'n');
      g.set(5, 3, 'r').set(10, 6, 'k').set(7, 4, 'r');
      g.outline('k');
    }),
};

const stoneStool: DecorDef = {
  w: 16,
  h: 16,
  baseY: 4,
  footprint: [],
  paint: () =>
    draw(16, 16, (g) => {
      g.rect(6, 10, 4, 4, 'b');
      g.ellipse(4, 7, 8, 5, 'b');
      g.hline(5, 10, 10, 'f');
      g.outline('k');
    }),
};

const roundTable: DecorDef = {
  w: 16,
  h: 16,
  baseY: 14,
  footprint: [[0, 0, 1, 1]],
  paint: () =>
    draw(16, 16, (g) => {
      g.rect(7, 8, 2, 5, 'n');
      g.ellipse(4, 12, 8, 3, 'n');
      g.ellipse(0, 2, 16, 8, 'b');
      g.hline(2, 13, 8, 'f');
      g.set(4, 4, 'f').set(5, 4, 'f');
      g.outline('k');
    }),
};

const stool: DecorDef = {
  w: 16,
  h: 16,
  baseY: 4,
  footprint: [],
  paint: () =>
    draw(16, 16, (g) => {
      g.line(5, 10, 4, 14, 'r').line(10, 10, 11, 14, 'r');
      g.ellipse(4, 7, 8, 4, 'r');
      g.hline(5, 10, 7, 'p');
      g.outline('k');
    }),
};

const trayReturn: DecorDef = {
  w: 32,
  h: 32,
  baseY: 32,
  footprint: [[0, 0, 2, 2]],
  paint: () =>
    draw(32, 32, (g) => {
      g.rect(0, 0, 32, 9, 'l');
      g.rect(2, 2, 28, 5, 'b');
      g.rect(1, 9, 30, 23, 'n');
      const trays = ['y', 't', 'r', 'y', 'p'];
      for (let i = 0; i < 4; i++) {
        const y = 12 + i * 5;
        g.hline(2, 29, y + 3, 'b');
        for (let j = 0; j < 3; j++)
          if ((i + j) % 2 === 0) g.rect(4 + j * 9, y, 7, 2, trays[(i + j) % 5]!);
      }
      g.frame(0, 0, 32, 32, 'k');
    }),
};

const provisionShop: DecorDef = {
  w: 64,
  h: 48,
  baseY: 48,
  footprint: [[0, 0, 4, 3]],
  paint: () =>
    draw(64, 48, (g) => {
      g.rect(0, 0, 64, 48, 'f');
      g.rect(0, 0, 64, 11, 'y');
      g.rect(3, 2, 58, 7, 'b');
      for (let x = 0; x < 64; x += 8) g.rect(x, 11, 4, 7, 'r');
      for (let x = 4; x < 64; x += 8) g.rect(x, 11, 4, 7, 'b');
      g.rect(4, 19, 56, 27, 'n');
      const goods = ['r', 'y', 'l', 't', 'p', 'b', 'o', 'm'];
      for (let r = 0; r < 3; r++) {
        g.hline(5, 58, 24 + r * 6, 'b');
        for (let x = 6; x < 58; x += 3)
          g.rect(x, 21 + r * 6, 2, 3, goods[(x + r * 3) % goods.length]!);
      }
      g.rect(6, 38, 12, 8, '3');
      g.rect(46, 38, 12, 8, '3');
      for (let x = 7; x < 17; x += 2) g.set(x, 39, 'y').set(x + 1, 41, 'r');
      for (let x = 47; x < 57; x += 2) g.set(x, 39, 'l').set(x + 1, 41, 'y');
      g.frame(0, 0, 64, 48, 'k');
    }),
  lights: () =>
    draw(64, 48, (g) => {
      g.dither(5, 20, 54, 18, 'f', '.');
      g.rect(3, 2, 58, 7, 'f');
    }),
};

const mrtEntrance: DecorDef = {
  w: 48,
  h: 48,
  baseY: 32,
  footprint: [
    [0, 0, 3, 2],
    [0, 2, 1, 1],
    [2, 2, 1, 1],
  ],
  paint: () =>
    draw(48, 48, (g) => {
      g.rect(2, 12, 2, 34, 'b').rect(44, 12, 2, 34, 'b');
      g.rect(6, 14, 36, 18, 's');
      g.frame(6, 14, 36, 18, 'b');
      g.vline(18, 14, 31, 'b').vline(30, 14, 31, 'b');
      g.rect(12, 32, 24, 14, 'n');
      for (let y = 34; y < 46; y += 3) g.hline(13, 34, y, 'b');
      g.rect(0, 6, 48, 7, 't');
      g.hline(0, 47, 6, 'b');
      g.hline(0, 47, 12, 'n');
      g.rect(12, 0, 24, 6, 'b');
      g.outline('k');
    }),
  lights: () =>
    draw(48, 48, (g) => {
      g.rect(12, 0, 24, 6, 'f');
      g.dither(7, 15, 34, 16, 'f', '.');
    }),
};

const busStop: DecorDef = {
  w: 48,
  h: 32,
  baseY: 6,
  footprint: [],
  paint: () =>
    draw(48, 32, (g) => {
      g.rect(3, 8, 2, 23, 'b').rect(43, 8, 2, 23, 'b');
      g.rect(8, 10, 32, 9, 's');
      g.frame(8, 10, 32, 9, 'b');
      g.rect(12, 22, 24, 3, 'y');
      g.vline(14, 25, 29, 'n').vline(33, 25, 29, 'n');
      g.rect(0, 2, 48, 6, 't');
      g.hline(0, 47, 2, 'b');
      g.hline(0, 47, 7, 'n');
      g.outline('k');
    }),
  lights: () => draw(48, 32, (g) => g.dither(4, 8, 40, 4, 'f', '.')),
};

const playground: DecorDef = {
  w: 64,
  h: 48,
  baseY: 46,
  footprint: [[0, 1, 4, 2]],
  paint: () =>
    draw(64, 48, (g) => {
      g.rect(6, 14, 4, 30, 'r').rect(26, 14, 4, 30, 'r');
      g.rect(4, 6, 28, 8, 'y');
      for (let r = 0; r < 4; r++) g.hline(4 + r * 2, 31 - r * 2, 6 - r, 'r');
      g.rect(8, 26, 20, 3, 't');
      g.line(30, 28, 50, 44, 'y').line(30, 29, 50, 45, 'y').line(31, 30, 51, 45, 'f');
      g.rect(48, 42, 10, 3, 'y');
      for (let y = 30; y < 44; y += 3) g.hline(10, 25, y, 'n');
      g.vline(14, 30, 43, 'n').vline(20, 30, 43, 'n');
      g.rect(36, 10, 2, 16, 'm').rect(58, 10, 2, 16, 'm').hline(36, 59, 10, 'm');
      g.vline(44, 11, 20, 'b').vline(52, 11, 20, 'b');
      g.rect(42, 20, 5, 2, 'p').rect(50, 20, 5, 2, 'o');
      g.outline('k');
    }),
};

const cat: DecorDef = {
  w: 16,
  h: 16,
  baseY: 12,
  footprint: [],
  idle: 'breathe',
  paint: () =>
    draw(16, 16, (g) => {
      g.ellipse(2, 8, 10, 6, 'y');
      g.circle(11, 9, 2, 'y');
      g.set(10, 6, 'y').set(12, 6, 'y');
      g.line(2, 12, 0, 9, 'y');
      g.set(5, 9, '3').set(7, 9, '3').set(4, 11, 'b').set(6, 12, 'b');
      g.outline('k');
      g.set(11, 9, 'k').set(12, 10, 'p');
    }),
};

const bicycle: DecorDef = {
  w: 16,
  h: 16,
  baseY: 14,
  footprint: [],
  paint: () =>
    draw(16, 16, (g) => {
      for (const cx of [3, 12]) {
        for (let a = 0; a < 16; a++)
          g.set(
            cx + Math.round(Math.cos((a / 16) * Math.PI * 2) * 3),
            11 + Math.round(Math.sin((a / 16) * Math.PI * 2) * 3),
            'k',
          );
      }
      g.line(3, 11, 7, 7, 'm')
        .line(7, 7, 12, 11, 'm')
        .line(7, 7, 11, 7, 'm')
        .line(11, 7, 12, 11, 'm');
      g.hline(5, 8, 6, 'k');
      g.line(11, 7, 12, 4, 'n').hline(11, 13, 4, 'n');
    }),
};

const bin: DecorDef = {
  w: 16,
  h: 16,
  baseY: 15,
  footprint: [[0, 0, 1, 1]],
  paint: () =>
    draw(16, 16, (g) => {
      g.rect(4, 4, 8, 11, 'l');
      g.hline(3, 12, 3, 'm');
      g.vline(6, 6, 13, 'm');
      g.rect(7, 7, 3, 3, 'b');
      g.outline('k');
    }),
};

const hdbPillar: DecorDef = {
  w: 16,
  h: 32,
  baseY: 30,
  footprint: [[0, 1, 1, 1]],
  paint: () =>
    draw(16, 32, (g) => {
      g.rect(5, 0, 6, 29, 'b');
      g.vline(5, 0, 28, 'f');
      g.vline(10, 0, 28, 'f');
      g.rect(4, 27, 8, 4, 'n');
      g.outline('k');
    }),
};

const walkwayPost: DecorDef = {
  w: 16,
  h: 32,
  baseY: 30,
  footprint: [],
  paint: () =>
    draw(16, 32, (g) => {
      g.rect(7, 0, 2, 30, 'b');
      g.vline(7, 0, 29, 'f');
      g.rect(6, 28, 4, 3, 'n');
      g.outline('k');
    }),
};

// ---------------------------------------------------------------- arrival hall

/** Baggage belt: a loop of dark slats with luggage riding on it. */
const carousel: DecorDef = {
  w: 80,
  h: 48,
  baseY: 46,
  footprint: [[0, 1, 5, 2]],
  paint: () =>
    draw(80, 48, (g) => {
      g.rect(3, 16, 74, 29, 'n');
      g.rect(1, 20, 78, 21, 'n');
      g.frame(3, 16, 74, 29, 's');
      for (let x = 8; x < 74; x += 6) g.vline(x, 18, 23, 's').vline(x, 38, 43, 's');
      g.rect(14, 25, 52, 12, 'b');
      g.rect(16, 27, 48, 8, 't');
      g.hline(18, 61, 29, 'm');
      const bag = (x: number, y: number, w: number, h: number, c: string, band: string) => {
        g.rect(x, y, w, h, c);
        g.frame(x, y, w, h, 'k');
        g.vline(x + 3, y + 1, y + h - 2, band).vline(x + w - 4, y + 1, y + h - 2, band);
        g.hline(x + (w >> 1) - 2, x + (w >> 1) + 1, y - 1, 'k');
      };
      bag(10, 10, 14, 11, 'r', 'p');
      bag(32, 11, 12, 10, 'o', 'p');
      bag(54, 8, 13, 13, 'y', 'b');
      bag(20, 33, 14, 9, 'l', 'm');
      bag(50, 33, 12, 9, 'p', 'b');
      g.outline('k');
    }),
};

/** Arrivals board on a stand: rows of coloured blocks and a plane, no words. */
const flightBoard: DecorDef = {
  w: 64,
  h: 48,
  baseY: 46,
  footprint: [[0, 2, 4, 1]],
  paint: () =>
    draw(64, 48, (g) => {
      g.rect(6, 34, 3, 12, 's').rect(55, 34, 3, 12, 's');
      g.rect(1, 2, 62, 33, 'n');
      g.frame(1, 2, 62, 33, 't');
      boardRows(g);
      g.outline('k');
    }),
  lights: () => draw(64, 48, boardRows),
};
function boardRows(g: PixelGrid): void {
  // a small plane, nose to the right
  g.hline(5, 15, 7, 'y').hline(6, 14, 8, 'y');
  g.line(10, 7, 7, 4, 'y').line(10, 8, 7, 11, 'y').vline(5, 5, 7, 'y');
  g.hline(20, 58, 8, 't');
  const status = ['m', 'm', 'y', 'm', 'r'];
  for (let r = 0; r < 4; r++) {
    const y = 14 + r * 5;
    g.rect(5, y, 9, 2, 'b');
    g.rect(17, y, 14 + ((r * 5) % 9), 2, 's');
    g.rect(43, y, 6, 2, 'b');
    g.rect(53, y, 6, 2, status[r]!);
  }
}

const infoDesk: DecorDef = {
  w: 48,
  h: 32,
  baseY: 30,
  footprint: [[0, 1, 3, 1]],
  paint: () =>
    draw(48, 32, (g) => {
      g.rect(1, 12, 46, 6, 'b');
      g.rect(1, 18, 46, 12, 'o');
      g.hline(1, 46, 18, 'p').hline(1, 46, 29, 'n');
      // the "i" of an information point
      g.rect(21, 20, 6, 8, 'b');
      g.rect(23, 21, 2, 1, 'o').rect(23, 23, 2, 4, 'o');
      g.rect(6, 7, 9, 6, 'n').rect(7, 8, 7, 4, 'c');
      g.rect(34, 8, 7, 5, 'l').set(36, 7, 'p').set(38, 6, 'p');
      g.outline('k');
    }),
  lights: () =>
    draw(48, 32, (g) => {
      g.rect(7, 8, 7, 4, 'c');
      g.rect(21, 20, 6, 8, 'b').rect(23, 21, 2, 1, 'o').rect(23, 23, 2, 4, 'o');
    }),
};

const hallSeats: DecorDef = {
  w: 48,
  h: 16,
  baseY: 12,
  footprint: [],
  paint: () =>
    draw(48, 16, (g) => {
      for (let i = 0; i < 3; i++) {
        g.rect(1 + i * 16, 1, 14, 6, 'o');
        g.hline(2 + i * 16, 13 + i * 16, 2, 'p');
        g.rect(1 + i * 16, 8, 14, 4, 'o');
      }
      g.hline(2, 45, 12, 's');
      g.vline(5, 12, 14, 's').vline(42, 12, 14, 's');
      g.outline('k');
    }),
};

/** The indoor garden: a planted island with stepped rocks and running water. */
const indoorGarden: DecorDef = {
  w: 96,
  h: 80,
  baseY: 76,
  footprint: [
    [1, 1, 4, 1],
    [0, 2, 6, 3],
  ],
  paint: () =>
    draw(96, 80, (g) => {
      // stone rim and pond
      g.ellipse(1, 30, 94, 48, 'n');
      g.ellipse(2, 29, 92, 46, 'b');
      g.ellipse(6, 32, 84, 39, 'l');
      g.ellipse(20, 48, 56, 21, 't');
      g.ellipse(23, 50, 50, 17, 's');
      // rock steps
      g.rect(33, 20, 30, 12, 'n').rect(28, 30, 40, 12, 'n').rect(24, 40, 48, 11, 'n');
      g.hline(34, 61, 20, 's').hline(29, 66, 30, 's').hline(25, 70, 40, 's');
      // water running over them
      for (const [x, y0, y1] of [
        [42, 20, 54],
        [44, 20, 56],
        [46, 21, 57],
        [48, 20, 57],
        [50, 21, 56],
        [52, 20, 54],
        [36, 30, 50],
        [60, 30, 51],
      ] as const)
        g.vline(x, y0, y1, 'b').vline(x + 1, y0, y1, 's');
      g.hline(38, 58, 57, 'b').hline(34, 62, 60, 'b').hline(42, 54, 63, 'b');
      // ferns and flowers
      const fern = (x: number, y: number, r: number) => {
        for (let i = -r; i <= r; i++) {
          const h = r - Math.abs(i) / 2;
          g.line(x, y, x + i, Math.round(y - h), i % 2 === 0 ? 'm' : 'l');
        }
      };
      g.ellipse(14, 12, 24, 22, 'l').ellipse(58, 10, 26, 24, 'l').ellipse(32, 3, 32, 20, 'l');
      g.dither(17, 14, 18, 16, 'l', 'm')
        .dither(62, 13, 18, 16, 'l', 'm')
        .dither(37, 6, 22, 12, 'l', 'm');
      for (const [x, y, r] of [
        [14, 48, 9],
        [80, 49, 9],
        [22, 66, 7],
        [74, 66, 7],
        [30, 34, 6],
        [66, 34, 6],
      ] as const)
        fern(x, y, r);
      for (const [x, y, c] of [
        [10, 52, 'p'],
        [18, 58, 'o'],
        [84, 53, 'p'],
        [78, 60, 'y'],
        [27, 68, 'p'],
        [68, 69, 'o'],
        [24, 18, 'p'],
        [72, 17, 'p'],
        [48, 8, 'y'],
      ] as const)
        g.rect(x, y, 2, 2, c);
      g.outline('k');
    }),
};

const fareGate: DecorDef = {
  w: 16,
  h: 32,
  baseY: 30,
  footprint: [[0, 1, 1, 1]],
  paint: () =>
    draw(16, 32, (g) => {
      g.rect(4, 14, 8, 16, 'b');
      g.rect(4, 14, 8, 4, 's');
      g.rect(5, 20, 6, 4, 'n').rect(6, 21, 4, 2, 'm');
      g.rect(1, 21, 3, 5, 'r').rect(12, 21, 3, 5, 'r');
      g.hline(4, 11, 29, 'n');
      g.outline('k');
    }),
  lights: () => draw(16, 32, (g) => g.rect(6, 21, 4, 2, 'm')),
};

const ticketMachine: DecorDef = {
  w: 32,
  h: 32,
  baseY: 30,
  footprint: [[0, 1, 2, 1]],
  paint: () =>
    draw(32, 32, (g) => {
      for (const x of [1, 17]) {
        g.rect(x, 4, 14, 26, 'l');
        g.rect(x, 4, 14, 4, 'm');
        g.rect(x + 2, 10, 10, 7, 'n').rect(x + 3, 11, 8, 5, 'c');
        g.rect(x + 2, 19, 4, 2, 'y').rect(x + 8, 19, 4, 4, 'n');
        g.rect(x + 3, 25, 8, 3, 'n');
      }
      g.outline('k');
    }),
  lights: () => draw(32, 32, (g) => g.rect(4, 11, 8, 5, 'c').rect(20, 11, 8, 5, 'c')),
};

const trolleyRow: DecorDef = {
  w: 32,
  h: 16,
  baseY: 15,
  footprint: [[0, 0, 2, 1]],
  paint: () =>
    draw(32, 16, (g) => {
      for (let i = 0; i < 4; i++) {
        g.frame(1 + i * 7, 2, 10, 9, 's');
        g.hline(2 + i * 7, 9 + i * 7, 11, 'b');
        g.set(3 + i * 7, 13, 'n').set(8 + i * 7, 13, 'n');
      }
      g.vline(30, 0, 8, 'r').hline(27, 30, 0, 'r');
      g.outline('k');
    }),
};

/** The way in from the gates, seen from inside: a mat between two posts. */
const arrivalPosts: DecorDef = {
  w: 80,
  h: 32,
  baseY: 30,
  footprint: [
    [0, 1, 1, 1],
    [4, 1, 1, 1],
  ],
  paint: () =>
    draw(80, 32, (g) => {
      for (const x of [3, 69]) {
        g.rect(x, 8, 8, 22, 'b');
        g.rect(x, 8, 8, 3, 't')
          .rect(x + 2, 14, 4, 8, 'c')
          .hline(x, x + 7, 29, 'n');
      }
      g.rect(3, 1, 74, 7, 'n');
      g.hline(4, 75, 2, 't');
      // arrows pointing into the hall
      for (const x of [22, 38, 54]) g.line(x, 6, x + 3, 3, 'y').line(x + 3, 3, x + 6, 6, 'y');
      g.outline('k');
    }),
  lights: () =>
    draw(80, 32, (g) => {
      for (const x of [22, 38, 54]) g.line(x, 6, x + 3, 3, 'y').line(x + 3, 3, x + 6, 6, 'y');
    }),
};

// Travellers waiting in the hall. They are scenery, not residents: nobody to talk to, only
// people passing through.
const TRAVELLERS: Record<string, [SpriteVariant, Facing, 'stand' | 'sit']> = {
  traveller_a: [person(3, 'long', 'ink', 'pink', 'bone', 'night', 'pants'), 'left', 'stand'],
  traveller_b: [person(1, 'cap', 'skin3', 'leaf', 'kaya', 'ink', 'shorts'), 'up', 'stand'],
  traveller_c: [person(2, 'bob', 'ink', 'sky', 'bone', 'orchid', 'skirt'), 'down', 'sit'],
  traveller_d: [person(3, 'bald', 'ink', 'kaya', 'red', 'night', 'pants'), 'down', 'sit'],
  traveller_e: [person(1, 'bun', 'skin3', 'red', 'bone', 'night', 'dress'), 'right', 'stand'],
};
function person(
  skin: 1 | 2 | 3,
  hair: SpriteVariant['hair'],
  hairColor: ColorName,
  top: ColorName,
  accent: ColorName,
  bottom: ColorName,
  bottomStyle: SpriteVariant['bottomStyle'],
): SpriteVariant {
  return {
    skin,
    hair,
    hairColor,
    top,
    accent,
    bottom,
    bottomStyle,
    shoes: 'ink',
    prop: 'none',
    build: 'regular',
    glasses: false,
  };
}
function traveller([v, facing, how]: [SpriteVariant, Facing, 'stand' | 'sit']): DecorDef {
  return {
    w: 16,
    h: 32,
    baseY: 28,
    footprint: [[0, 1, 1, 1]],
    idle: 'breathe',
    paint: () =>
      draw(16, 32, (g) =>
        g.stamp(how === 'sit' ? sitFrame(v, facing) : walkFrame(v, facing, 0), 0, 6),
      ),
  };
}

const luggage = (body: string, band: string): DecorDef => ({
  w: 16,
  h: 16,
  baseY: 14,
  footprint: [],
  paint: () =>
    draw(16, 16, (g) =>
      g.stamp(COMPANION_PROPS.suitcase!.clone().recolor({ o: body, p: band }), 2, 0),
    ),
});

/** A tissue packet on a choped seat. */
export const TISSUE = draw(10, 7, (g) => {
  g.rect(1, 1, 8, 5, 'b');
  g.rect(1, 3, 8, 2, 'p');
  g.hline(3, 6, 1, 's');
  g.rect(4, 0, 2, 1, 'b');
  g.outline('k');
});

/** A tray carried to the return station. */
export const TRAY = draw(10, 6, (g) => {
  g.rect(0, 2, 10, 3, 'y');
  g.ellipse(2, 0, 6, 4, 'b');
  g.outline('k');
});

const STALL_COLOURS: ColorName[] = ['red', 'teal', 'kaya', 'pink', 'mint', 'orchid'];
const HDB_COLOURS: [ColorName, number][] = [
  ['mint', 1],
  ['pink', 2],
  ['kaya', 3],
  ['teal', 4],
  ['bone', 5],
];

export const DECOR: Record<string, DecorDef> = {
  tree_rain: treeRain,
  tree_small: treeSmall,
  palm,
  bush,
  planter,
  lamp_post: lampPost,
  bench,
  stone_table: stoneTable,
  stone_stool: stoneStool,
  round_table: roundTable,
  stool,
  tray_return: trayReturn,
  provision_shop: provisionShop,
  mrt_entrance: mrtEntrance,
  bus_stop: busStop,
  playground,
  cat,
  bicycle,
  bin,
  hdb_pillar: hdbPillar,
  walkway_post: walkwayPost,
  ...STALL_SIGNS,
  carousel,
  flight_board: flightBoard,
  info_desk: infoDesk,
  hall_seats: hallSeats,
  indoor_garden: indoorGarden,
  fare_gate: fareGate,
  ticket_machine: ticketMachine,
  trolley_row: trolleyRow,
  arrival_posts: arrivalPosts,
  luggage_teal: luggage('t', 'b'),
  luggage_red: luggage('r', 'p'),
  luggage_kaya: luggage('y', 'b'),
  ...Object.fromEntries(Object.entries(TRAVELLERS).map(([k, v]) => [k, traveller(v)])),
  ...Object.fromEntries(HDB_COLOURS.map(([c, seed]) => [`hdb_block_${c}`, hdbBlock(c, seed)])),
  ...Object.fromEntries(STALL_COLOURS.map((c) => [`stall_back_${c}`, stallBack(c)])),
  ...Object.fromEntries(STALL_COLOURS.map((c) => [`stall_counter_${c}`, stallCounter(c)])),
};
