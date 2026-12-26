// Landmarks for the airport and the five other districts. Stylised and inspired by real places;
// no lettering, logos or identifiable branded buildings. Same rules as decor.ts.
import { draw, type PixelGrid } from '../grid';
import type { DecorDef } from './decor';

type Box = readonly [number, number, number, number];

/** A decor entry with its ground line at the bottom and one blocked box (in tiles). */
function piece(
  w: number,
  h: number,
  footprint: readonly Box[],
  paint: (g: PixelGrid) => void,
  lights?: (g: PixelGrid) => void,
  baseY = h - 1,
): DecorDef {
  return {
    w,
    h,
    baseY,
    footprint,
    paint: () => draw(w, h, paint),
    ...(lights ? { lights: () => draw(w, h, lights) } : {}),
  };
}

// ---------------------------------------------------------------- airport

const airportWindow = piece(
  64,
  48,
  [[0, 0, 4, 3]],
  (g) => {
    g.rect(0, 0, 64, 48, 'b');
    g.rect(2, 3, 60, 40, 's');
    g.rect(2, 32, 60, 11, 'n').hline(2, 61, 36, 'b').hline(2, 61, 40, 'y');
    // a plane on the apron
    g.ellipse(14, 20, 34, 8, 'b').rect(44, 14, 5, 8, 't').line(28, 26, 38, 32, 'b');
    g.line(29, 26, 39, 32, 'b');
    for (let x = 18; x < 40; x += 4) g.set(x, 23, 'n');
    for (const x of [2, 22, 42, 62]) g.vline(x, 3, 42, 'n');
    g.rect(0, 0, 64, 3, 't').rect(0, 44, 64, 4, 'f');
    g.frame(0, 0, 64, 48, 'k');
  },
  (g) => {
    g.hline(3, 60, 40, 'y');
  },
);

const infoCounter = piece(48, 32, [[0, 0, 3, 2]], (g) => {
  g.rect(2, 12, 44, 18, 't').rect(2, 12, 44, 4, 'b').hline(2, 45, 28, 'n');
  g.rect(18, 18, 12, 9, 'b').rect(23, 19, 2, 2, 't').rect(23, 22, 2, 4, 't');
  g.rect(6, 4, 9, 8, 'n').rect(33, 4, 9, 8, 'n');
  g.rect(7, 5, 7, 5, 'c').rect(34, 5, 7, 5, 'c');
  g.outline('k');
});

const luggageBelt = piece(64, 32, [[0, 0, 4, 2]], (g) => {
  g.ellipse(0, 4, 64, 26, 'n').ellipse(12, 11, 40, 12, 'b');
  g.rect(6, 8, 11, 8, 'r').rect(9, 6, 5, 2, 'k');
  g.rect(40, 7, 9, 9, 'l').rect(42, 5, 5, 2, 'k');
  g.rect(24, 21, 12, 7, 'o').rect(27, 19, 5, 2, 'k');
  g.outline('k');
});

const seatRow = piece(
  48,
  16,
  [[0, 0, 3, 1]],
  (g) => {
    for (let x = 1; x < 48; x += 16) {
      g.rect(x + 1, 2, 12, 6, 't').rect(x + 1, 8, 12, 4, 'n');
    }
    g.rect(2, 12, 44, 1, 'b').vline(6, 13, 14, 'b').vline(41, 13, 14, 'b');
    g.outline('k');
  },
  undefined,
  9,
);

const indoorGarden = piece(48, 48, [[0, 1, 3, 2]], (g) => {
  g.rect(2, 34, 44, 12, 'b').rect(2, 34, 44, 3, 'f');
  g.ellipse(3, 16, 22, 20, 'l').ellipse(22, 20, 22, 17, 'm').ellipse(13, 4, 22, 24, 'l');
  for (const [x, y] of [
    [10, 24],
    [20, 12],
    [27, 18],
    [34, 28],
    [16, 30],
  ] as const)
    g.set(x, y, 'p')
      .set(x + 1, y, 'y')
      .set(x, y + 1, 'y');
  g.outline('k');
});

// ---------------------------------------------------------------- Marina Bay

