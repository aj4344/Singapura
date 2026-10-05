// Procedural 16×24 characters. A resident's spriteVariant picks skin, hair style and colour,
// clothes and a prop; this module composes them into walk frames for 4 directions and a set of
// action poses. Everything is painted with palette keys and then outlined in Ink.
import type { SpriteVariant } from '../../shared/types';
import type { Facing } from '../../shared/ids';
import { NAME_TO_KEY } from '../palette';
import { draw, PixelGrid } from '../grid';

export const CHAR_W = 16;
export const CHAR_H = 24;
/** Feet rest on this row; the sprite origin sits here. */
export const CHAR_FOOT_Y = 22;

export const POSES = [
  'eat',
  'phone',
  'chess',
  'taichi',
  'sweep',
  'sell',
  'paint',
  'play',
  'read',
  'chat',
  'sightsee',
] as const;
export type Pose = (typeof POSES)[number];

interface Keys {
  S: string; // skin
  H: string; // hair
  T: string; // top
  A: string; // accent
  P: string; // bottom
  F: string; // shoes
}

function keysOf(v: SpriteVariant): Keys {
  return {
    S: String(v.skin),
    H: NAME_TO_KEY[v.hairColor],
    T: NAME_TO_KEY[v.top],
    A: NAME_TO_KEY[v.accent],
    P: NAME_TO_KEY[v.bottom],
    F: NAME_TO_KEY[v.shoes],
  };
}

type View = 'down' | 'up' | 'left';

// Head ellipse box shared by all views.
const HEAD = { x: 4, y: 2, w: 8, h: 9 };
function inHead(x: number, y: number): boolean {
  const rx = HEAD.w / 2;
  const ry = HEAD.h / 2;
  const nx = (x + 0.5 - (HEAD.x + rx)) / rx;
  const ny = (y + 0.5 - (HEAD.y + ry)) / ry;
  return nx * nx + ny * ny <= 1;
}

function paintHead(g: PixelGrid, k: Keys): void {
  g.ellipse(HEAD.x, HEAD.y, HEAD.w, HEAD.h, k.S);
}

function paintHair(g: PixelGrid, v: SpriteVariant, k: Keys, view: View): void {
  const H = k.H;
  const A = k.A;
  const each = (fn: (x: number, y: number) => string | null) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (!inHead(x, y)) continue;
        const c = fn(x, y);
        if (c) g.set(x, y, c);
      }
    }
  };
  const style = v.hair;

  if (style === 'headscarf') {
    if (view === 'down') {
      g.rect(3, 9, 10, 4, A);
      each(() => A);
      g.ellipse(5, 4, 6, 7, k.S);
    } else if (view === 'up') {
      g.rect(3, 9, 10, 5, A);
      each(() => A);
    } else {
      g.rect(6, 9, 6, 5, A);
      each(() => A);
      g.ellipse(3, 4, 5, 7, k.S);
    }
    return;
  }

  if (style === 'bald') {
    if (view === 'down') each((x, y) => ((x === 4 || x === 11) && y >= 5 && y <= 7 ? H : null));
    else if (view === 'up') each((x, y) => ((x <= 5 || x >= 10) && y >= 5 && y <= 8 ? H : null));
    else each((x, y) => (x >= 9 && y >= 5 && y <= 8 ? H : null));
    return;
  }

  const volume = style === 'curly';
  if (volume) {
    if (view === 'down') g.ellipse(3, 1, 10, 6, H);
    else if (view === 'up') g.ellipse(3, 1, 10, 10, H);
    else g.ellipse(4, 1, 9, 9, H);
  }

  // Base cap of hair for every remaining style.
  if (view === 'down') {
    each((x, y) =>
      y <= 4 || ((x === 4 || x === 11) && y <= 6) || (y === 5 && x >= 5 && x <= 7) ? H : null,
    );
  } else if (view === 'up') {
    const nape = style === 'bob' || style === 'long' ? 10 : 8;
    each((_x, y) => (y <= nape ? H : null));
  } else {
    const back = style === 'bob' ? 7 : 8;
    each((x, y) => (y <= 4 || (x >= back && y <= (style === 'bob' ? 10 : 8)) ? H : null));
  }

  switch (style) {
    case 'spiky':
      for (const x of view === 'left' ? [5, 7, 9, 11] : [5, 7, 9, 11]) g.set(x, 1, H);
      g.hline(5, 11, 2, H);
      break;
    case 'long':
      if (view === 'down') {
        g.rect(3, 5, 2, 9, H);
        g.rect(11, 5, 2, 9, H);
      } else if (view === 'up') g.rect(4, 9, 8, 6, H);
      else g.rect(8, 8, 4, 6, H);
      break;
    case 'ponytail':
      if (view === 'up') g.rect(7, 9, 2, 5, H);
      else if (view === 'left') {
        g.rect(12, 4, 1, 4, H);
        g.rect(13, 6, 1, 3, H);
      }
      g.set(view === 'left' ? 11 : 8, view === 'up' ? 8 : 3, A);
      break;
    case 'bun':
      if (view === 'left') g.ellipse(9, 0, 4, 3, H);
      else g.ellipse(6, 0, 4, 3, H);
      break;
    case 'bob':
      if (view === 'down') {
        g.rect(4, 5, 2, 5, H);
        g.rect(10, 5, 2, 5, H);
      }
      break;
    case 'cap':
      each((_x, y) => (y <= 4 ? A : null));
      if (view === 'down') g.hline(4, 11, 5, A);
      else if (view === 'left') g.hline(2, 6, 5, A);
      break;
    case 'curly':
      if (view !== 'up') {
        g.set(5, 2, 'k');
        g.set(9, 3, 'k');
      }
      break;
    default:
      break;
  }
}

