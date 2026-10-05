// 32×32 dialogue portraits, generated from the same spriteVariant as the walking sprite.
import type { ColorName } from '../../shared/ids';
import type { SpriteVariant } from '../../shared/types';
import { PixelGrid } from '../grid';
import { NAME_TO_KEY } from '../palette';

export interface PortraitSpec {
  variant: SpriteVariant;
  background: ColorName;
  expression: 'smile' | 'calm' | 'grin';
  age: number;
}

const HEAD = { x: 8, y: 5, w: 16, h: 18 };
function inHead(x: number, y: number): boolean {
  const rx = HEAD.w / 2;
  const ry = HEAD.h / 2;
  const nx = (x + 0.5 - (HEAD.x + rx)) / rx;
  const ny = (y + 0.5 - (HEAD.y + ry)) / ry;
  return nx * nx + ny * ny <= 1;
}

export function portrait(spec: PortraitSpec): PixelGrid {
  const v = spec.variant;
  const S = String(v.skin);
  const H = NAME_TO_KEY[v.hairColor];
  const T = NAME_TO_KEY[v.top];
  const A = NAME_TO_KEY[v.accent];
  const bg = NAME_TO_KEY[spec.background];
  const g = new PixelGrid(32, 32, bg);

  // soft frame pattern in the background
  for (let y = 0; y < 32; y += 4)
    for (let x = (y / 4) % 2 === 0 ? 0 : 2; x < 32; x += 4) g.set(x, y, 'b');

  const fig = new PixelGrid(32, 32);
  const each = (fn: (x: number, y: number) => string | null) => {
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        if (!inHead(x, y)) continue;
        const c = fn(x, y);
        if (c) fig.set(x, y, c);
      }
    }
  };

  // long hair / headscarf drape behind the shoulders
  if (v.hair === 'long') fig.rect(6, 12, 20, 16, H);
  if (v.hair === 'headscarf') fig.ellipse(5, 3, 22, 26, A);

  // shoulders and neck
  fig.ellipse(3, 24, 26, 14, T);
  fig.rect(13, 20, 6, 5, S);
  if (v.prop === 'apron') fig.rect(10, 27, 12, 5, 'b');
  if (v.prop === 'lanyard') fig.line(11, 25, 15, 30, A).line(20, 25, 16, 30, A);
  if (v.prop === 'school_bag' || v.prop === 'delivery_bag')
    fig.rect(6, 26, 2, 6, A).rect(24, 26, 2, 6, A);
  fig.hline(13, 18, 25, A);
  fig.set(12, 25, A).set(19, 25, A);

  // head
  fig.ellipse(HEAD.x, HEAD.y, HEAD.w, HEAD.h, S);
  // ears
  fig.rect(7, 13, 1, 3, S).rect(24, 13, 1, 3, S);

  switch (v.hair) {
    case 'headscarf':
      each((x, y) => (y < 9 || x < 10 || x > 21 ? A : null));
      fig.rect(9, 21, 14, 4, A);
      fig.ellipse(10, 8, 12, 15, S);
      break;
    case 'bald':
      each((x, y) => ((x < 10 || x > 21) && y > 9 && y < 15 ? H : null));
      break;
    case 'cap':
      each((x, y) => (y < 10 ? A : (x < 10 || x > 21) && y < 13 ? H : null));
      fig.hline(8, 25, 10, A).hline(9, 26, 11, A);
      break;
    default: {
      if (v.hair === 'curly') fig.ellipse(6, 2, 20, 12, H);
      each((x, y) => (y < 10 || ((x < 10 || x > 21) && y < 14) || (y < 11 && x < 18) ? H : null));
      if (v.hair === 'spiky') for (const x of [10, 13, 16, 19, 22]) fig.rect(x, 3, 2, 3, H);
      if (v.hair === 'bun') fig.ellipse(12, 0, 8, 6, H);
      if (v.hair === 'bob') fig.rect(8, 10, 3, 10, H).rect(21, 10, 3, 10, H);
      if (v.hair === 'ponytail') fig.rect(23, 8, 3, 8, H).set(24, 8, A);
      if (v.hair === 'long') fig.rect(8, 10, 2, 12, H).rect(22, 10, 2, 12, H);
      break;
    }
  }

  fig.outline('k');

  // face
  const eyeY = 15;
  if (spec.expression === 'smile') {
    fig
      .hline(11, 13, eyeY, 'k')
      .set(11, eyeY + 1, 'k')
      .set(13, eyeY + 1, 'k');
    fig
      .hline(18, 20, eyeY, 'k')
      .set(18, eyeY + 1, 'k')
      .set(20, eyeY + 1, 'k');
  } else {
    fig.rect(12, eyeY, 2, 2, 'k').set(12, eyeY, 'b');
    fig.rect(18, eyeY, 2, 2, 'k').set(18, eyeY, 'b');
  }
  // brows
  if (v.hair !== 'headscarf') {
    fig.hline(11, 13, eyeY - 2, H === S ? 'k' : H).hline(18, 20, eyeY - 2, H === S ? 'k' : H);
  }
  if (v.glasses) {
    fig
      .frame(10, eyeY - 1, 5, 4, 'k')
      .frame(17, eyeY - 1, 5, 4, 'k')
      .hline(15, 16, eyeY, 'k');
  }
  // nose
  fig.set(15, 18, 'k').set(16, 18, 'k');
  // mouth
  if (spec.expression === 'grin') fig.rect(13, 20, 6, 2, 'b').frame(12, 19, 8, 4, 'k');
  else if (spec.expression === 'smile')
    fig.hline(14, 17, 21, 'k').set(13, 20, 'k').set(18, 20, 'k');
  else fig.hline(14, 17, 21, 'k');
  // age lines and blush
  if (spec.age >= 60) fig.set(10, 19, '3').set(21, 19, '3').hline(13, 14, 13, '3');
  if (spec.age <= 16 || spec.expression === 'grin') fig.set(10, 18, 'p').set(21, 18, 'p');

  g.stamp(fig, 0, 0);
  g.frame(0, 0, 32, 32, 'k');
  return g;
}
