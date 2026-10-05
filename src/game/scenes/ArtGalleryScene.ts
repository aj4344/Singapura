// ?debug=art: every tile, sprite, portrait, icon, decor piece and font glyph on one scrollable
// page, for visual QA of the code-generated art.
import Phaser from 'phaser';
import { FONT_CHARS } from '../../art/font';
import { PALETTE, col } from '../../art/palette';
import { POSES } from '../../art/sprites/characters';
import { DECOR } from '../../art/sprites/decor';
import { CARD_ICONS, UI_ICONS } from '../../art/sprites/icons';
import { FACING_LIST, PLAYER_ID, frameOf, hasFrame } from '../../art/textures';
import { TILE_NAMES } from '../../art/tiles/tiles';
import { t } from '../../i18n';
import { pixelText } from '../../ui/text';
import { GAME_W } from '../constants';
import { runtime } from '../runtime';

export class ArtGalleryScene extends Phaser.Scene {
  private y = 8;

  constructor() {
    super('ArtGallery');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(col('night'));
    this.y = 8;
    this.heading(t('gallery.title'));

    this.heading(t('gallery.palette'));
    PALETTE.forEach((p, i) => {
      const x = 8 + (i % 8) * 34;
      const y = this.y + Math.floor(i / 8) * 40;
      this.add
        .rectangle(x, y, 28, 20, parseInt(p.hex.slice(1), 16))
        .setOrigin(0)
        .setStrokeStyle(1, col('ink'));
      pixelText(this, x, y + 22, p.key, { scale: 2 });
    });
    this.y += 84;

    this.heading(t('gallery.font'));
    const sample = FONT_CHARS.join('');
    const t2 = pixelText(this, 8, this.y, sample, { scale: 2, maxWidth: GAME_W - 16 });
    this.y += t2.height + 8;
    const t3 = pixelText(this, 8, this.y, 'Chope! Kopi-O siew dai.', {
      scale: 3,
      maxWidth: GAME_W - 16,
      color: 'kaya',
    });
    this.y += t3.height + 12;

    this.heading(t('gallery.tiles'));
    this.flow(
      TILE_NAMES.map((n) => ({ key: 'tiles', frame: `tile/${n}`, w: 16, h: 16 })),
      2,
    );

    this.heading(t('gallery.icons'));
    this.flow(
      [...Object.keys(CARD_ICONS), ...Object.keys(UI_ICONS)].map((k) => ({
        ...frameOf(`icon/${k}`),
        w: 16,
        h: 16,
      })),
      2,
    );

    this.heading(t('gallery.characters'));
    const ids = [PLAYER_ID, ...(runtime.content?.residents.map((r) => r.id) ?? [])];
    for (const id of ids) {
      const items: { key: string; frame: string; w: number; h: number; anim?: string }[] = [];
      for (const f of FACING_LIST)
        items.push({ ...frameOf(`char/${id}/walk/${f}/0`), w: 16, h: 24, anim: `${id}/walk/${f}` });
      for (const f of FACING_LIST) items.push({ ...frameOf(`char/${id}/sit/${f}`), w: 16, h: 24 });
      for (const p of POSES)
        items.push({ ...frameOf(`char/${id}/pose/${p}/0`), w: 16, h: 24, anim: `${id}/pose/${p}` });
      this.flow(items, 1);
    }

    this.heading(t('gallery.portraits'));
    this.flow(
      ids.map((id) => ({ ...frameOf(`portrait/${id}`), w: 32, h: 32 })),
      2,
    );

    this.heading(t('gallery.decor'));
    const decor = Object.keys(DECOR).flatMap((k) => {
      const out = [{ ...frameOf(`decor/${k}`), w: DECOR[k]!.w, h: DECOR[k]!.h }];
      if (hasFrame(`decor/${k}/lights`))
        out.push({ ...frameOf(`decor/${k}/lights`), w: DECOR[k]!.w, h: DECOR[k]!.h });
      return out;
    });
    this.flow(decor, 4);
    this.flow(
      ['prop/suitcase', 'prop/trolley', 'prop/cleaner_cart', 'shadow', 'tissue', 'tray'].map(
        (n) => ({ ...frameOf(n), w: 16, h: 16 }),
      ),
      4,
    );

    const cam = this.cameras.main;
    cam.setBounds(0, 0, GAME_W, this.y + 40);
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => {
      cam.scrollY += dy * 0.5;
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.isDown) cam.scrollY -= p.y - p.prevPosition.y;
    });
    const keys = this.input.keyboard?.createCursorKeys();
    this.events.on('update', () => {
      if (keys?.down.isDown) cam.scrollY += 8;
      if (keys?.up.isDown) cam.scrollY -= 8;
    });
  }

  private heading(text: string): void {
    pixelText(this, 8, this.y, text, { color: 'kaya', scale: 2 });
    this.y += 26;
  }

  private flow(
    items: { key: string; frame: string; w: number; h: number; anim?: string }[],
    gap: number,
  ): void {
    let x = 8;
    let rowH = 0;
    for (const it of items) {
      if (x + it.w > GAME_W - 8) {
        x = 8;
        this.y += rowH + gap;
        rowH = 0;
      }
      const s = this.add.sprite(x, this.y, it.key, it.frame).setOrigin(0);
      if (it.anim) s.play(it.anim);
      x += it.w + gap;
      rowH = Math.max(rowH, it.h);
    }
    this.y += rowH + 12;
  }
}