function paintFace(g: PixelGrid, v: SpriteVariant, view: View, lookDown = false): void {
  const ey = lookDown ? 8 : 7;
  if (view === 'down') {
    g.set(6, ey, 'k').set(9, ey, 'k');
    if (v.glasses) g.hline(5, 10, ey - 1, 'k');
  } else if (view === 'left') {
    g.set(5, ey, 'k');
    if (v.glasses) g.hline(4, 6, ey - 1, 'k');
  }
}

/** Torso + arms. armSwing: -1 left hand up, 0 neutral, 1 right hand up. */
function paintBody(g: PixelGrid, v: SpriteVariant, k: Keys, view: View, swing: number): void {
  const dress = v.bottomStyle === 'dress';
  if (view === 'left') {
    g.rect(6, 11, 4, 6, k.T);
    if (dress) g.rect(5, 15, 6, 4, k.T);
    // single visible arm
    if (swing === 0) {
      g.vline(8, 14, 15, k.S);
    } else if (swing < 0) {
      g.rect(6, 11, 2, 2, k.T);
      g.set(5, 13, k.S).set(5, 14, k.S).set(4, 14, k.S);
    } else {
      g.rect(8, 11, 2, 2, k.T);
      g.set(10, 13, k.S).set(10, 14, k.S).set(11, 14, k.S);
    }
    g.set(6, 11, k.A);
    return;
  }
  g.rect(5, 11, 6, 6, k.T);
  if (dress) g.rect(4, 15, 8, 4, k.T);
  if (view === 'down') g.set(7, 11, k.A).set(8, 11, k.A);
  else g.hline(6, 9, 11, k.A);
  // sleeves + forearms
  const leftUp = swing < 0 ? 1 : 0;
  const rightUp = swing > 0 ? 1 : 0;
  g.rect(4, 11, 1, 2, k.T).rect(4, 13, 1, 3 - leftUp, k.S);
  g.rect(11, 11, 1, 2, k.T).rect(11, 13, 1, 3 - rightUp, k.S);
}