const merlionStatue = piece(
  48,
  64,
  [[0, 2, 3, 2]],
  (g) => {
    g.rect(4, 54, 40, 9, 's').hline(4, 43, 54, 'b'); // pool
    g.rect(12, 46, 22, 9, 'b'); // plinth and wave
    for (let x = 12; x < 34; x += 6) g.ellipse(x, 44, 7, 5, 'b');
    g.ellipse(14, 22, 17, 28, 'b'); // fish body
    for (let y = 30; y < 45; y += 4)
      for (let x = 17 + ((y / 4) % 2) * 2; x < 28; x += 4) g.set(x, y, 's').set(x + 1, y + 1, 's');
    g.line(30, 40, 38, 32, 'b').line(30, 41, 39, 33, 'b').ellipse(34, 26, 9, 9, 'b'); // tail
    g.ellipse(8, 4, 24, 24, 'b'); // mane
    for (let a = 0; a < 6; a++) g.circle(11 + a * 4, 5 + Math.abs(a - 2.5), 2, 'b');
    g.ellipse(12, 8, 15, 16, 'f'); // face
    g.set(16, 13, 'k').set(22, 13, 'k').rect(18, 16, 3, 2, '3').hline(16, 22, 20, 'k');
    g.outline('k');
    g.line(12, 20, 4, 30, 'c').line(4, 30, 2, 52, 'c').line(11, 21, 5, 30, 's'); // water spout
    g.set(3, 53, 'b').set(1, 50, 'b').set(5, 55, 'b');
  },
  (g) => {
    g.dither(12, 52, 22, 3, 'f', '.'); // floodlit from below, leaving the face clear
    g.line(4, 30, 2, 52, 'c');
  },
);

const skyline = piece(
  96,
  64,
  [],
  (g) => {
    const towers: readonly [number, number, number, string][] = [
      [2, 28, 14, 'n'],
      [18, 12, 12, 't'],
      [32, 22, 16, 'n'],
      [50, 6, 11, 'o'],
      [63, 18, 14, 'n'],
      [79, 30, 15, 't'],
    ];
    for (const [x, y, w, c] of towers) {
      g.rect(x, y, w, 64 - y, c);
      for (let j = y + 3; j < 60; j += 5)
        for (let i = x + 2; i < x + w - 2; i += 4) g.rect(i, j, 2, 2, 's');
    }
    g.vline(55, 0, 6, 'n');
    g.outline('k');
  },
  (g) => {
    const towers: readonly [number, number, number][] = [
      [2, 28, 14],
      [18, 12, 12],
      [32, 22, 16],
      [50, 6, 11],
      [63, 18, 14],
      [79, 30, 15],
    ];
    for (const [x, y, w] of towers)
      for (let j = y + 3; j < 60; j += 5)
        for (let i = x + 2; i < x + w - 2; i += 4) if ((i + j) % 3 !== 0) g.rect(i, j, 2, 2, 'f');
  },
);

const supertree = piece(
  48,
  80,
  [[1, 4, 1, 1]],
  (g) => {
    g.rect(21, 24, 6, 55, 'o');
    for (let y = 30; y < 78; y += 6) g.line(21, y, 26, y + 4, 'p');
    for (const dx of [-20, -12, 0, 12, 20]) g.line(24, 34, 24 + dx, 10, 'o');
    g.ellipse(2, 4, 44, 12, 'p');
    for (let x = 4; x < 45; x += 4)
      g.set(x, 9, 'l')
        .set(x + 1, 8, 'm')
        .set(x + 2, 11, 'l');
    g.outline('k');
  },
  (g) => {
    for (let x = 4; x < 45; x += 4) g.set(x, 9, 'c').set(x + 2, 11, 'f');
    g.vline(23, 26, 70, 'c');
  },
);

const railing = piece(16, 16, [[0, 0, 1, 1]], (g) => {
  g.hline(0, 15, 6, 'b').hline(0, 15, 7, 'n');
  g.vline(3, 8, 14, 'b').vline(11, 8, 14, 'b');
});

const bumboat = piece(48, 32, [], (g) => {
  g.ellipse(2, 14, 44, 14, 'r').erase(2, 14, 44, 5);
  g.rect(4, 17, 40, 2, 'y').rect(12, 7, 24, 10, '3').rect(10, 5, 28, 3, 't');
  for (let x = 15; x < 34; x += 6) g.rect(x, 9, 4, 5, 's');
  g.ellipse(38, 18, 5, 5, 'b').set(40, 20, 'k');
  g.outline('k');
});

