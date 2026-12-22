// Shared UI building blocks: chunky nine-slice panels and buttons, drawn at 2× like the text.
import type Phaser from 'phaser';
import { frameOf } from '../art/textures';
import type { UI_PIECES } from '../art/sprites/ui';

const SCALE = 2;
const SLICE = 4;

export type PanelStyle = Exclude<keyof typeof UI_PIECES, 'bubble_tail'>;

/** A panel with its top-left corner at (x, y). Sizes are rounded to the 2× pixel grid. */
export function panel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  style: PanelStyle = 'panel',
): Phaser.GameObjects.NineSlice {
  const f = frameOf(`ui/${style}`);
  return scene.add
    .nineslice(
      Math.round(x),
      Math.round(y),
      f.key,
      f.frame,
      Math.round(w / SCALE),
      Math.round(h / SCALE),
      SLICE,
      SLICE,
      SLICE,
      SLICE,
    )
    .setOrigin(0)
    .setScale(SCALE);
}

export function setPanelStyle(p: Phaser.GameObjects.NineSlice, style: PanelStyle): void {
  p.setFrame(frameOf(`ui/${style}`).frame);
}

export function icon(
  scene: Phaser.Scene,
  x: number,
  y: number,
  name: string,
  scale = 1,
): Phaser.GameObjects.Image {
  const f = frameOf(`icon/${name}`);
  return scene.add.image(Math.round(x), Math.round(y), f.key, f.frame).setOrigin(0).setScale(scale);
}