/** Hips, legs and shoes. step: 0 stand, 1 left leg forward, 2 right leg forward. */
function paintLegs(g: PixelGrid, v: SpriteVariant, k: Keys, view: View, step: number): void {
  const style = v.bottomStyle;
  const legC = (row: number) => {
    if (style === 'shorts') return row <= 18 ? k.P : k.S;
    if (style === 'skirt' || style === 'dress') return row <= 19 ? k.P : k.S;
    return k.P;
  };
  if (view === 'left') {
    g.rect(6, 17, 4, 1, style === 'dress' ? k.T : k.P);
    const legs: [number, number][] =
      step === 0
        ? [
            [6, 21],
            [8, 21],
          ]
        : step === 1
          ? [
              [5, 21],
              [9, 20],
            ]
          : [
              [9, 21],
              [5, 20],
            ];
    for (const [x, foot] of legs) {
      for (let y = 18; y < foot; y++) g.rect(x, y, 2, 1, legC(y));
      g.rect(x - (x < 7 ? 1 : 0), foot, x < 7 ? 3 : 2, 1, k.F);
    }
    if (style === 'skirt') g.rect(5, 17, 6, 3, k.P);
    if (style === 'dress') g.rect(5, 17, 6, 3, k.T);
    return;
  }
  g.rect(5, 17, 6, 1, style === 'dress' ? k.T : k.P);
  const leftFoot = step === 1 ? 20 : 21;
  const rightFoot = step === 2 ? 20 : 21;
  for (const [x, foot] of [
    [5, leftFoot],
    [9, rightFoot],
  ] as const) {
    for (let y = 18; y < foot; y++) g.rect(x, y, 2, 1, legC(y));
    g.rect(x, foot, 2, 1, k.F);
  }
  if (style === 'skirt') g.rect(4, 17, 8, 3, k.P);
  if (style === 'dress') g.rect(4, 17, 8, 3, k.T);
}

function paintProp(
  g: PixelGrid,
  v: SpriteVariant,
  k: Keys,
  view: View,
  layer: 'back' | 'front',
): void {
  const A = k.A;
  switch (v.prop) {
    case 'school_bag':
      if (view === 'up' && layer === 'front') g.rect(5, 11, 6, 5, A).hline(5, 10, 12, 'k');
      if (view === 'down' && layer === 'front') g.vline(5, 11, 13, A).vline(10, 11, 13, A);
      if (view === 'left' && layer === 'back') g.rect(9, 11, 3, 5, A);
      break;
    case 'delivery_bag':
      if (view === 'up' && layer === 'front') g.rect(4, 8, 8, 8, A).hline(4, 11, 10, 'k');
      if (view === 'down' && layer === 'back') g.rect(4, 8, 8, 4, A);
      if (view === 'down' && layer === 'front') g.vline(5, 11, 14, 'k').vline(10, 11, 14, 'k');
      if (view === 'left' && layer === 'back') g.rect(9, 8, 5, 8, A);
      break;
    case 'lanyard':
      if (layer !== 'front') break;
      if (view === 'down')
        g.set(6, 11, A).set(7, 12, A).set(9, 11, A).set(8, 12, A).rect(7, 13, 2, 2, 'b');
      if (view === 'left') g.set(6, 12, A).set(6, 13, A).set(5, 14, 'b');
      break;
    case 'apron':
      if (layer !== 'front') break;
      if (view === 'down') g.rect(5, 13, 6, 6, 'b').set(5, 11, 'b').set(10, 11, 'b');
      if (view === 'left') g.rect(5, 13, 3, 6, 'b');
      if (view === 'up') g.hline(5, 10, 14, 'b').set(7, 15, 'b').set(8, 15, 'b');
      break;
    case 'camera':
      if (layer !== 'front') break;
      if (view === 'down')
        g.set(5, 11, 'k')
          .set(6, 12, 'k')
          .set(10, 11, 'k')
          .set(9, 12, 'k')
          .rect(7, 13, 2, 2, 'k')
          .set(7, 13, 's');
      if (view === 'left') g.rect(5, 13, 2, 2, 'k');
      break;
    case 'tote':
      if (view === 'down' && layer === 'front')
        g.rect(11, 14, 3, 4, A).set(11, 12, A).set(12, 13, A);
      if (view === 'up' && layer === 'front') g.rect(2, 14, 3, 4, A).set(4, 12, A).set(3, 13, A);
      if (view === 'left' && layer === 'front') g.rect(8, 14, 3, 4, A);
      break;
    default:
      break;
  }
}

