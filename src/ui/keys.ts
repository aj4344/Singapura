// Phaser 4 re-processes its whole keyboard queue on every new key event and only skips an exact
// repeat of the last one, so two keys in one frame deliver the first one twice.
import type Phaser from 'phaser';

export function onKeyDown(scene: Phaser.Scene, handler: (e: KeyboardEvent) => void): void {
  const seen = new WeakSet<KeyboardEvent>();
  scene.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
    if (seen.has(e)) return;
    seen.add(e);
    handler(e);
  });
}
