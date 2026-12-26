import { describe, expect, it } from 'vitest';
import { GLYPHS, GLYPH_ROWS, measureLine, wrapText } from '../../src/art/font';
import type { PixelGrid } from '../../src/art/grid';
import { PALETTE, VALID_KEYS } from '../../src/art/palette';
import {
  COMPANION_PROPS,
  PLAYER_VARIANT,
  POSES,
  SHADOW,
  poseFrames,
  sitFrame,
  walkFrame,
} from '../../src/art/sprites/characters';
import { DECOR, TISSUE, TRAY } from '../../src/art/sprites/decor';
import { LANDMARKS } from '../../src/art/sprites/landmarks';
import { CARD_ICONS, UI_ICONS } from '../../src/art/sprites/icons';
import { portrait } from '../../src/art/sprites/portraits';
import { UI_PIECES } from '../../src/art/sprites/ui';
import { TILE_DEFS } from '../../src/art/tiles/tiles';
import { FACINGS } from '../../src/shared/ids';

function offPalette(g: PixelGrid): string[] {
  const bad = new Set<string>();
  for (const row of g.toRows()) for (const c of row) if (!VALID_KEYS.has(c)) bad.add(c);
  return [...bad];
}

describe('art palette', () => {
  it('has exactly the 16 PRD colours', () => {
    expect(PALETTE).toHaveLength(16);
    expect(new Set(PALETTE.map((p) => p.hex.toUpperCase())).size).toBe(16);
  });

  it('every tile is 16x16 and on-palette', () => {
    for (const [name, g] of TILE_DEFS) {
      expect([g.w, g.h], name).toEqual([16, 16]);
      expect(offPalette(g), name).toEqual([]);
    }
  });

  it('every icon, ui piece and prop is on-palette', () => {
    const all: Record<string, PixelGrid> = {
      ...CARD_ICONS,
      ...UI_ICONS,
      ...UI_PIECES,
      ...COMPANION_PROPS,
      SHADOW,
      TISSUE,
      TRAY,
    };
    for (const [name, g] of Object.entries(all)) expect(offPalette(g), name).toEqual([]);
  });

  it('every decor piece and its lights are on-palette and the declared size', () => {
    for (const [name, def] of Object.entries(DECOR)) {
      const g = def.paint();
      expect([g.w, g.h], name).toEqual([def.w, def.h]);
      expect(offPalette(g), name).toEqual([]);
      if (def.lights) expect(offPalette(def.lights()), `${name} lights`).toEqual([]);
    }
  });

  it('character frames and portraits are on-palette for every hair style', () => {
    const styles = [
      'short',
      'spiky',
      'long',
      'ponytail',
      'bun',
      'bob',
      'bald',
      'cap',
      'headscarf',
      'curly',
    ] as const;
    for (const hair of styles) {
      const v = { ...PLAYER_VARIANT, hair, glasses: hair === 'bob' };
      for (const f of FACINGS) {
        for (let n = 0; n < 3; n++)
          expect(offPalette(walkFrame(v, f, n)), `${hair} ${f} ${n}`).toEqual([]);
        expect(offPalette(sitFrame(v, f))).toEqual([]);
      }
      for (const p of POSES)
        for (const g of poseFrames(v, p)) expect(offPalette(g), `${hair} ${p}`).toEqual([]);
      expect(
        offPalette(portrait({ variant: v, background: 'sky', expression: 'smile', age: 70 })),
      ).toEqual([]);
    }
  });
});

describe('pixel font', () => {
  it('every glyph is a rectangle of GLYPH_ROWS rows', () => {
    for (const [ch, rows] of Object.entries(GLYPHS)) {
      expect(rows.length, ch).toBe(GLYPH_ROWS);
      expect(new Set(rows.map((r) => r.length)).size, ch).toBe(1);
      for (const r of rows) expect(/^[#.]+$/.test(r), ch).toBe(true);
    }
  });

  it('has upper and lower case, digits and punctuation', () => {
    for (const ch of 'ABCXYZabcxyz0123456789.,!?\'"-:;()') expect(GLYPHS[ch], ch).toBeDefined();
  });

  it('wraps text within the requested width', () => {
    const lines = wrapText('Chope means to reserve a seat with a packet of tissues lah.', 120, 2);
    expect(lines.length).toBeGreaterThan(1);
    for (const l of lines) expect(measureLine(l, 2)).toBeLessThanOrEqual(120);
  });
});

describe('night lights on landmarks', () => {
  it('light the statue from below without covering its face', () => {
    const lights = LANDMARKS.merlion_statue!.lights!();
    const lit = (x0: number, y0: number, x1: number, y1: number) => {
      let n = 0;
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) if (lights.get(x, y) !== '.') n++;
      return n;
    };
    expect(lit(12, 8, 26, 23)).toBe(0); // the face
    expect(lit(10, 46, 36, 55)).toBeGreaterThan(0); // the plinth
  });
});
