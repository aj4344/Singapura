// Rasterise every character-grid definition into Phaser textures at boot: packed atlas pages
// for sprites, a grid tileset for Tilemaps, and bitmap fonts at 2× and 3×.
import type Phaser from 'phaser';
import type { Facing } from '../shared/ids';
import type { Resident, SpriteVariant } from '../shared/types';
import { FONT_CHARS, GLYPH_ROWS, GLYPHS, LETTER_SPACING, LINE_HEIGHT, SPACE_WIDTH } from './font';
import { draw, PixelGrid } from './grid';
import { KEY_TO_HEX } from './palette';
import {
  COMPANION_PROPS,
  PLAYER_VARIANT,
  POSES,
  SHADOW,
  sitFrame,
  walkFrame,
  poseFrames,
} from './sprites/characters';
import { DECOR, TISSUE, TRAY } from './sprites/decor';
import { CARD_ICONS, UI_ICONS } from './sprites/icons';
import { portrait } from './sprites/portraits';
import { TRAIN } from './sprites/train';
import { UI_PIECES } from './sprites/ui';
import { TILE, TILE_DEFS, TILESET_COLUMNS } from './tiles/tiles';

export const FACING_LIST: readonly Facing[] = ['down', 'up', 'left', 'right'];
export const TILESET_KEY = 'tiles';
export const PLAYER_ID = 'player';
export const FONT_SCALES = [2, 3] as const;
export const fontKey = (scale: number) => `px${scale}`;

/** Where a named frame lives (atlas page texture key + frame name). */
export const FRAMES = new Map<string, { key: string; frame: string }>();

export function frameOf(name: string): { key: string; frame: string } {
  const f = FRAMES.get(name);
  if (!f) throw new Error(`Missing texture frame "${name}"`);
  return f;
}

export function hasFrame(name: string): boolean {
  return FRAMES.has(name);
}

const RGBA = new Map<string, [number, number, number]>(
  Object.entries(KEY_TO_HEX).map(([k, hex]) => [
    k,
    [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)],
  ]),
);

function blit(
  data: Uint8ClampedArray,
  stride: number,
  g: PixelGrid,
  ox: number,
  oy: number,
  scale = 1,
  white = false,
): void {
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      const c = g.get(x, y);
      if (c === '.') continue;
      const rgb = white ? ([255, 255, 255] as const) : RGBA.get(c);
      if (!rgb) continue;
      for (let sy = 0; sy < scale; sy++) {
        for (let sx = 0; sx < scale; sx++) {
          const i = ((oy + y * scale + sy) * stride + (ox + x * scale + sx)) * 4;
          data[i] = rgb[0];
          data[i + 1] = rgb[1];
          data[i + 2] = rgb[2];
          data[i + 3] = 255;
        }
      }
    }
  }
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: false });
  if (!ctx) throw new Error('2D canvas unavailable');
  return [canvas, ctx];
}

interface PackItem {
  name: string;
  grid: PixelGrid;
  x?: number;
  y?: number;
  page?: number;
}

/** Simple shelf packer into pages of PAGE×PAGE. */
function pack(items: PackItem[], PAGE: number): number {
  const sorted = [...items].sort((a, b) => b.grid.h - a.grid.h || b.grid.w - a.grid.w);
  let page = 0;
  let x = 0;
  let y = 0;
  let shelf = 0;
  for (const it of sorted) {
    const w = it.grid.w + 1;
    const h = it.grid.h + 1;
    if (x + w > PAGE) {
      x = 0;
      y += shelf;
      shelf = 0;
    }
    if (y + h > PAGE) {
      page++;
      x = 0;
      y = 0;
      shelf = 0;
    }
    it.x = x;
    it.y = y;
    it.page = page;
    x += w;
    shelf = Math.max(shelf, h);
  }
  return page + 1;
}

export function characterFrames(id: string, v: SpriteVariant): PackItem[] {
  const out: PackItem[] = [];
  for (const f of FACING_LIST) {
    for (let n = 0; n < 3; n++)
      out.push({ name: `char/${id}/walk/${f}/${n}`, grid: walkFrame(v, f, n) });
    out.push({ name: `char/${id}/sit/${f}`, grid: sitFrame(v, f) });
  }
  for (const p of POSES) {
    const [a, b] = poseFrames(v, p);
    out.push(
      { name: `char/${id}/pose/${p}/0`, grid: a },
      { name: `char/${id}/pose/${p}/1`, grid: b },
    );
  }
  return out;
}

