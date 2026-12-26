import Phaser from 'phaser';
import { applyLetterbox } from './letterbox';
import { GAME_H, GAME_W } from './constants';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { ArtGalleryScene } from './scenes/ArtGalleryScene';
import { CultureBookScene } from './scenes/CultureBookScene';
import { DistrictScene } from './scenes/DistrictScene';
import { UIScene } from './scenes/UIScene';
import { MrtMapScene } from './scenes/MrtMapScene';
import { TransitScene } from './scenes/TransitScene';
import { PauseScene } from './scenes/PauseScene';
import { DebugScene } from './scenes/DebugScene';
import { installAudioUnlock } from '../audio/sfx';
import { installAutosave } from './persist';
import { FLAGS } from './flags';
import { runtime } from './runtime';

applyLetterbox();
installAudioUnlock();
installAutosave();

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
    TransitScene,
    DistrictScene,
    UIScene,
    CultureBookScene,
    MrtMapScene,
    PauseScene,
    DebugScene,
    ArtGalleryScene,
  ],
});

declare global {
  interface Window {
    __chopeGame?: Phaser.Game;
    /** Only with ?e2e: lets browser tests read the session and drive the city. */
    __chope?: typeof runtime;
  }
}
window.__chopeGame = game;
if (FLAGS.e2e) window.__chope = runtime;
