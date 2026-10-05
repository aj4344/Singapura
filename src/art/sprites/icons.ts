// 16×16 icons: one per Culture Book card, plus UI icons. All code-generated from palette keys.
// Note: the Merlion card uses a water-spout motif, never the Merlion figure (PRD §3.2).
import type { PixelGrid } from '../grid';
import { draw } from '../grid';

const icon = (fn: (g: PixelGrid) => void, outline = true): PixelGrid => {
  const g = draw(16, 16, fn);
  return outline ? g.outline('k') : g;
};

/** Tiny 3×5 lowercase stamps used inside icons. */
const MINI: Record<string, string[]> = {
  l: ['#..', '#..', '#..', '#..', '##.'],
  a: ['...', '##.', '.##', '#.#', '###'],
  h: ['#..', '#..', '##.', '#.#', '#.#'],
};
function mini(g: PixelGrid, text: string, x: number, y: number, c: string): void {
  for (const ch of text) {
    const rows = MINI[ch] ?? [];
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (row[i] === '#') g.set(x + i, y + j, c);
    });
    x += 4;
  }
}

export const CARD_ICONS: Record<string, PixelGrid> = {
  icon_tissue: icon((g) => {
    g.rect(2, 6, 12, 8, 'b');
    g.rect(2, 10, 12, 2, 'p');
    g.hline(3, 12, 13, 'f');
    g.hline(5, 10, 7, 's');
    g.rect(6, 3, 4, 4, 'b');
    g.set(7, 2, 'b').set(8, 2, 'b');
    g.set(9, 4, 'f').set(6, 5, 'f');
  }),
  icon_kopi: icon((g) => {
    g.rect(4, 7, 7, 6, 'b');
    g.hline(5, 9, 7, '3');
    g.hline(4, 10, 10, 'l');
    g.frame(11, 8, 3, 3, 'b');
    g.hline(2, 13, 13, 'b');
    g.hline(3, 12, 14, 'f');
    g.set(6, 4, 's').set(7, 3, 's').set(7, 5, 's').set(9, 4, 's').set(9, 2, 's');
  }),
  icon_tray: icon((g) => {
    g.rect(1, 10, 14, 3, 'y');
    g.hline(1, 14, 9, 'f');
    g.ellipse(4, 5, 8, 6, 'b');
    g.hline(5, 10, 6, 'y');
    g.hline(5, 10, 7, 'f');
    g.line(10, 2, 13, 6, '3');
    g.line(11, 2, 14, 6, '3');
  }),
  icon_hawker: icon((g) => {
    for (let x = 2; x <= 13; x++) g.rect(x, 2, 1, 4, x % 2 === 0 ? 'r' : 'b');
    g.hline(1, 14, 6, 'r');
    g.vline(2, 7, 13, 'b').vline(13, 7, 13, 'b');
    g.rect(5, 7, 6, 2, 'y');
    g.rect(2, 10, 12, 4, 'b');
    g.hline(2, 13, 10, 'y');
    g.rect(4, 8, 2, 2, 'n');
    g.set(4, 7, 's').set(5, 6, 's');
  }),
  icon_hdb: icon((g) => {
    g.rect(3, 2, 10, 12, 'm');
    g.hline(3, 12, 2, 'b');
    for (const y of [4, 7, 10]) for (const x of [5, 8, 11]) g.rect(x - 1, y, 2, 2, 's');
    g.rect(3, 13, 10, 2, 'n');
    g.vline(4, 13, 14, 'b').vline(8, 13, 14, 'b').vline(11, 13, 14, 'b');
    g.hline(12, 14, 8, 'y').hline(12, 14, 5, 'p');
  }),
  icon_chess: icon((g) => {
    g.ellipse(1, 5, 14, 7, 'b');
    g.hline(3, 12, 10, 'f');
    g.circle(5, 7, 1, 'r');
    g.circle(10, 8, 1, 'n');
    g.circle(8, 6, 1, 'r');
    g.rect(7, 11, 2, 3, 'b');
    g.hline(5, 10, 14, 'b');
  }),
  icon_family: icon((g) => {
    g.circle(5, 6, 3, '2');
    g.rect(2, 2, 7, 2, 'b');
    g.set(4, 6, 'k').set(7, 6, 'k');
    g.rect(1, 10, 8, 5, 't');
    g.circle(11, 7, 3, '1');
    g.circle(11, 3, 1, 'n');
    g.rect(8, 4, 7, 2, 'n');
    g.set(10, 7, 'k').set(12, 7, 'k');
    g.rect(8, 11, 7, 4, 'p');
  }),
  icon_queue: icon((g) => {
    const people: [number, string, string][] = [
      [3, '1', 't'],
      [8, '2', 'p'],
      [13, '3', 'y'],
    ];
    for (const [x, skin, shirt] of people) {
      g.circle(x, 5, 2, skin);
      g.hline(x - 2, x + 2, 3, 'n');
      g.rect(x - 2, 8, 5, 5, shirt);
      g.vline(x - 1, 13, 14, 'n').vline(x + 1, 13, 14, 'n');
    }
  }),
  icon_fountain: icon((g) => {
    g.line(3, 11, 6, 4, 's');
    g.line(6, 4, 9, 3, 's');
    g.line(9, 3, 12, 6, 's');
    g.line(12, 6, 13, 11, 's');
    g.set(7, 3, 'b').set(10, 4, 'b').set(13, 9, 'b');
    g.rect(1, 12, 14, 3, 's');
    g.set(2, 12, 'b').set(6, 13, 'b').set(10, 12, 'b').set(13, 13, 'b');
    g.rect(1, 9, 4, 3, 'b');
  }),
  icon_reclaim: icon((g) => {
    g.rect(1, 10, 7, 5, 's');
    g.set(2, 10, 'b').set(5, 11, 'b').set(3, 13, 'b');
    g.rect(7, 8, 8, 7, 'y');
    g.hline(7, 14, 8, 'l');
    g.rect(10, 3, 3, 5, 'b');
    g.set(11, 4, 's').set(11, 6, 's');
    g.line(3, 2, 7, 6, 'b');
    g.rect(2, 1, 2, 2, 'n');
  }),
  icon_leaf: icon((g) => {
    g.circle(8, 6, 5, 'l');
    g.set(6, 3, 'm').set(9, 4, 'm').set(5, 7, 'm').set(11, 7, 'm').set(8, 8, 'm');
    g.rect(7, 11, 2, 4, '3');
    g.hline(3, 12, 14, 'l');
  }),
  icon_lightshow: icon((g) => {
    g.rect(1, 12, 14, 3, 'n');
    g.line(8, 12, 2, 1, 'c');
    g.line(8, 12, 14, 1, 'p');
    g.line(8, 12, 8, 1, 'b');
    g.line(8, 12, 5, 1, 'o');
    g.line(8, 12, 11, 1, 'y');
    g.hline(2, 13, 13, 's');
  }),
  icon_shophouse: icon((g) => {
    g.rect(2, 4, 12, 11, 't');
    g.hline(1, 14, 3, 'r');
    g.hline(2, 13, 2, 'r');
    g.rect(4, 6, 3, 3, 'b');
    g.rect(9, 6, 3, 3, 'b');
    g.vline(5, 6, 8, 't').vline(10, 6, 8, 't');
    g.rect(3, 11, 3, 4, 'n');
    g.rect(10, 11, 3, 4, 'n');
    g.rect(7, 11, 2, 4, 'y');
    g.hline(2, 13, 10, 'b');
  }),
  icon_lantern: icon((g) => {
    g.vline(8, 0, 2, 'y');
    g.rect(6, 2, 4, 1, 'y');
    g.ellipse(3, 3, 10, 9, 'r');
    g.vline(5, 5, 9, 'p').vline(10, 5, 9, 'p').vline(8, 4, 10, 'p');
    g.rect(6, 12, 4, 1, 'y');
    g.vline(7, 13, 15, 'y').vline(9, 13, 15, 'y');
  }),
  icon_shoes: icon((g) => {
    g.rect(1, 12, 14, 2, 'p');
    g.rect(2, 8, 5, 3, 'n');
    g.rect(1, 9, 2, 2, 'n');
    g.hline(1, 6, 11, 'b');
    g.rect(9, 8, 5, 3, 'n');
    g.rect(13, 9, 2, 2, 'n');
    g.hline(9, 14, 11, 'b');
    g.set(4, 8, 's').set(11, 8, 's');
  }),
  icon_lah: icon((g) => {
    g.ellipse(0, 1, 16, 11, 'b');
    g.set(3, 11, 'b').set(3, 12, 'b').set(2, 13, 'b');
    mini(g, 'lah', 3, 4, 'n');
  }),
  icon_diya: icon((g) => {
    g.ellipse(6, 1, 4, 7, 'y');
    g.set(8, 1, 'r').set(7, 2, 'r');
    g.rect(7, 4, 2, 3, 'b');
    g.rect(2, 9, 12, 3, '3');
    g.rect(4, 12, 8, 2, '3');
    g.set(13, 8, '3').set(14, 8, '3');
    g.set(4, 10, 'y').set(7, 10, 'r').set(10, 10, 'y');
  }),
  icon_garland: icon((g) => {
    const pts: [number, number][] = [
      [1, 2],
      [2, 5],
      [3, 8],
      [5, 10],
      [7, 11],
      [9, 11],
      [11, 10],
      [12, 8],
      [13, 5],
      [14, 2],
    ];
    pts.forEach(([x, y], i) => g.rect(x, y, 2, 2, ['y', 'r', 'b'][i % 3]!));
    g.vline(8, 13, 15, 'y');
    g.vline(7, 13, 14, 'r');
  }),
  icon_friends: icon((g) => {
    g.rect(1, 11, 14, 3, 'p');
    g.dither(1, 11, 14, 3, 'p', 'b');
    const ppl: [number, string, string][] = [
      [4, '3', 't'],
      [8, '1', 'y'],
      [12, '2', 'o'],
    ];
    for (const [x, skin, shirt] of ppl) {
      g.circle(x, 5, 2, skin);
      g.hline(x - 2, x + 2, 3, 'n');
      g.rect(x - 2, 8, 5, 3, shirt);
    }
  }),
  icon_ketupat: icon((g) => {
    for (let y = 2; y <= 14; y++) {
      for (let x = 2; x <= 14; x++) {
        if (Math.abs(x - 8) + Math.abs(y - 8) <= 6) g.set(x, y, (x + y) % 4 < 2 ? 'l' : 'm');
      }
    }
    g.set(8, 1, 'l').set(9, 0, 'l').set(7, 0, 'm');
  }),
  icon_kampong: icon((g) => {
    for (let r = 0; r < 5; r++) g.hline(8 - r * 1.5, 8 + r * 1.5, 2 + r, 'r');
    g.rect(3, 7, 10, 4, '3');
    g.rect(5, 8, 2, 2, 'y');
    g.rect(9, 8, 3, 3, 'n');
    g.vline(4, 11, 14, 'n').vline(11, 11, 14, 'n');
    g.line(12, 11, 14, 14, '3');
    g.hline(1, 14, 15, 'l');
  }),
  icon_languages: icon((g) => {
    const bubbles: [number, number, string][] = [
      [1, 1, 't'],
      [9, 1, 'p'],
      [1, 9, 'y'],
      [9, 9, 'm'],
    ];
    for (const [x, y, c] of bubbles) {
      g.rect(x, y, 6, 4, c);
      g.set(x + 1, y + 4, c);
      g.hline(x + 1, x + 4, y + 2, 'b');
    }
  }),
  icon_storm: icon((g) => {
    g.ellipse(1, 3, 14, 7, 'b');
    g.ellipse(4, 1, 7, 5, 'b');
    g.hline(3, 12, 9, 'f');
    g.line(9, 9, 6, 12, 'y');
    g.hline(6, 9, 12, 'y');
    g.line(9, 12, 7, 15, 'y');
    g.set(3, 12, 's').set(12, 12, 's').set(4, 14, 's').set(12, 15, 's');
  }),
  icon_train: icon((g) => {
    g.rect(3, 1, 10, 12, 'b');
    g.rect(4, 3, 8, 4, 's');
    g.hline(3, 12, 8, 'r');
    g.set(4, 10, 'y').set(11, 10, 'y');
    g.rect(4, 13, 8, 1, 'n');
    g.line(4, 14, 2, 15, 'n');
    g.line(11, 14, 13, 15, 'n');
  }),
  icon_star: icon((g) => {
    g.vline(8, 1, 14, 'y');
    g.hline(1, 14, 8, 'y');
    g.line(4, 4, 12, 12, 'f');
    g.line(12, 4, 4, 12, 'f');
    g.rect(7, 7, 3, 3, 'b');
    g.set(2, 2, 'p').set(14, 3, 'c').set(2, 13, 'c').set(13, 14, 'p');
  }),
};