// ---------------------------------------------------------------- shophouses and temples

/** Two storeys over a five-foot way: the bottom tile row is walkable and sheltered. */
function shophouse(wall: string, shutter: string, trim: string): DecorDef {
  return piece(
    64,
    64,
    [[0, 0, 4, 3]],
    (g) => {
      for (let y = 0; y < 10; y += 3) g.rect(0, y, 64, 2, 'r').rect(0, y + 2, 64, 1, '3');
      g.rect(0, 10, 64, 34, wall).rect(0, 10, 64, 3, trim).rect(0, 42, 64, 3, trim);
      for (const x of [6, 26, 46]) {
        g.rect(x, 18, 12, 18, 'n')
          .rect(x, 18, 5, 18, shutter)
          .rect(x + 7, 18, 5, 18, shutter);
        for (let y = 21; y < 34; y += 3) g.hline(x, x + 4, y, 'b').hline(x + 7, x + 11, y, 'b');
        g.rect(x - 1, 15, 14, 3, trim);
      }
      g.rect(0, 45, 64, 3, shutter);
      // ground floor, set back behind the pillars
      g.rect(3, 48, 58, 15, 'n').rect(10, 51, 18, 12, '3').rect(36, 51, 18, 12, '3');
      for (let x = 12; x < 28; x += 4) g.rect(x, 53, 2, 3, 'y');
      for (let x = 38; x < 54; x += 4) g.rect(x, 53, 2, 3, 'm');
      for (const x of [0, 30, 60]) g.rect(x, 48, 4, 16, trim);
      g.hline(0, 63, 0, 'k').vline(0, 0, 63, 'k').vline(63, 0, 63, 'k');
    },
    (g) => {
      for (const x of [6, 46]) g.dither(x + 5, 19, 2, 16, 'f', '.').rect(x + 5, 19, 2, 16, 'f');
      g.dither(10, 51, 18, 12, 'f', '.').dither(36, 51, 18, 12, 'f', '.');
    },
    47,
  );
}

const chineseTemple = piece(
  96,
  80,
  [[0, 1, 6, 4]],
  (g) => {
    g.rect(8, 34, 80, 45, 'r').rect(8, 34, 80, 4, 'y');
    for (const x of [14, 30, 60, 76]) g.rect(x, 38, 6, 41, 'r').vline(x + 1, 38, 78, 'y');
    g.rect(40, 50, 16, 29, 'n').vline(48, 50, 78, 'y').set(45, 66, 'y').set(51, 66, 'y');
    g.rect(22, 52, 10, 14, '3').frame(22, 52, 10, 14, 'y');
    g.rect(64, 52, 10, 14, '3').frame(64, 52, 10, 14, 'y');
    // two roofs with upturned eaves
    for (const [y, inset] of [
      [6, 18],
      [20, 4],
    ] as const) {
      g.rect(inset + 4, y, 88 - inset * 2, 10, 'l');
      for (let x = inset + 6; x < 92 - inset; x += 5) g.vline(x, y + 1, y + 9, 't');
      g.rect(inset, y + 10, 96 - inset * 2, 4, 'y');
      g.line(inset, y + 10, inset - 3, y + 6, 'y').line(95 - inset, y + 10, 98 - inset, y + 6, 'y');
    }
    g.rect(44, 2, 8, 4, 'y');
    g.outline('k');
  },
  (g) => {
    g.rect(40, 50, 16, 27, 'f').erase(47, 50, 2, 27);
    g.dither(23, 53, 8, 12, 'y', '.').dither(65, 53, 8, 12, 'y', '.');
  },
);

const lanternPost = piece(
  16,
  48,
  [[0, 2, 1, 1]],
  (g) => {
    g.vline(7, 4, 46, 'n').vline(8, 4, 46, 'n').hline(3, 12, 4, 'n');
    g.ellipse(2, 8, 12, 11, 'r').hline(4, 11, 8, 'y').hline(4, 11, 18, 'y');
    g.vline(8, 19, 23, 'y').vline(5, 10, 16, 'y').vline(10, 10, 16, 'y');
    g.outline('k');
  },
  (g) => {
    g.ellipse(2, 8, 12, 11, 'r').vline(8, 10, 16, 'f').vline(5, 11, 15, 'y').vline(10, 11, 15, 'y');
  },
);

