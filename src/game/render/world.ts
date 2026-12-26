// Draw a district map: tile layers, decor (depth-sorted against characters) and night lights.
import type Phaser from 'phaser';
import { DECOR } from '../../art/sprites/decor';
import { TILESET_KEY, frameOf, hasFrame } from '../../art/textures';
import { TILESET_NAME } from '../../art/tiles/tiles';
import type { TiledMap } from '../../shared/types';
import { TILE } from '../constants';

export const DEPTH = {
  ground: -10,
  overhead: 80_000,
  tint: 90_000,
  lights: 91_000,
  rain: 92_000,
  bubbles: 93_000,
};

export function drawMap(scene: Phaser.Scene, map: TiledMap): Phaser.GameObjects.Image[] {
  const tilemap = scene.make.tilemap({
    tileWidth: TILE,
    tileHeight: TILE,
    width: map.width,
    height: map.height,
  });
  const tileset = tilemap.addTilesetImage(TILESET_NAME, TILESET_KEY, TILE, TILE, 0, 0, 1)!;
  const lights: Phaser.GameObjects.Image[] = [];
  for (const layer of map.layers) {
    if (layer.type === 'tilelayer') {
      if (layer.name === 'collision') continue;
      const out = tilemap.createBlankLayer(layer.name, tileset)!;
      layer.data.forEach((gid, i) => {
        if (gid) out.putTileAt(gid, i % map.width, Math.floor(i / map.width));
      });
      out.setDepth(layer.name === 'overhead' ? DEPTH.overhead : DEPTH.ground);
    } else if (layer.name === 'objects') {
      for (const o of layer.objects) {
        const def = DECOR[o.name];
        if (!def) continue;
        const f = frameOf(`decor/${o.name}`);
        scene.add
          .image(o.x, o.y, f.key, f.frame)
          .setOrigin(0)
          .setDepth(o.y + def.baseY);
        if (hasFrame(`decor/${o.name}/lights`)) {
          const l = frameOf(`decor/${o.name}/lights`);
          lights.push(
            scene.add.image(o.x, o.y, l.key, l.frame).setOrigin(0).setDepth(DEPTH.lights),
          );
        }
      }
    }
  }
  return lights;
}
