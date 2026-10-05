// Pixel-font text helpers. Font textures are white; every text object gets a palette tint here.
import type Phaser from 'phaser';
import type { ColorName } from '../shared/ids';
import { col } from '../art/palette';
import { LINE_HEIGHT, measureLine, normalizeText, wrapText } from '../art/font';
import { fontKey } from '../art/textures';
import { textScale } from '../game/settings';

export interface TextOptions {
  color?: ColorName;
  scale?: 2 | 3;
  /** Wrap to this width in game pixels. */
  maxWidth?: number;
  align?: 'left' | 'center' | 'right';
  origin?: [number, number];
  shadow?: boolean;
}

export function pixelText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  opts: TextOptions = {},
): Phaser.GameObjects.BitmapText {
  const scale = opts.scale ?? textScale();
  const body = opts.maxWidth
    ? wrapText(text, opts.maxWidth, scale).join('\n')
    : normalizeText(text);
  const bt = scene.add.bitmapText(Math.round(x), Math.round(y), fontKey(scale), body);
  bt.setTint(col(opts.color ?? 'bone'));
  if (opts.align === 'center') bt.setCenterAlign();
  else if (opts.align === 'right') bt.setRightAlign();
  if (opts.origin) bt.setOrigin(opts.origin[0], opts.origin[1]);
  if (opts.shadow) bt.setDropShadow(scale / 2, scale / 2, col('ink'), 1);
  return bt;
}

/** Replace text, re-wrapping to maxWidth with the object's own font scale. */
export function setPixelText(
  bt: Phaser.GameObjects.BitmapText,
  text: string,
  maxWidth?: number,
): void {
  const scale = bt.font === fontKey(3) ? 3 : 2;
  bt.setText(maxWidth ? wrapText(text, maxWidth, scale).join('\n') : normalizeText(text));
}

export function textWidth(text: string, scale: number = textScale()): number {
  return Math.max(
    ...normalizeText(text)
      .split('\n')
      .map((l) => measureLine(l, scale)),
  );
}

export function lineHeight(scale: number = textScale()): number {
  return LINE_HEIGHT * scale;
}