function marketStall(a: string, b: string): DecorDef {
  return piece(
    48,
    32,
    [[0, 1, 3, 1]],
    (g) => {
      g.vline(3, 8, 30, '3').vline(44, 8, 30, '3');
      for (let x = 0; x < 48; x += 8) g.rect(x, 2, 4, 9, a).rect(x + 4, 2, 4, 9, b);
      g.rect(2, 20, 44, 10, '2').rect(2, 20, 44, 2, '3');
      const goods = ['r', 'y', 'm', 'p', 't', 'o'];
      for (let x = 5; x < 42; x += 6) g.circle(x + 2, 17, 2, goods[((x / 6) % 6) | 0]!);
      g.outline('k');
    },
    (g) => {
      g.hline(4, 43, 12, 'f');
    },
  );
}

const hinduTemple = piece(
  80,
  96,
  [[0, 2, 5, 4]],
  (g) => {
    // a stepped, painted tower over a doorway; no figures
    const tiers = ['t', 'p', 'y', 'm', 'o', 'r'] as const;
    tiers.forEach((c, i) => {
      const w = 30 + i * 8;
      const x = 40 - w / 2;
      const y = 8 + i * 9;
      g.rect(x, y, w, 9, c)
        .hline(x, x + w - 1, y, 'b')
        .hline(x - 2, x + w + 1, y + 8, 'y');
      for (let k = x + 4; k < x + w - 4; k += 8) g.rect(k, y + 3, 3, 4, 'b').set(k + 1, y + 4, 'n');
    });
    g.ellipse(32, 0, 16, 10, 'y').vline(39, 0, 2, 'y');
    g.rect(4, 62, 72, 33, 'f').rect(4, 62, 72, 3, 'r');
    for (let x = 8; x < 74; x += 10) g.vline(x, 65, 94, 'r').vline(x + 1, 65, 94, 'r');
    g.rect(30, 68, 20, 27, 'n').hline(30, 49, 68, 'y').vline(40, 70, 94, 'y');
    g.outline('k');
  },
  (g) => {
    g.rect(30, 70, 20, 23, 'f').erase(39, 70, 3, 23);
    for (let i = 0; i < 6; i++)
      for (let x = 25 - i * 4; x < 56 + i * 4; x += 5) g.set(x, 16 + i * 9, 'f');
  },
);

const garlandStall = piece(
  48,
  40,
  [[0, 1, 3, 1]],
  (g) => {
    g.rect(0, 0, 48, 8, 'o').hline(0, 47, 7, 'y');
    g.vline(2, 8, 38, '3').vline(45, 8, 38, '3');
    const petals = ['y', 'p', 'b', 'y', 'r', 'b'];
    for (let i = 0; i < 6; i++) {
      const x = 6 + i * 7;
      for (let y = 9; y < 24 + (i % 2) * 4; y += 3) g.circle(x, y, 1, petals[(i + y) % 6]!);
      g.set(x, 24 + (i % 2) * 4 + 1, 'l');
    }
    g.rect(2, 30, 44, 9, '2').rect(2, 30, 44, 2, '3');
    for (let x = 6; x < 44; x += 5) g.circle(x, 29, 2, petals[x % 6]!);
    g.outline('k');
  },
  (g) => {
    g.hline(3, 44, 9, 'f');
  },
);

/** A festive arch to walk under. Only the two posts block. */
function lightArch(a: string, b: string): DecorDef {
  const bulbs = (g: PixelGrid, c1: string, c2: string) => {
    for (let t = 0; t <= 20; t++) {
      const x = 3 + t * 3.7;
      const y = 18 - Math.sin((t / 20) * Math.PI) * 15;
      g.circle(x, y, 1, t % 2 ? c1 : c2);
      g.set(x, y + 4, t % 2 ? c2 : c1);
    }
  };
  return piece(
    80,
    64,
    [
      [0, 3, 1, 1],
      [4, 3, 1, 1],
    ],
    (g) => {
      g.rect(2, 14, 3, 49, 'n').rect(75, 14, 3, 49, 'n');
      bulbs(g, a, b);
      for (let y = 24; y < 58; y += 6) g.set(3, y, a).set(76, y, b);
    },
    (g) => {
      bulbs(g, 'f', a);
      for (let y = 24; y < 58; y += 6) g.set(3, y, 'f').set(76, y, 'f');
    },
  );
}