export const UI_ICONS: Record<string, PixelGrid> = {
  ui_book: icon((g) => {
    g.rect(2, 2, 12, 11, 'r');
    g.vline(3, 2, 12, 'p');
    g.rect(3, 12, 11, 2, 'b');
    g.rect(7, 5, 4, 5, 'y');
    g.set(8, 6, 'b');
  }),
  ui_map: icon((g) => {
    g.rect(2, 3, 12, 10, 'b');
    g.vline(6, 3, 12, 'f').vline(10, 3, 12, 'f');
    g.line(3, 10, 6, 6, 'l');
    g.line(6, 6, 10, 9, 'r');
    g.line(10, 9, 13, 5, 'o');
    g.rect(12, 4, 2, 2, 'r');
  }),
  ui_pause: icon((g) => {
    g.rect(4, 3, 3, 10, 'b');
    g.rect(9, 3, 3, 10, 'b');
  }),
  ui_sun: icon((g) => {
    g.circle(8, 8, 3, 'y');
    g.set(8, 2, 'y').set(8, 14, 'y').set(2, 8, 'y').set(14, 8, 'y');
    g.set(4, 4, 'y').set(12, 4, 'y').set(4, 12, 'y').set(12, 12, 'y');
  }),
  ui_moon: icon((g) => {
    g.circle(8, 8, 5, 'f');
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const dx = x - 11;
        const dy = y - 5;
        if (dx * dx + dy * dy <= 18) g.put(x, y, '.');
      }
    }
  }),
  ui_cloud: icon((g) => {
    g.ellipse(1, 6, 14, 7, 'b');
    g.ellipse(4, 3, 8, 6, 'b');
    g.hline(3, 12, 12, 'f');
  }),
  ui_rain: icon((g) => {
    g.ellipse(1, 2, 14, 7, 'b');
    g.ellipse(4, 0, 8, 5, 'b');
    g.hline(3, 12, 8, 'f');
    for (const [x, y] of [
      [3, 11],
      [7, 12],
      [11, 11],
      [5, 14],
      [9, 15],
      [13, 14],
    ] as const)
      g.set(x, y, 's');
  }),
  ui_lock: icon((g) => {
    g.frame(5, 2, 6, 7, 'b');
    g.rect(3, 7, 10, 7, 'y');
    g.rect(7, 9, 2, 3, 'n');
  }),
  ui_sound_on: icon((g) => {
    g.rect(2, 6, 3, 4, 'b');
    g.rect(5, 4, 2, 8, 'b');
    g.vline(7, 3, 12, 'b');
    g.vline(10, 5, 10, 'b');
    g.vline(13, 3, 12, 'b');
  }),
  ui_sound_off: icon((g) => {
    g.rect(2, 6, 3, 4, 'b');
    g.rect(5, 4, 2, 8, 'b');
    g.vline(7, 3, 12, 'b');
    g.line(9, 5, 14, 10, 'r');
    g.line(14, 5, 9, 10, 'r');
  }),
  ui_close: icon((g) => {
    g.line(3, 3, 12, 12, 'b');
    g.line(4, 3, 13, 12, 'b');
    g.line(12, 3, 3, 12, 'b');
    g.line(13, 3, 4, 12, 'b');
  }),
  ui_talk: icon((g) => {
    g.ellipse(1, 2, 14, 10, 'b');
    g.set(4, 12, 'b').set(3, 13, 'b');
    g.set(5, 7, 'n').set(8, 7, 'n').set(11, 7, 'n');
  }),
  ui_card: icon((g) => {
    g.rect(3, 1, 10, 14, 'b');
    g.frame(4, 2, 8, 12, 'y');
    g.set(8, 5, 'y').set(7, 7, 'y').set(8, 7, 'y').set(9, 7, 'y').set(8, 9, 'y');
  }),
  ui_station: icon((g) => {
    g.rect(3, 2, 10, 10, 'b');
    g.rect(4, 3, 8, 4, 's');
    g.set(4, 9, 'y').set(11, 9, 'y');
    g.line(4, 12, 2, 14, 'b');
    g.line(11, 12, 13, 14, 'b');
  }),
  ui_check: icon((g) => {
    g.line(2, 8, 6, 12, 'm');
    g.line(3, 8, 7, 12, 'm');
    g.line(6, 12, 13, 3, 'm');
    g.line(7, 12, 14, 3, 'm');
  }),
  ui_arrow_down: icon((g) => {
    for (let r = 0; r < 5; r++) g.hline(4 + r, 11 - r, 5 + r, 'b');
  }),
  ui_sparkle: icon((g) => {
    g.vline(8, 2, 13, 'y');
    g.hline(3, 12, 8, 'y');
    g.rect(7, 7, 3, 3, 'b');
  }, false),
};

/** Every icon key a card may reference (checked by npm run validate). */
export const ICON_KEYS: ReadonlySet<string> = new Set(Object.keys(CARD_ICONS));
