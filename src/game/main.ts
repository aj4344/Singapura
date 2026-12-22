import Phaser from 'phaser';
import { applyLetterbox } from './letterbox';
import { GAME_H, GAME_W } from './constants';
import { FLAGS } from './flags';
import { BootScene } from './scenes/BootScene';
import { CultureBookScene } from './scenes/CultureBookScene';
import { DistrictScene } from './scenes/DistrictScene';
import { MrtMapScene } from './scenes/MrtMapScene';
import { TitleScene } from './scenes/TitleScene';
import { TransitScene } from './scenes/TransitScene';
import { ArtGalleryScene } from './scenes/ArtGalleryScene';
import { UIScene } from './scenes/UIScene';
import { installTestApi } from './testApi';

applyLetterbox();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_W,
  height: GAME_H,
  backgroundColor: '#0B1D3A',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: { activePointers: 2 },
  scene: [
    BootScene,
    TitleScene,
    DistrictScene,
    TransitScene,
    UIScene,
    CultureBookScene,
    MrtMapScene,
    ArtGalleryScene,
  ],
});

declare global {
  interface Window {
    __chopeGame?: Phaser.Game;
  }
}
window.__chopeGame = game;
if (FLAGS.e2e || FLAGS.debug) installTestApi(game);