// ---------------------------------------------------------------- Kampong Glam

const mosque = piece(
  128,
  96,
  [[0, 1, 8, 5]],
  (g) => {
    g.ellipse(44, 6, 40, 44, 'y').erase(44, 34, 40, 20);
    g.vline(64, 0, 7, 'y').ellipse(60, 0, 8, 6, 'y').erase(63, 0, 6, 4);
    for (const x of [10, 102]) {
      g.rect(x + 2, 24, 12, 71, 'b')
        .ellipse(x, 14, 16, 16, 'y')
        .erase(x, 26, 16, 4);
      g.vline(x + 8, 8, 15, 'y');
      for (let y = 34; y < 88; y += 14) g.rect(x + 6, y, 4, 7, 'n');
    }
    g.rect(24, 34, 80, 61, 'b').rect(24, 34, 80, 4, 'y').rect(24, 44, 80, 2, 't');
    for (let x = 30; x < 96; x += 14) {
      const tall = x === 58 ? 36 : 26;
      g.ellipse(x, 90 - tall, 11, 12, 'n').rect(x, 96 - tall, 11, tall - 1, 'n');
    }
    g.ellipse(36, 30, 14, 12, 'y').ellipse(78, 30, 14, 12, 'y');
    g.outline('k');
  },
  (g) => {
    for (let x = 30; x < 96; x += 14) {
      const tall = x === 58 ? 36 : 26;
      g.dither(x + 1, 96 - tall, 9, tall - 2, 'f', '.');
    }
    g.ellipse(48, 14, 8, 6, 'f').hline(26, 101, 35, 'f');
  },
);

const muralWall = piece(64, 32, [[0, 0, 4, 2]], (g) => {
  g.rect(0, 2, 64, 29, 't');
  g.circle(14, 14, 8, 'y').circle(14, 14, 4, 'r');
  g.line(22, 30, 36, 6, 'p').line(23, 30, 37, 6, 'p').line(24, 30, 38, 6, 'p');
  g.ellipse(34, 12, 16, 12, 'o').ellipse(46, 4, 12, 16, 'l').rect(52, 20, 9, 9, 'c');
  for (let x = 2; x < 62; x += 6) g.set(x, 27, 'b').set(x + 2, 5, 'f');
  g.rect(0, 0, 64, 3, 'b');
  g.outline('k');
});

const textileShop = piece(
  64,
  48,
  [[0, 0, 4, 3]],
  (g) => {
    g.rect(0, 0, 64, 48, 'b').rect(0, 0, 64, 10, 'o').hline(0, 63, 10, 'y');
    for (let x = 4; x < 60; x += 8) g.circle(x + 2, 5, 2, 'y').set(x + 2, 5, 'r');
    g.rect(4, 14, 56, 32, 'n');
    const cloth = ['r', 't', 'y', 'p', 'm', 'o', 'c'];
    for (let i = 0; i < 9; i++) {
      const c = cloth[i % 7]!;
      g.rect(6 + i * 6, 18, 4, 16 + (i % 3) * 3, c).vline(8 + i * 6, 20, 30, 'b');
    }
    g.rect(8, 40, 48, 6, '3');
    g.frame(0, 0, 64, 48, 'k');
  },
  (g) => {
    g.hline(5, 58, 15, 'f').dither(5, 16, 54, 6, 'f', '.');
  },
);

const cafeTable = piece(
  32,
  40,
  [[0, 1, 2, 1]],
  (g) => {
    g.ellipse(1, 2, 30, 16, 'r').erase(1, 12, 30, 8);
    for (let x = 4; x < 28; x += 8) g.rect(x, 4, 4, 8, 'b');
    g.vline(15, 3, 34, '3').vline(16, 3, 34, '3');
    g.ellipse(5, 24, 22, 8, 'b').rect(14, 30, 4, 8, 'n');
    g.rect(9, 23, 3, 4, 't').rect(21, 24, 3, 3, 'y');
    g.outline('k');
  },
  undefined,
  36,
);

// ---------------------------------------------------------------- Orchard