function baseFrame(
  v: SpriteVariant,
  view: View,
  step: number,
  opts: { swing?: number; lookDown?: boolean } = {},
): PixelGrid {
  const k = keysOf(v);
  const swing = opts.swing ?? (step === 1 ? -1 : step === 2 ? 1 : 0);
  const g = new PixelGrid(CHAR_W, CHAR_H);
  if (v.hair === 'long' && view !== 'up') {
    // long hair falls behind the body
    if (view === 'left') g.rect(8, 8, 4, 6, k.H);
  }
  paintProp(g, v, k, view, 'back');
  paintLegs(g, v, k, view, step);
  paintBody(g, v, k, view, swing);
  paintProp(g, v, k, view, 'front');
  paintHead(g, k);
  paintHair(g, v, k, view);
  g.outline('k');
  paintFace(g, v, view, opts.lookDown);
  if (v.build === 'small') return shrink(g);
  return g;
}

/** Children and small adults: drop the head 2px and trim the legs, keeping feet on the floor row. */
function shrink(g: PixelGrid): PixelGrid {
  const out = new PixelGrid(CHAR_W, CHAR_H);
  out.stamp(g.crop(0, 0, CHAR_W, 17), 0, 2);
  out.stamp(g.crop(0, 19, CHAR_W, 5), 0, 19);
  return out;
}

function facingToView(f: Facing): { view: View; flip: boolean } {
  if (f === 'right') return { view: 'left', flip: true };
  return { view: f, flip: false };
}

/** Walk frame for a facing: 0 stand, 1 and 2 steps. */
export function walkFrame(v: SpriteVariant, facing: Facing, step: number): PixelGrid {
  const { view, flip } = facingToView(facing);
  const g = baseFrame(v, view, step);
  return flip ? g.flipX() : g;
}

/** Seated frame: legs folded, body lowered so the character sits on a stool. */
export function sitFrame(v: SpriteVariant, facing: Facing): PixelGrid {
  const { view, flip } = facingToView(facing);
  const k = keysOf(v);
  const full = baseFrame(v, view, 0);
  const g = new PixelGrid(CHAR_W, CHAR_H);
  g.stamp(full.crop(0, 0, CHAR_W, 18), 0, 2);
  // lap and feet
  const lap = draw(CHAR_W, CHAR_H, (l) => {
    const bottomKey = v.bottomStyle === 'dress' ? k.T : k.P;
    if (view === 'down') {
      l.rect(5, 20, 6, 2, bottomKey);
      l.rect(5, 22, 2, 1, k.F).rect(9, 22, 2, 1, k.F);
    } else if (view === 'up') {
      l.rect(5, 20, 6, 1, bottomKey);
    } else {
      l.rect(4, 20, 6, 2, bottomKey);
      l.rect(3, 22, 2, 1, k.F);
    }
  });
  lap.outline('k');
  g.stamp(lap, 0, 0);
  return flip ? g.flipX() : g;
}

