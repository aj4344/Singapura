// A tiny drawing DSL over character grids. Large art (landmarks, portraits, buildings) is built
// with these primitives; the result is still a plain character grid using palette keys.
import { CLEAR } from './palette';

export type Rows = readonly string[];

export class PixelGrid {
  readonly w: number;
  readonly h: number;
  private readonly px: string[];

  constructor(w: number, h: number, fill: string = CLEAR) {
    this.w = w;
    this.h = h;
    this.px = new Array<string>(w * h).fill(fill);
  }

  static from(rows: Rows): PixelGrid {
    const h = rows.length;
    const w = Math.max(0, ...rows.map((r) => r.length));
    const g = new PixelGrid(w, h);
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) g.px[y * w + x] = row[x]!;
    });
    return g;
  }

  get(x: number, y: number): string {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return CLEAR;
    return this.px[y * this.w + x]!;
  }

  set(x: number, y: number, c: string): this {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || c === CLEAR) return this;
    this.px[y * this.w + x] = c;
    return this;
  }

  /** Like set, but also writes transparent pixels (erases). */
  put(x: number, y: number, c: string): this {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
    this.px[y * this.w + x] = c;
    return this;
  }

  rect(x: number, y: number, w: number, h: number, c: string): this {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c);
    return this;
  }

  erase(x: number, y: number, w: number, h: number): this {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.put(i, j, CLEAR);
    return this;
  }

  frame(x: number, y: number, w: number, h: number, c: string): this {
    this.hline(x, x + w - 1, y, c).hline(x, x + w - 1, y + h - 1, c);
    this.vline(x, y, y + h - 1, c).vline(x + w - 1, y, y + h - 1, c);
    return this;
  }

  hline(x0: number, x1: number, y: number, c: string): this {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) this.set(x, y, c);
    return this;
  }

  vline(x: number, y0: number, y1: number, c: string): this {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) this.set(x, y, c);
    return this;
  }

  line(x0: number, y0: number, x1: number, y1: number, c: string): this {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.set(x, y, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) {
        e += dy;
        x += sx;
      }
      if (e2 <= dx) {
        e += dx;
        y += sy;
      }
    }
    return this;
  }

  /** Filled ellipse inside the box (x, y, w, h). */
  ellipse(x: number, y: number, w: number, h: number, c: string): this {
    const rx = w / 2;
    const ry = h / 2;
    const cx = x + rx;
    const cy = y + ry;
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        const nx = (i + 0.5 - cx) / rx;
        const ny = (j + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1.0) this.set(i, j, c);
      }
    }
    return this;
  }

  /** Filled circle centred on a pixel. */
  circle(cx: number, cy: number, r: number, c: string): this {
    for (let j = -r; j <= r; j++) {
      for (let i = -r; i <= r; i++) {
        if (i * i + j * j <= r * r + r * 0.6) this.set(cx + i, cy + j, c);
      }
    }
    return this;
  }

  /** Checkerboard of two colours, for dithered shading. */
  dither(x: number, y: number, w: number, h: number, a: string, b: string): this {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) this.set(i, j, (i + j) % 2 === 0 ? a : b);
    return this;
  }

  /** Draw another grid on top; transparent pixels are skipped. */
  stamp(src: PixelGrid | Rows, x: number, y: number): this {
    const g = src instanceof PixelGrid ? src : PixelGrid.from(src);
    for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) this.set(x + i, y + j, g.get(i, j));
    return this;
  }

  /** Replace colours by key, e.g. { H: 'k', S: '1' } for template placeholders. */
  recolor(map: Readonly<Record<string, string>>): this {
    for (let i = 0; i < this.px.length; i++) {
      const c = this.px[i]!;
      if (c in map) this.px[i] = map[c]!;
    }
    return this;
  }

  /** Add a 1px outline of colour c around every opaque pixel (into transparent neighbours). */
  outline(c: string): this {
    const src = this.clone();
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (src.get(x, y) !== CLEAR) continue;
        const near =
          src.get(x - 1, y) !== CLEAR ||
          src.get(x + 1, y) !== CLEAR ||
          src.get(x, y - 1) !== CLEAR ||
          src.get(x, y + 1) !== CLEAR;
        if (near) this.px[y * this.w + x] = c;
      }
    }
    return this;
  }

  flipX(): PixelGrid {
    const g = new PixelGrid(this.w, this.h);
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) g.put(this.w - 1 - x, y, this.get(x, y));
    return g;
  }

  /** Copy shifted by (dx, dy) inside the same size (pixels pushed off the edge are lost). */
  shift(dx: number, dy: number): PixelGrid {
    const g = new PixelGrid(this.w, this.h);
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) g.put(x + dx, y + dy, this.get(x, y));
    return g;
  }

  crop(x: number, y: number, w: number, h: number): PixelGrid {
    const g = new PixelGrid(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g.put(i, j, this.get(x + i, y + j));
    return g;
  }

  clone(): PixelGrid {
    const g = new PixelGrid(this.w, this.h);
    for (let i = 0; i < this.px.length; i++) g.px[i] = this.px[i]!;
    return g;
  }

  toRows(): string[] {
    const rows: string[] = [];
    for (let y = 0; y < this.h; y++)
      rows.push(this.px.slice(y * this.w, (y + 1) * this.w).join(''));
    return rows;
  }
}

/** Build a grid with a drawing callback. */
export function draw(
  w: number,
  h: number,
  fn: (g: PixelGrid) => void,
  fill: string = CLEAR,
): PixelGrid {
  const g = new PixelGrid(w, h, fill);
  fn(g);
  return g;
}