/** Particle and effect textures. */
const FX: Record<string, PixelGrid> = {
  rain: draw(2, 7, (g) => g.vline(1, 0, 4, 's').vline(0, 4, 6, 'b')),
  splash: draw(5, 2, (g) => g.set(0, 1, 's').set(2, 0, 'b').set(4, 1, 's')),
  dust: draw(3, 3, (g) => g.rect(0, 1, 3, 1, 'b').rect(1, 0, 1, 3, 'b')),
  steam: draw(3, 3, (g) => g.rect(0, 0, 3, 3, 'b')),
  dot: draw(2, 2, (g) => g.rect(0, 0, 2, 2, 'b')),
  glow: draw(16, 16, (g) => {
    g.ellipse(2, 2, 12, 12, 'f');
    g.ellipse(5, 5, 6, 6, 'b');
  }),
  beam: draw(4, 64, (g) => g.rect(0, 0, 4, 64, 'b')),
};

export interface TextureRequest {
  residents: readonly Resident[];
}

export function buildTextures(scene: Phaser.Scene, req: TextureRequest): void {
  const tm = scene.textures;
  const items: PackItem[] = [];

  // characters + portraits
  items.push(...characterFrames(PLAYER_ID, PLAYER_VARIANT));
  items.push({
    name: `portrait/${PLAYER_ID}`,
    grid: portrait({ variant: PLAYER_VARIANT, background: 'sky', expression: 'smile', age: 19 }),
  });
  for (const r of req.residents) {
    items.push(...characterFrames(r.id, r.spriteVariant));
    items.push({
      name: `portrait/${r.id}`,
      grid: portrait({
        variant: r.spriteVariant,
        background: r.portrait.background,
        expression: r.portrait.expression,
        age: r.age,
      }),
    });
  }
  // icons, decor, props, fx, ui
  for (const [k, g] of Object.entries(CARD_ICONS)) items.push({ name: `icon/${k}`, grid: g });
  for (const [k, g] of Object.entries(UI_ICONS)) items.push({ name: `icon/${k}`, grid: g });
  for (const [k, def] of Object.entries(DECOR)) {
    items.push({ name: `decor/${k}`, grid: def.paint() });
    if (def.lights) items.push({ name: `decor/${k}/lights`, grid: def.lights() });
  }
  for (const [k, g] of Object.entries(COMPANION_PROPS)) items.push({ name: `prop/${k}`, grid: g });
  items.push(
    { name: 'shadow', grid: SHADOW },
    { name: 'tissue', grid: TISSUE },
    { name: 'tray', grid: TRAY },
  );
  for (const [k, g] of Object.entries(TRAIN)) items.push({ name: `train/${k}`, grid: g });
  for (const [k, g] of Object.entries(FX)) items.push({ name: `fx/${k}`, grid: g });
  for (const [k, g] of Object.entries(UI_PIECES)) items.push({ name: `ui/${k}`, grid: g });

  const PAGE = 2048;
  const pages = pack(items, PAGE);
  for (let p = 0; p < pages; p++) {
    const onPage = items.filter((i) => i.page === p);
    const w = PAGE;
    const h = Math.max(...onPage.map((i) => i.y! + i.grid.h + 1));
    const [canvas, ctx] = makeCanvas(w, h);
    const img = ctx.createImageData(w, h);
    for (const it of onPage) blit(img.data, w, it.grid, it.x!, it.y!);
    ctx.putImageData(img, 0, 0);
    const key = `atlas${p}`;
    if (tm.exists(key)) tm.remove(key);
    const tex = tm.addCanvas(key, canvas);
    if (!tex) throw new Error(`Could not create texture ${key}`);
    for (const it of onPage) {
      tex.add(it.name, 0, it.x!, it.y!, it.grid.w, it.grid.h);
      FRAMES.set(it.name, { key, frame: it.name });
    }
  }

  buildTileset(scene);
  for (const s of FONT_SCALES) buildFont(scene, s);
  buildAnimations(scene, [PLAYER_ID, ...req.residents.map((r) => r.id)]);
}

