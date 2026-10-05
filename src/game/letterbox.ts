// Fill the page around the 9:16 canvas with a dim Peranakan-tile pattern, and set a
// code-generated favicon (a tissue packet: "chope"). Never the Merlion (PRD §3.2).
import { PixelGrid } from '../art/grid';
import { KEY_TO_HEX } from '../art/palette';
import { CARD_ICONS } from '../art/sprites/icons';

function gridToDataUrl(g: PixelGrid, scale: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = g.w * scale;
  canvas.height = g.h * scale;
  const ctx = canvas.getContext('2d')!;
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      const c = g.get(x, y);
      if (c === '.') continue;
      ctx.fillStyle = KEY_TO_HEX[c]!;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return canvas.toDataURL('image/png');
}

export function applyLetterbox(): void {
  const g = new PixelGrid(16, 16, 'k');
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) if (Math.abs(x - 7.5) + Math.abs(y - 7.5) === 7) g.set(x, y, 'n');
  g.rect(7, 7, 2, 2, 'n');
  g.set(0, 0, 'n').set(15, 15, 'n');
  document.body.style.backgroundColor = KEY_TO_HEX.k!;
  document.body.style.backgroundImage = `url(${gridToDataUrl(g, 4)})`;
  document.body.style.backgroundSize = '64px 64px';
  document.body.style.imageRendering = 'pixelated';

  const icon = CARD_ICONS.icon_tissue;
  if (icon) {
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = gridToDataUrl(icon, 4);
  }
}