function mall(glass: string, awning: string): DecorDef {
  return piece(
    96,
    80,
    [[0, 0, 6, 5]],
    (g) => {
      g.rect(0, 0, 96, 80, 'b').rect(0, 0, 96, 6, 'n');
      for (let y = 10; y < 52; y += 14) {
        g.rect(4, y, 88, 11, glass);
        for (let x = 4; x < 92; x += 11) g.vline(x, y, y + 10, 'b');
        g.line(8, y + 8, 14, y + 2, 'b').line(52, y + 8, 58, y + 2, 'b');
      }
      for (let x = 0; x < 96; x += 8) g.rect(x, 54, 4, 7, awning).rect(x + 4, 54, 4, 7, 'f');
      g.rect(6, 63, 24, 16, 'n').rect(36, 63, 24, 16, 'n').rect(66, 63, 24, 16, 'n');
      g.rect(9, 66, 6, 10, 'p').rect(19, 68, 6, 8, 'y').rect(70, 66, 8, 10, 't');
      g.vline(48, 63, 79, 'b').circle(48, 3, 2, awning);
      g.frame(0, 0, 96, 80, 'k');
    },
    (g) => {
      for (let y = 10; y < 52; y += 14)
        for (let x = 5; x < 92; x += 11) if ((x + y) % 3) g.rect(x + 1, y + 1, 8, 9, 'f');
      g.dither(7, 64, 22, 14, 'f', '.')
        .dither(37, 64, 22, 14, 'f', '.')
        .dither(67, 64, 22, 14, 'f', '.');
    },
  );
}

const festiveTree = piece(
  48,
  64,
  [[1, 3, 1, 1]],
  (g) => {
    g.rect(21, 52, 6, 11, '3');
    for (const [y, w] of [
      [8, 20],
      [20, 30],
      [32, 40],
    ] as const)
      for (let j = 0; j < 20; j++) g.hline(24 - (w * j) / 40, 24 + (w * j) / 40, y + j, 'l');
    for (let i = 0; i < 22; i++)
      g.circle(12 + ((i * 11) % 25), 20 + ((i * 7) % 30), 1, i % 2 ? 'r' : 'y');
    g.circle(24, 6, 3, 'y');
    g.outline('k');
  },
  (g) => {
    for (let i = 0; i < 22; i++)
      g.circle(12 + ((i * 11) % 25), 20 + ((i * 7) % 30), 1, i % 2 ? 'f' : 'c');
    g.circle(24, 6, 3, 'f');
  },
);

const underpass = piece(48, 32, [[0, 0, 3, 2]], (g) => {
  g.rect(2, 8, 44, 22, 'n');
  for (let y = 12; y < 30; y += 4) g.hline(6, 41, y, 'b');
  g.rect(0, 4, 48, 5, 't').vline(2, 9, 30, 'b').vline(45, 9, 30, 'b').vline(24, 9, 30, 'f');
  g.outline('k');
});

export const LANDMARKS: Record<string, DecorDef> = {
  airport_window: airportWindow,
  info_counter: infoCounter,
  luggage_belt: luggageBelt,
  seat_row: seatRow,
  indoor_garden: indoorGarden,
  merlion_statue: merlionStatue,
  skyline,
  supertree,
  railing,
  bumboat,
  shophouse_red: shophouse('r', 'l', 'b'),
  shophouse_teal: shophouse('t', 'o', 'b'),
  shophouse_kaya: shophouse('y', 't', 'b'),
  shophouse_pink: shophouse('p', 't', 'b'),
  shophouse_mint: shophouse('m', 'r', 'b'),
  shophouse_orchid: shophouse('o', 'y', 'b'),
  chinese_temple: chineseTemple,
  lantern_post: lanternPost,
  market_stall_red: marketStall('r', 'b'),
  market_stall_teal: marketStall('t', 'y'),
  hindu_temple: hinduTemple,
  garland_stall: garlandStall,
  arch_deepavali: lightArch('y', 'p'),
  arch_yearend: lightArch('r', 'l'),
  mosque,
  mural_wall: muralWall,
  textile_shop: textileShop,
  cafe_table: cafeTable,
  mall_teal: mall('s', 't'),
  mall_orchid: mall('c', 'o'),
  mall_red: mall('s', 'r'),
  festive_tree: festiveTree,
  underpass,
};