function buildTileset(scene: Phaser.Scene): void {
  const cols = TILESET_COLUMNS;
  const rows = Math.ceil(TILE_DEFS.length / cols);
  const [canvas, ctx] = makeCanvas(cols * TILE, rows * TILE);
  const img = ctx.createImageData(canvas.width, canvas.height);
  TILE_DEFS.forEach(([, g], i) =>
    blit(img.data, canvas.width, g, (i % cols) * TILE, Math.floor(i / cols) * TILE),
  );
  ctx.putImageData(img, 0, 0);
  if (scene.textures.exists(TILESET_KEY)) scene.textures.remove(TILESET_KEY);
  const tex = scene.textures.addCanvas(TILESET_KEY, canvas);
  TILE_DEFS.forEach(([name], i) =>
    tex?.add(`tile/${name}`, 0, (i % cols) * TILE, Math.floor(i / cols) * TILE, TILE, TILE),
  );
}

function buildFont(scene: Phaser.Scene, scale: number): void {
  const cellH = GLYPH_ROWS * scale;
  const perRow = 16;
  const widths = FONT_CHARS.map((ch) => (ch === ' ' ? SPACE_WIDTH : GLYPHS[ch]![0]!.length));
  const cellW = (Math.max(...widths) + 1) * scale;
  const rows = Math.ceil(FONT_CHARS.length / perRow);
  const [canvas, ctx] = makeCanvas(perRow * cellW, rows * (cellH + scale));
  const img = ctx.createImageData(canvas.width, canvas.height);
  const W = canvas.width;
  const H = canvas.height;
  const chars: Record<number, unknown> = {};
  FONT_CHARS.forEach((ch, i) => {
    const x = (i % perRow) * cellW;
    const y = Math.floor(i / perRow) * (cellH + scale);
    const w = widths[i]! * scale;
    if (ch !== ' ')
      blit(
        img.data,
        W,
        PixelGrid.from(GLYPHS[ch]!.map((r) => r.replace(/#/g, 'k'))),
        x,
        y,
        scale,
        true,
      );
    chars[ch.codePointAt(0)!] = {
      x,
      y,
      width: w,
      height: cellH,
      centerX: Math.floor(w / 2),
      centerY: Math.floor(cellH / 2),
      xOffset: 0,
      yOffset: 0,
      xAdvance: (widths[i]! + LETTER_SPACING) * scale,
      data: {},
      kerning: {},
      u0: x / W,
      v0: 1 - y / H,
      u1: (x + w) / W,
      v1: 1 - (y + cellH) / H,
    };
  });
  ctx.putImageData(img, 0, 0);
  const key = fontKey(scale);
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addCanvas(key, canvas);
  scene.cache.bitmapFont.add(key, {
    data: { font: key, size: cellH, lineHeight: LINE_HEIGHT * scale, chars },
    texture: key,
    frame: null,
  });
}

function buildAnimations(scene: Phaser.Scene, ids: string[]): void {
  const anims = scene.anims;
  for (const id of ids) {
    for (const f of FACING_LIST) {
      const key = `${id}/walk/${f}`;
      if (anims.exists(key)) anims.remove(key);
      const frames = [1, 0, 2, 0].map((n) => frameOf(`char/${id}/walk/${f}/${n}`));
      anims.create({
        key,
        frames: frames.map((fr) => ({ key: fr.key, frame: fr.frame })),
        frameRate: 8,
        repeat: -1,
      });
    }
    for (const p of POSES) {
      const key = `${id}/pose/${p}`;
      if (anims.exists(key)) anims.remove(key);
      const frames = [0, 1].map((n) => frameOf(`char/${id}/pose/${p}/${n}`));
      const rate = p === 'phone' || p === 'read' ? 1 : p === 'play' || p === 'sweep' ? 4 : 2;
      anims.create({
        key,
        frames: frames.map((fr) => ({ key: fr.key, frame: fr.frame })),
        frameRate: rate,
        repeat: -1,
      });
    }
  }
}
