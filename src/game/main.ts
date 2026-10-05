import Phaser from 'phaser';
import { applyLetterbox } from './letterbox';
import { GAME_H, GAME_W } from './constants';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { ArtGalleryScene } from './scenes/ArtGalleryScene';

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
  scene: [BootScene, TitleScene, ArtGalleryScene],
});

declare global {
  interface Window {
    __chopeGame?: Phaser.Game;
  }
}
window.__chopeGame = game;