/** Two frames of an action pose (front-facing, except paint which faces the wall). */
export function poseFrames(v: SpriteVariant, pose: Pose): [PixelGrid, PixelGrid] {
  const k = keysOf(v);
  const S = k.S;
  switch (pose) {
    case 'eat': {
      const a = sitFrame(v, 'down');
      const b = a.clone();
      a.rect(6, 17, 4, 2, 'b').hline(6, 9, 17, 'y').outline('k');
      b.rect(6, 17, 4, 2, 'b').set(8, 12, S).set(8, 13, S).line(9, 9, 10, 12, 'y');
      return [a, b];
    }
    case 'read': {
      const a = sitFrame(v, 'down');
      a.rect(5, 15, 6, 3, 'b').vline(8, 15, 17, 'r');
      const b = a.clone();
      b.set(6, 16, 'n').set(9, 16, 'n');
      return [a, b];
    }
    case 'chess': {
      const a = sitFrame(v, 'down');
      const b = a.clone();
      b.set(11, 17, S).set(12, 18, S).set(12, 19, 'r');
      return [a, b];
    }
    case 'phone': {
      const a = baseFrame(v, 'down', 0, { lookDown: true });
      const b = a.clone();
      a.rect(7, 13, 2, 2, S).rect(7, 12, 2, 1, 'k').set(7, 12, 'c');
      b.rect(7, 13, 2, 2, S).rect(7, 12, 2, 1, 'k').set(8, 12, 's');
      return [a, b];
    }
    case 'taichi': {
      const a = baseFrame(v, 'down', 0);
      const b = a.clone();
      a.hline(1, 3, 12, S).set(12, 10, S).set(12, 9, S);
      b.hline(12, 14, 12, S).set(3, 10, S).set(3, 9, S);
      return [a.outline('k'), b.outline('k')];
    }
    case 'sweep': {
      const a = baseFrame(v, 'down', 0);
      const b = a.clone();
      a.line(12, 11, 8, 20, 'y').rect(5, 20, 5, 2, 'f').hline(5, 9, 21, 'b');
      b.line(3, 11, 7, 20, 'y').rect(6, 20, 5, 2, 'f').hline(6, 10, 21, 'b');
      return [a, b];
    }
    case 'sell': {
      const a = baseFrame(v, 'down', 0);
      const b = a.clone();
      a.set(4, 12, S).set(11, 12, S);
      b.set(12, 10, S).set(12, 9, S).set(11, 11, S);
      return [a.outline('k'), b.outline('k')];
    }
    case 'paint': {
      const a = baseFrame(v, 'up', 0);
      const b = a.clone();
      a.set(12, 10, S).set(12, 9, S).set(13, 8, 'p');
      b.set(12, 8, S).set(12, 7, S).set(13, 6, 't');
      return [a.outline('k'), b.outline('k')];
    }
    case 'play': {
      const stand = baseFrame(v, 'down', 0);
      const jump = new PixelGrid(CHAR_W, CHAR_H).stamp(stand.shift(0, -2), 0, 0);
      jump.set(3, 9, S).set(12, 9, S);
      return [stand, jump.outline('k')];
    }
    case 'chat': {
      const a = baseFrame(v, 'down', 0);
      const b = a.clone();
      b.set(12, 12, S).set(12, 11, S);
      return [a, b.outline('k')];
    }
    case 'sightsee': {
      const a = baseFrame(v, 'down', 0);
      const b = a.clone();
      a.rect(6, 6, 4, 3, 'k').set(7, 7, 's');
      b.rect(6, 6, 4, 3, 'k').set(7, 7, 'b').set(9, 5, 'b');
      return [a, b];
    }
  }
}

/** Soft oval shadow drawn under every character (rendered at low alpha). */
export const SHADOW = draw(12, 4, (g) => g.ellipse(0, 0, 12, 4, 'k'));

/** Larger props that walk alongside a character. */
export const COMPANION_PROPS: Record<string, PixelGrid> = {
  suitcase: draw(10, 14, (g) => {
    g.frame(3, 0, 4, 3, 'n');
    g.rect(0, 3, 10, 10, 'o');
    g.vline(3, 3, 12, 'p').vline(6, 3, 12, 'p');
    g.set(1, 13, 'k').set(8, 13, 'k');
  }).outline('k'),
  trolley: draw(14, 14, (g) => {
    g.frame(1, 3, 12, 7, 'b');
    g.hline(2, 11, 6, 'b');
    g.vline(5, 3, 9, 'b').vline(9, 3, 9, 'b');
    g.rect(3, 1, 4, 4, 'p');
    g.rect(8, 2, 3, 3, 'l');
    g.set(2, 11, 'k').set(11, 11, 'k');
    g.hline(0, 1, 2, 'n');
  }).outline('k'),
  cleaner_cart: draw(16, 16, (g) => {
    g.rect(1, 5, 9, 9, 't');
    g.hline(1, 9, 5, 'b');
    g.rect(10, 8, 4, 6, 'n');
    g.line(12, 0, 12, 8, 'y');
    g.rect(10, 0, 5, 2, 'f');
    g.set(2, 14, 'k').set(8, 14, 'k').set(12, 14, 'k');
  }).outline('k'),
};

/** The player: an international student with a bright kaya jacket and a backpack. */
export const PLAYER_VARIANT: SpriteVariant = {
  skin: 2,
  hair: 'short',
  hairColor: 'night',
  top: 'kaya',
  accent: 'red',
  bottom: 'night',
  bottomStyle: 'pants',
  shoes: 'bone',
  prop: 'school_bag',
  build: 'regular',
  glasses: false,
};
